"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import { Clapperboard, LoaderCircle, Play, X } from "lucide-react";

const request = async (params) => {
  const query = new URLSearchParams(params);
  const response = await fetch("/api/shortdrama?" + query.toString(), { cache: "no-store" });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === false || payload.status === "error") {
    throw new Error(payload.error?.message || payload.message || payload.error || "Short Drama request failed.");
  }
  return payload;
};
const record = value => value && typeof value === "object" ? value : {};
const first = (obj, keys, fallback = "") => {
  for (const key of keys) if (obj[key] !== undefined && obj[key] !== null && obj[key] !== "") return obj[key];
  return fallback;
};
const findArray = payload => {
  const seen = new Set();
  const walk = (value, depth = 0) => {
    if (!value || depth > 5 || seen.has(value)) return null;
    if (typeof value === "object") seen.add(value);
    if (Array.isArray(value)) {
      if (value.length && value.some(item => {
        const x = record(item);
        return ["title","name","bookName","seriesName","dramaName","videoName","episode","ep"].some(k => x[k] !== undefined);
      })) return value;
      for (const item of value.slice(0, 8)) { const found = walk(item, depth + 1); if (found) return found; }
      return value.length ? value : null;
    }
    if (typeof value === "object") {
      for (const key of ["data","result","list","items","dramas","videos","books","records","episodes","episodes_list","content"]) {
        if (value[key] !== undefined) { const found = walk(value[key], depth + 1); if (found) return found; }
      }
      for (const child of Object.values(value)) { const found = walk(child, depth + 1); if (found) return found; }
    }
    return null;
  };
  return walk(payload) || [];
};
const normalizeDrama = raw => {
  const x = record(raw);
  const id = String(first(x, ["id","showId","show_id","contentId","content_id","bookId","book_id","seriesId","series_id","dramaId","drama_id","videoId","vid","code"], ""));
  const poster = String(first(x, ["poster","cover","coverUrl","cover_url","image","imageUrl","thumb","thumbnail","verticalCover"], ""));
  return {
    ...x, id,
    title: String(first(x, ["title","name","bookName","book_name","seriesName","series_name","dramaName","drama_name","videoName"], "Untitled drama")),
    poster,
    synopsis: String(first(x, ["synopsis","description","intro","desc","summary"], "")),
    episodeCount: Number(first(x, ["episode_count","episodeCount","totalEpisodes","total_episodes","chapterCount","chapter_count","episodes"], 0)) || 0,
    status: String(first(x, ["status","state"], "DRAMA")),
  };
};
const episodeUrl = raw => {
  const x = record(raw);
  const value = first(x, ["url","playUrl","play_url","videoUrl","video_url","src","m3u8","streamUrl","hls","hls_url","play_url_list"], "");
  if (typeof value === "string" && /^https:\/\//i.test(value)) return value;
  if (Array.isArray(value)) { for (const entry of value) { const found = episodeUrl(entry); if (found) return found; } }
  return "";
};
const episodeNumber = (raw, index) => Number(first(record(raw), ["episode","ep","episodeNo","episode_no","index","number","chapter","serialNo"], index + 1)) || index + 1;
const playableUrl = payload => {
  const seen = new Set();
  const walk = (value, depth = 0) => {
    if (!value || depth > 7 || typeof value !== "object" || seen.has(value)) return "";
    seen.add(value);
    const direct = episodeUrl(value);
    if (direct) return direct;
    for (const child of Object.values(value)) { const found = walk(child, depth + 1); if (found) return found; }
    return "";
  };
  return walk(payload);
};

export default function ShortDrama() {
  const [items,setItems] = useState([]);
  const [mode,setMode] = useState("popular");
  const [category,setCategory] = useState("1");
  const [page,setPage] = useState(1);
  const [loading,setLoading] = useState(true);
  const [more,setMore] = useState(false);
  const [error,setError] = useState("");
  const [selected,setSelected] = useState(null);
  const [episodes,setEpisodes] = useState([]);
  const [episodesLoading,setEpisodesLoading] = useState(false);
  const [activeEpisode,setActiveEpisode] = useState(null);
  const [playUrl,setPlayUrl] = useState("");
  const [playError,setPlayError] = useState("");
  const videoRef = useRef(null);
  const hlsRef = useRef(null);

  const load = useCallback(async(nextPage=1,append=false)=>{
    if(append)setMore(true);else setLoading(true);
    setError("");
    try {
      const params = mode==="category"
        ? {op:"category",category,lang:"en",page:String(nextPage),pageSize:"24"}
        : {op:mode,lang:"en",page:String(nextPage)};
      const payload = await request(params);
      const next = findArray(payload).map(normalizeDrama).filter(item=>item.id && item.title);
      setItems(current=>append?[...current,...next.filter(item=>!current.some(old=>old.id===item.id))]:next);
      setPage(nextPage);
    } catch(e) { setError(e.message || "Unable to load short dramas."); }
    finally { setLoading(false);setMore(false); }
  },[mode,category]);

  useEffect(()=>{load(1,false);},[load]);

  const openDrama = async item => {
    setSelected(item);setEpisodes([]);setActiveEpisode(null);setPlayUrl("");setPlayError("");setEpisodesLoading(true);
    try {
      const [detail,list] = await Promise.all([
        request({op:"detail",id:item.id,lang:"en"}),
        request({op:"episodes",id:item.id,lang:"en"})
      ]);
      const detailRaw = record(detail.data || detail.result || detail);
      const normalized = normalizeDrama({...item,...detailRaw});
      setSelected(normalized);
      setEpisodes(findArray(list).map((ep,index)=>({...record(ep),number:episodeNumber(ep,index),url:episodeUrl(ep)})));
    } catch(e) { setPlayError(e.message || "Unable to load drama details."); }
    finally { setEpisodesLoading(false); }
  };

  const playEpisode = async episode => {
    setActiveEpisode(episode);setPlayError("");
    if (episode.url) { setPlayUrl(episode.url); return; }
    setPlayUrl("");
    try {
      const payload = await request({op:"play",id:selected.id,episode:String(episode.number),lang:"en"});
      const url = playableUrl(payload);
      if (!url) throw new Error("StarShort did not return a supported video stream for this episode.");
      setPlayUrl(url);
    } catch (e) { setPlayError(e.message || "Unable to resolve episode playback."); }
  };

  useEffect(()=>{
    const video=videoRef.current;
    if(!video||!playUrl)return;
    if(hlsRef.current){hlsRef.current.destroy();hlsRef.current=null;}
    if(/\.m3u8(?:$|\?)/i.test(playUrl)&&Hls.isSupported()){
      const hls=new Hls({enableWorker:true});hlsRef.current=hls;hls.loadSource(playUrl);hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED,()=>video.play().catch(()=>{}));
    } else {video.src=playUrl;video.play().catch(()=>{});}
    return ()=>{if(hlsRef.current){hlsRef.current.destroy();hlsRef.current=null;}video.removeAttribute("src");video.load();};
  },[playUrl]);
  useEffect(()=>()=>{if(hlsRef.current)hlsRef.current.destroy();},[]);

  const close = ()=>{setSelected(null);setEpisodes([]);setPlayUrl("");setActiveEpisode(null);setPlayError("");};
  return <section className="sd-page">
    <div className="sd-heading"><div><span className="sd-kicker"><Clapperboard size={14}/> XURVYNA ORIGINAL DISCOVERY</span><h1>Short <em>Drama</em></h1><p>Vertical stories. Quick episodes. One more chapter.</p></div><span className="sd-count">{items.length} TITLES</span></div>
    <div className="sd-toolbar">
      <select aria-label="Short Drama collection" value={mode} onChange={e=>setMode(e.target.value)}><option value="popular">Popular</option><option value="new">Latest</option><option value="hot">Hot</option><option value="category">Category</option></select>
      {mode==="category"&&<select aria-label="Category ID" value={category} onChange={e=>setCategory(e.target.value)}><option value="1">Category 1</option><option value="2">Category 2</option><option value="3">Category 3</option><option value="4">Category 4</option></select>}
    </div>
    {error&&<p className="sd-error" role="alert">{error}</p>}
    {loading?<div className="sd-loading"><LoaderCircle className="sd-spin"/><span>Loading StarShort dramas…</span></div>:items.length?<div className="sd-grid">{items.map(item=><button type="button" className="sd-card" key={item.id} onClick={()=>openDrama(item)}><span className="sd-poster">{item.poster?<img src={item.poster} alt={item.title} loading="lazy"/>:<span className="sd-no-poster"><Clapperboard/></span>}<b>{item.status}</b><i><Play size={18} fill="currentColor"/></i></span><span className="sd-card-copy"><strong>{item.title}</strong><small>StarShort · {item.episodeCount||"—"} episodes</small></span></button>)}</div>:!error?<div className="sd-empty"><Clapperboard size={32}/><strong>No short dramas found</strong><span>Try another collection or search.</span></div>:null}
    {items.length>=20&&<button type="button" className="sd-more" disabled={more} onClick={()=>load(page+1,true)}>{more?"LOADING…":"LOAD MORE DRAMAS"}</button>}
    {selected&&<div className="sd-overlay" role="dialog" aria-modal="true" aria-label={selected.title} onMouseDown={event=>event.target===event.currentTarget&&close()}><section className="sd-detail"><button type="button" className="sd-close" onClick={close} aria-label="Close"><X/></button><div className="sd-detail-head">{selected.poster&&<img src={selected.poster} alt=""/>}<div><span className="sd-kicker">SHORTMAX · {selected.status}</span><h2>{selected.title}</h2><p>{selected.synopsis||"Explore the episodes and start watching."}</p><small>{selected.episodeCount||episodes.length} episodes</small></div></div>
      {playError&&<p className="sd-error">{playError}</p>}
      {playUrl&&<div className="sd-player-wrap"><div className="sd-player-meta"><strong>Episode {activeEpisode?.number}</strong><span>Playback URL supplied by upstream response</span></div><video ref={videoRef} controls playsInline/></div>}
      <div className="sd-episodes-head"><strong>Episodes</strong><span>{episodes.length} total</span></div>
      {episodesLoading?<div className="sd-loading"><LoaderCircle className="sd-spin"/> Loading episodes…</div>:episodes.length?<div className="sd-episode-list">{episodes.map(episode=><button type="button" key={episode.id||episode.number} className={"sd-episode"+(activeEpisode?.number===episode.number?" active":"")} onClick={()=>playEpisode(episode)}><span className="sd-episode-thumb">{episode.thumb||episode.cover?<img src={episode.thumb||episode.cover} alt=""/>:<Play size={16}/>}</span><span className="sd-episode-copy"><strong>Episode {episode.number}{episode.title?" · "+episode.title:""}</strong><small>{episode.duration||episode.duration_sec||"Episode"} · {episode.url?"Playback available":"Episode listing only"}</small></span><span className="sd-episode-action"><Play size={17}/></span></button>)}</div>:<div className="sd-empty">No episode list returned by the provider.</div>}
    </section></div>}
  </section>;
}
