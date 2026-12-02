"use client";
import React,{useCallback,useEffect,useRef,useState} from "react";
import Hls from "hls.js";
import {ArrowLeft,ChevronDown,ChevronRight,LoaderCircle,Play,Search,SlidersHorizontal,X} from "lucide-react";
const api=async(p)=>{const r=await fetch("/api/shortdrama?"+new URLSearchParams(p),{cache:"no-store"});const d=await r.json().catch(()=>({}));if(!r.ok||d.success===false)throw new Error(d.error?.message||d.error||"Short Drama unavailable.");return d;};
const first=(x,ks,f="")=>{for(const k of ks)if(x?.[k]!==undefined&&x[k]!==null&&x[k]!=="")return x[k];return f;};
const arr=d=>{const seen=new Set();const walk=(v,n=0)=>{if(!v||typeof v!=="object"||n>6||seen.has(v))return[];seen.add(v);if(Array.isArray(v))return v;for(const k of ["data","result","list","items","content","shows","dramas","episodes","categories","records"])if(v[k]!==undefined){const a=walk(v[k],n+1);if(a.length)return a;}for(const c of Object.values(v)){const a=walk(c,n+1);if(a.length)return a;}return[];};return walk(d);};
const norm=x=>({...x,id:String(first(x,["id","showId","show_id","dramaId","drama_id","bookId","book_id","seriesId","series_id","contentId","videoId","video_id"],"")),title:String(first(x,["title","name","showName","show_name","bookName","book_name","seriesName","series_name","dramaName","drama_name","video_name"],"Untitled")),poster:String(first(x,["poster","cover","coverUrl","cover_url","cover_image","coverImage","vertical_cover","verticalCover","image","imageUrl","image_url","thumb","thumb_url","thumbnail"],"")),rating:first(x,["rating","score","vote_average"],"")});
const epUrl=x=>String(first(x,["url","playUrl","play_url","videoUrl","video_url","video","m3u8","streamUrl","stream_url","play_url_hls","src"],""));
const epNum=(x,i)=>Number(first(x,["episode","ep","episodeNo","episode_no","episode_order","episodeOrder","order","number","index"],i+1))||i+1;
const getItems=async(op,extra={})=>arr(await api({op,lang:"en",...extra})).map(norm).filter(x=>x.id&&x.title);
export function ShortDramaLanding({onOpenCollection,onPlay}){
 const [items,setItems]=useState([]),[slide,setSlide]=useState(0),[loading,setLoading]=useState(true),[error,setError]=useState("");
 const load=useCallback(()=>{setLoading(true);setError("");Promise.all([getItems("popular"),getItems("new")]).then(([a,b])=>{const merged=[...a,...b].filter((x,i,z)=>z.findIndex(y=>y.id===x.id)===i);setItems(merged);if(!merged.length)setError("No Short Drama titles were returned by the provider.");}).catch(e=>setError(e.message||"Short Drama could not load.")).finally(()=>setLoading(false));},[]);useEffect(()=>{load();},[load]);
 const hero=items[slide]||items[0];const collection=mode=>onOpenCollection([],mode);
 return <section className="sd-landing">{hero&&<div className="sd-featured"><img src={hero.poster} alt={hero.title} role="button" tabIndex={0} onClick={()=>onPlay(hero)} onKeyDown={e=>{if(e.key==="Enter"||e.key===" ")onPlay(hero);}}/><div className="sd-featured-shade"/><button className="sd-featured-play" onClick={()=>onPlay(hero)}><Play fill="currentColor"/></button><div className="sd-featured-info"><h2>{hero.title}</h2><button onClick={()=>onPlay(hero)}><Play size={14} fill="currentColor"/> Play</button></div><div className="sd-featured-dots">{items.slice(0,5).map((x,i)=><button key={x.id} className={i===slide?"active":""} onClick={()=>setSlide(i)}/>)}</div><button className="sd-featured-next" onClick={()=>setSlide(v=>(v+1)%Math.max(1,items.length))}><ChevronRight/></button></div>}
 <div className="sd-home-actions"><button onClick={()=>collection("new")}>✦ Latest</button><button onClick={()=>collection("hot")}>♨ Hottest</button><button onClick={()=>collection("popular")}>All <ChevronRight size={15}/></button></div>
 <div className="sd-trending-head"><h2>Trending Now 🔥</h2><button onClick={()=>collection("hot")}>All <ChevronRight size={15}/></button></div>
 {loading?<div className="sd-landing-loading"><LoaderCircle className="sd-spin"/></div>:error?<div className="sd-landing-error"><span>{error}</span><button onClick={load}>Retry</button></div>:<div className="sd-trending-row">{items.slice(0,12).map((x,i)=><button className="sd-trending-card" key={x.id} onClick={()=>onPlay(x)}><span className="sd-trending-poster"><img src={x.poster} alt={x.title}/><b>{i+1}</b></span><strong>{x.title}</strong></button>)}</div>}</section>;
}
export default function ShortDrama({initialItems=null,initialMode="popular",onPlay,onBack,initialQuery=""}){
 const [items,setItems]=useState(initialItems||[]),[keywords,setKeywords]=useState([]),[keyword,setKeyword]=useState("all"),[kwOpen,setKwOpen]=useState(false),[filterOpen,setFilterOpen]=useState(false),[searchOpen,setSearchOpen]=useState(false),[search,setSearch]=useState(initialQuery),[loading,setLoading]=useState(!initialItems?.length),[error,setError]=useState("");
 const [mode,setMode]=useState(initialMode==="all"?"popular":initialMode);
 const load=useCallback(async()=>{setLoading(true);setError("");try{let a;if(search.trim())a=await getItems("search",{q:search.trim()});else if(keyword!=="all")a=await getItems("category",{category:keyword});else a=await getItems(mode);setItems(a);}catch(e){setError(e.message);}finally{setLoading(false);}},[search,keyword,mode]);
 useEffect(()=>{api({op:"categories",lang:"en"}).then(d=>setKeywords(arr(d).map((x,i)=>({id:String(first(x,["id","categoryId","category_id","genre_id","type_id","key","code"],i+1)),name:String(first(x,["name","title","categoryName","category_name","genre_name","type_name","keyword"],""))})).filter(x=>x.name))).catch(()=>{});},[]);
 useEffect(()=>{if(initialItems?.length){setItems(initialItems);setLoading(false);}else load();},[initialItems,load]);
 const open=async item=>{try{setError("");const [d,e]=await Promise.all([api({op:"detail",id:item.id,lang:"en"}),api({op:"episodes",id:item.id,lang:"en"})]);const detail=d.data||d.result||d;const episodes=arr(e).map((x,i)=>({...x,number:epNum(x,i),url:epUrl(x)}));if(!episodes.length)throw Error("Episodes list unavailable.");onPlay({source:"shortdrama",kind:"shortdrama",showId:item.id,title:first(detail,["title","name","showName","show_name","dramaName"],item.title),poster:first(detail,["poster","cover","coverUrl","cover_url","cover_image","image","imageUrl"],item.poster),logo:first(detail,["logo","logoUrl","logo_url","brandLogo","brand_logo"],""),description:first(detail,["description","synopsis","intro","desc","story","summary"],""),episodes,episodeNumber:episodes[0].number,streamUrl:episodes[0].url});}catch(e){setError(e.message);}};
 const choose=id=>{setKeyword(id);setKwOpen(false);setFilterOpen(false);};
 return <section className="sd-collection"><div className="sd-collection-bar">{onBack&&<button onClick={onBack}><ArrowLeft size={19}/></button>}<div className="sd-keyword-box"><button className="sd-keyword-trigger" onClick={()=>{setKwOpen(v=>!v);setFilterOpen(false);}}>Keyword <ChevronDown size={16}/></button>{kwOpen&&<div className="sd-keyword-pop"><button className={keyword==="all"?"active":""} onClick={()=>choose("all")}>All</button>{keywords.map(x=><button key={x.id} className={keyword===x.id?"active":""} onClick={()=>choose(x.id)}>{x.name}</button>)}</div>}</div><button className="sd-filter-trigger" onClick={()=>{setFilterOpen(v=>!v);setKwOpen(false);}}>Filter <SlidersHorizontal size={17}/></button><button className="sd-collection-search" onClick={()=>setSearchOpen(v=>!v)}><Search size={19}/></button></div>
 {filterOpen&&<div className="sd-filter-sheet"><div>Filter <button onClick={()=>setFilterOpen(false)}><X size={18}/></button></div><div>{keywords.map(x=><button key={x.id} className={keyword===x.id?"active":""} onClick={()=>choose(x.id)}>{x.name}</button>)}</div></div>}
 {searchOpen&&<div className="sd-inline-search"><Search size={15}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Keyword"/>{search&&<button onClick={()=>setSearch("")}><X size={15}/></button>}</div>}
 {error&&<p className="sd-error">{error}</p>}{loading?<div className="sd-collection-loading"><LoaderCircle className="sd-spin"/></div>:<div className="sd-poster-grid">{items.map(x=><button className="sd-poster-item" key={x.id} onClick={()=>open(x)}><span className="sd-poster-frame"><img src={x.poster} alt={x.title}/><small>English</small>{x.rating&&<b>★ {x.rating}</b>}</span><strong>{x.title}</strong><em>Modern Drama</em></button>)}</div>}</section>;
}
export function ShortDramaPlayer({entry,onBack}){
 const video=useRef(null),hls=useRef(null),stage=useRef(null),episodes=entry.episodes||[],start=Math.max(0,episodes.findIndex(x=>Number(x.number)===Number(entry.episodeNumber)));
 const [index,setIndex]=useState(start),[url,setUrl]=useState(entry.streamUrl||""),[busy,setBusy]=useState(false),[error,setError]=useState(""),[show,setShow]=useState(false);const touchStart=useRef(null);const switching=useRef(false);
 const current=episodes[index]||{number:index+1};
 const deep=v=>{if(!v||typeof v!=="object")return"";const u=epUrl(v);if(/^https?:\/\//i.test(u))return u;for(const c of Object.values(v)){const z=deep(c);if(z)return z;}return"";};
 const choose=useCallback(async n=>{const ep=episodes[n];if(!ep||switching.current)return;switching.current=true;setIndex(n);setBusy(true);setError("");setShow(false);setUrl("");try{let u="";try{const d=await api({op:"play",id:entry.showId,episode:String(ep.number||n+1),lang:"en"});u=deep(d)||ep.url;}catch(apiError){u=ep.url||"";}if(!/^https?:\/\//i.test(u))throw Error("Playback source is not available for this episode.");setUrl(u);}catch(e){setError(e.message||"Episode could not be played.");}finally{setBusy(false);switching.current=false;}},[episodes,entry.showId]);
 useEffect(()=>{if(!url&&episodes.length)choose(start);},[]);
 useEffect(()=>{const v=video.current;if(!v||!url)return;hls.current?.destroy();if(/\.m3u8(?:$|\?)/i.test(url)&&Hls.isSupported()){const h=new Hls();hls.current=h;h.loadSource(url);h.attachMedia(v);h.on(Hls.Events.MANIFEST_PARSED,()=>v.play().catch(()=>{}));}else{v.src=url;v.play().catch(()=>{});}return()=>{hls.current?.destroy();hls.current=null;v.removeAttribute("src");v.load();};},[url]);
 useEffect(()=>{const v=video.current;if(!v)return;const ended=()=>{if(index+1<episodes.length)choose(index+1);};v.addEventListener("ended",ended);return()=>v.removeEventListener("ended",ended);},[index,episodes.length,choose]);
 useEffect(()=>()=>hls.current?.destroy(),[]);
 const handleTouchStart=e=>{touchStart.current={x:e.touches[0].clientX,y:e.touches[0].clientY};};
 const handleTouchEnd=e=>{if(!touchStart.current)return;const dy=e.changedTouches[0].clientY-touchStart.current.y;const dx=e.changedTouches[0].clientX-touchStart.current.x;touchStart.current=null;if(Math.abs(dy)>55&&Math.abs(dy)>Math.abs(dx)){if(dy<0&&index+1<episodes.length)choose(index+1);else if(dy>0&&index>0)choose(index-1);}};
 const full=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await stage.current?.requestFullscreen?.();}catch{}};
 return <main className="sd-player">
  <div className="sd-player-stage" ref={stage} onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
   <video ref={video} playsInline autoPlay controls poster={entry.poster||undefined}/>
   <div className="sd-player-top"><button onClick={onBack}><ArrowLeft/></button><span>EP{String(current.number).padStart(2,"0")}</span><button onClick={full}>⛶</button></div>
   <div className="sd-player-bottom">
    <div className="sd-player-brand"><span className="sd-player-logo">{entry.logo?<img src={entry.logo} alt=""/>:"Z"}</span><span>ZXH OFFICIAL</span></div>
    <strong>{entry.title}</strong>
    {entry.description&&<p>{entry.description}</p>}
    <div><span>EP{current.number} / EP{episodes.length}</span><button onClick={()=>setShow(true)}>Episodes <ChevronDown size={15}/></button></div>
   </div>
   {busy&&<div className="sd-player-busy"><LoaderCircle className="sd-spin"/> Loading episode…</div>}
   {error&&<div className="sd-player-error"><span>{error}</span><button onClick={()=>choose(index)}>Retry</button></div>}
  </div>
  {show&&<div className="sd-episode-modal" role="dialog" aria-modal="true" aria-label="Choose episode">
   <div className="sd-episode-modal-head"><button onClick={()=>setShow(false)}><ArrowLeft size={21}/></button><strong>Episodes</strong><button onClick={()=>setShow(false)}><X size={21}/></button></div>
   <div className="sd-episode-feature"><img src={entry.poster||""} alt=""/><div><strong>{entry.title}</strong><span>{episodes.length} Episodes</span><small>{entry.description||"Select an episode to start watching"}</small></div></div>
   <div className="sd-episode-modal-label"><span>All Episodes</span><span>{index+1} / {episodes.length}</span></div>
   <div className="sd-episode-numbers">{episodes.map((ep,i)=><button key={ep.id||ep.number||i} className={i===index?"active":""} onClick={()=>choose(i)}>{ep.number||i+1}</button>)}</div>
  </div>}
 </main>;
}
