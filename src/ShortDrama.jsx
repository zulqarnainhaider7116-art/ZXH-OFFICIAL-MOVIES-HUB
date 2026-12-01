"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import Hls from "hls.js";
import { ArrowLeft, ChevronDown, Clapperboard, LoaderCircle, Play, Search, X } from "lucide-react";

const request = async (params) => {
  const query = new URLSearchParams(params);
  const response = await fetch("/api/shortdrama?" + query.toString(), { cache: "no-store" });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === false) throw new Error(payload.error || "Short Drama request failed.");
  return payload;
};
const formatDuration = value => {
  const seconds = Number(value || 0);
  if (!seconds) return "—";
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
};

export default function ShortDrama() {
  const [items, setItems] = useState([]);
  const [platforms, setPlatforms] = useState([]);
  const [platform, setPlatform] = useState("");
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [episodes, setEpisodes] = useState([]);
  const [episodesLoading, setEpisodesLoading] = useState(false);
  const [activeEpisode, setActiveEpisode] = useState(null);
  const [playback, setPlayback] = useState(null);
  const [playLoading, setPlayLoading] = useState(false);
  const [playError, setPlayError] = useState("");
  const [resolution, setResolution] = useState("");
  const videoRef = useRef(null);
  const hlsRef = useRef(null);

  const load = useCallback(async (nextPage = 1, append = false) => {
    if (append) setMore(true); else setLoading(true);
    setError("");
    try {
      const params = query
        ? { op: "search", q: query, page: String(nextPage), limit: "24", ...(platform ? { platform } : {}) }
        : { op: "catalog", page: String(nextPage), limit: "24", ...(platform ? { platform } : {}) };
      const result = await request(params);
      const next = Array.isArray(result.data) ? result.data : [];
      setItems(current => append ? [...current, ...next.filter(item => !current.some(old => old.id === item.id))] : next);
      setPage(nextPage);
    } catch (e) { setError(e.message || "Unable to load dramas."); }
    finally { setLoading(false); setMore(false); }
  }, [query, platform]);

  useEffect(() => {
    request({ op: "platforms" }).then(result => setPlatforms((result.data || []).filter(item => item.enabled)))
      .catch(() => {});
  }, []);
  useEffect(() => { load(1, false); }, [load]);

  const openDrama = async item => {
    setSelected(item); setEpisodes([]); setActiveEpisode(null); setPlayback(null);
    setEpisodesLoading(true); setPlayError("");
    try {
      const [detail, list] = await Promise.all([
        request({ op: "title", id: item.id }),
        request({ op: "episodes", id: item.id })
      ]);
      setSelected(detail.data || item);
      setEpisodes(Array.isArray(list.data) ? list.data : []);
    } catch (e) { setPlayError(e.message || "Unable to load episodes."); }
    finally { setEpisodesLoading(false); }
  };

  const playEpisode = async (episode, requestedResolution = "") => {
    if (!selected || !(episode.resolutions || []).length) return;
    setActiveEpisode(episode); setPlayback(null); setPlayError(""); setPlayLoading(true);
    try {
      const result = await request({
        op: "play", id: selected.id, ep: String(episode.ep),
        ...(requestedResolution ? { res: String(requestedResolution) } : {})
      });
      if (!result.data?.url) throw new Error("No playable media URL was returned for this episode.");
      setPlayback(result.data);
      setResolution(String(result.data.resolution || ""));
    } catch (e) { setPlayError(e.message || "Playback is unavailable for this episode."); }
    finally { setPlayLoading(false); }
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !playback?.url) return;
    if (hlsRef.current) { hlsRef.current.destroy(); hlsRef.current = null; }
    if (/\.m3u8(?:$|\?)/i.test(playback.url) && Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true });
      hlsRef.current = hls;
      hls.loadSource(playback.url); hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => video.play().catch(() => {}));
    } else {
      video.src = playback.url;
      video.play().catch(() => {});
    }
    return () => {
      if (hlsRef.current) { hlsRef.current.destroy(); hlsRef.current = null; }
      video.removeAttribute("src"); video.load();
    };
  }, [playback]);

  useEffect(() => () => { if (hlsRef.current) hlsRef.current.destroy(); }, []);
  const submitSearch = event => { event?.preventDefault(); setQuery(search.trim()); };
  const closeDetails = () => { setSelected(null); setPlayback(null); setEpisodes([]); setActiveEpisode(null); };

  return <section className="sd-page">
    <div className="sd-heading">
      <div><span className="sd-kicker"><Clapperboard size={14}/> XURVYNA ORIGINAL DISCOVERY</span><h1>Short <em>Drama</em></h1><p>Vertical stories. Quick episodes. One more chapter.</p></div>
      <span className="sd-count">{items.length} TITLES</span>
    </div>
    <form className="sd-toolbar" onSubmit={submitSearch}>
      <label className="sd-search"><Search size={18}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search short dramas…"/>{search&&<button type="button" onClick={()=>{setSearch("");setQuery("");}} aria-label="Clear search"><X size={15}/></button>}</label>
      <select aria-label="Filter by platform" value={platform} onChange={e=>setPlatform(e.target.value)}><option value="">All platforms</option>{platforms.map(item=><option key={item.platform} value={item.platform}>{item.platform}</option>)}</select>
      <button className="sd-search-submit" type="submit">SEARCH</button>
    </form>
    {error&&<p className="sd-error" role="alert">{error}</p>}
    {loading?<div className="sd-loading"><LoaderCircle className="sd-spin"/><span>Loading short dramas…</span></div>:items.length?
      <div className="sd-grid">{items.map(item=><button type="button" className="sd-card" key={item.id} onClick={()=>openDrama(item)}>
        <span className="sd-poster">{item.poster?<img src={item.poster} alt={item.title||"Drama poster"} loading="lazy"/>:<span className="sd-no-poster"><Clapperboard/></span>}<b>{item.status||"DRAMA"}</b><i><Play size={18} fill="currentColor"/></i></span>
        <span className="sd-card-copy"><strong>{item.title||"Untitled drama"}</strong><small>{item.platform||"Drama"} · {item.lang||"—"} · {item.episode_count||0} episodes</small></span>
      </button>)}</div>:!error?<div className="sd-empty"><Clapperboard size={32}/><strong>No short dramas found</strong><span>Try another search or platform.</span></div>:null}
    {!query&&items.length>=24&&<button type="button" className="sd-more" disabled={more} onClick={()=>load(page+1,true)}>{more?"LOADING…":"LOAD MORE DRAMAS"}</button>}

    {selected&&<div className="sd-overlay" role="dialog" aria-modal="true" aria-label={selected.title||"Drama details"} onMouseDown={event=>event.target===event.currentTarget&&closeDetails()}>
      <section className="sd-detail">
        <button type="button" className="sd-close" onClick={closeDetails} aria-label="Close"><X/></button>
        <div className="sd-detail-head">{selected.poster&&<img src={selected.poster} alt=""/>}<div><span className="sd-kicker">{selected.platform} · {selected.lang||"—"}</span><h2>{selected.title||"Short Drama"}</h2><p>{selected.synopsis||"Explore the episodes and start watching."}</p><small>{selected.episode_count||episodes.length} episodes · {selected.status||"Series"}</small></div></div>
        {playError&&<p className="sd-error">{playError}</p>}
        {playback&&<div className="sd-player-wrap">
          <div className="sd-player-meta"><strong>Episode {playback.ep} · {playback.resolution||"Auto"}p</strong><span>Links expire in about 5 minutes</span></div>
          <video ref={videoRef} controls playsInline crossOrigin="anonymous" poster={activeEpisode?.thumb||selected.poster||undefined}>
            {(playback.subtitles||[]).map(track=><track key={track.lang} kind="subtitles" src={track.url} srcLang={track.lang} label={track.label||track.lang} default={!!track.default}/>)}
          </video>
          {(playback.renditions||[]).length>1&&<label className="sd-quality">Quality <select value={resolution} onChange={e=>{const rendition=playback.renditions.find(item=>String(item.resolution)===e.target.value);if(rendition){setResolution(String(rendition.resolution));setPlayback(current=>({...current,url:rendition.url,resolution:rendition.resolution}));}}}>{playback.renditions.map(item=><option key={item.resolution} value={item.resolution}>{item.resolution}p</option>)}</select></label>}
          {(playback.subtitles||[]).length>0&&<div className="sd-subtitles"><span>Subtitles available: </span>{playback.subtitles.map(track=><span key={track.lang}>{track.label||track.lang}{track.default?" · Default":""}</span>)}</div>}
        </div>}
        <div className="sd-episodes-head"><strong>Episodes</strong><span>{episodes.length} total</span></div>
        {episodesLoading?<div className="sd-loading"><LoaderCircle className="sd-spin"/> Loading episodes…</div>:<div className="sd-episode-list">{episodes.map(episode=><button type="button" key={episode.ep} className={"sd-episode"+(activeEpisode?.ep===episode.ep?" active":"")} disabled={!episode.resolutions?.length||playLoading} onClick={()=>playEpisode(episode)}>
          <span className="sd-episode-thumb">{episode.thumb?<img src={episode.thumb} alt=""/>:<Play size={16}/>}</span><span className="sd-episode-copy"><strong>Episode {episode.ep}{episode.title?" · "+episode.title:""}</strong><small>{formatDuration(episode.duration_sec)} · {(episode.resolutions||[]).length?episode.resolutions.join(" / ")+"p":"Not available yet"}</small></span><span className="sd-episode-action">{playLoading&&activeEpisode?.ep===episode.ep?<LoaderCircle className="sd-spin"/>:episode.resolutions?.length?<Play size={17}/>:<ChevronDown size={17}/>}</span>
        </button>)}</div>}
      </section>
    </div>}
  </section>;
}
