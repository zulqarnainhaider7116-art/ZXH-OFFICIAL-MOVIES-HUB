"use client";
import React, {Suspense, useCallback, useEffect, useMemo, useRef, useState} from "react";
import {
  Search, Home, Film, Tv, Heart, Clock3, UserRound, Menu, X, Play, Globe2, ChevronDown, Layers,
  Plus, Check, Star, ChevronRight, ChevronLeft, Info, Share2, Download, Maximize2, SlidersHorizontal, Clapperboard,
  Sparkles, Bookmark, History, ArrowLeft, AlertCircle, Radio, Sun, Moon, FolderOpen, Bell, Trophy
} from "lucide-react";
const LiveTV = React.lazy(() => import("./LiveTV.jsx"));
const ShortDrama = React.lazy(() => import("./ShortDrama.jsx"));
const ShortDramaLanding = React.lazy(() => import("./ShortDrama.jsx").then(module => ({default:module.ShortDramaLanding})));
const ShortDramaPlayer = React.lazy(() => import("./ShortDrama.jsx").then(module => ({default:module.ShortDramaPlayer})));
import TmdbUniverse from "./TmdbUniverse.jsx";

const IMG_BASE = "https://image.tmdb.org/t/p";

const api = async (path, params={}) => {
  const qs = new URLSearchParams({language:"en-US", ...params});
  const apiBase = window.__ZXH_API_BASE__ || "";
  const res = await fetch(`${apiBase}/api/tmdb${path}?${qs}`);
  if(!res.ok) throw new Error(`TMDB request failed (${res.status})`);
  return res.json();
};
const img = (path, size="w500") => path ? `${IMG_BASE}/${size}${path}` : "";
const backdrop = (path, size="original") => path ? `${IMG_BASE}/${size}${path}` : "";
const titleOf = x => x?.title || x?.name || x?.original_title || x?.original_name || "Untitled";
const yearOf = x => (x?.release_date || x?.first_air_date || "").slice(0,4);
const scoreOf = x => Number(x?.vote_average || 0).toFixed(1);
const GENRE_LABELS = {
  28:"Action",12:"Adventure",16:"Animation",35:"Comedy",80:"Crime",99:"Documentary",
  18:"Drama",10751:"Family",14:"Fantasy",36:"History",27:"Horror",10402:"Music",
  9648:"Mystery",10749:"Romance",878:"Sci-Fi",10770:"TV Movie",53:"Thriller",
  10752:"War",37:"Western",10759:"Action",10762:"Kids",10763:"News",10764:"Reality",
  10765:"Sci-Fi",10766:"Soap",10767:"Talk",10768:"War & Politics"
};
const genreLabelOf = item => {
  const ids=Array.isArray(item?.genre_ids)?item.genre_ids:[];
  return GENRE_LABELS[ids[0]] || (item?.media_type==="tv"||item?.first_air_date?"TV Series":"Movie");
};

const navItems = [
  ["Home", Home, "home"], ["Movies", Film, "movie"], ["Series", Tv, "tv"],
  ["Live TV", Radio, "live"], ["Downloads", Download, "downloads"], ["My List", Heart, "list"], ["History", Clock3, "history"]
];

const ZXH_WALLPAPERS=["/images/zxh-boys-bg.webp","data:image/webp;base64,UklGRuIIAABXRUJQVlA4INYIAADQQwCdASrIAPAAP2Wkx1szLCilqxW70mAsiU3Oi8JfHcNywuY0RekpGI0c77GB57YSd4E/Y50qF9gEAaxq/3VQG2CK17nCLqQPZjEbU4YVZ84XFPjOZXc1MK49R7oxivHjE3VEYeZpBOYBvj6lwboffVzMQakbHMt832J9ak4eKLTQRxNVTWqYDsZVnG+JCsqIhkN9ot25faVEjr/wBuroPHePjG3ZYQsUS9Bg6OYly5Luem7YNzJvN30Z31wvqS36vrQkSTU+YH76SfpNIbzTAUZC9a0tPVrVgBjlhObp0FVFdM/OSMs3ADiW7NurIwww2gPXYbvUmJiG4xUTyoP7l5iwj36Emue3UJCQxf1Imwdb/DCSRj0YWJENBFkwGVjb0cw3SEKAmX4Aw1dcpLbN9grK9C/+4niye4E+4+7SvcpiRr6PIavNu9L7fup75P3ESl61jkgxCBIa5Ccfb3TyTX3mmDIVTYSZPeaelTXf+Pw1wTVnDftL8sjd9ymh6TSw/9a5eMmsn2bFcjM4YkC8nPAyKUv0mn6fLpVLKOzsMy28rNgrZy4OwMMXFi4kORrQRQwjBrYZ3wkdy1dikdd+GNC5Rya2GM80tS6o6I0os9E4QxH1PM3aGDf3HKv+gXt8/uwIthRf6+/raagMlvWYLWZ9/8n2FiPkqB2pqDsmXOdY8A3/PEZx/CsRMnEV4jylCvuqNv3EZQkAD+8uMA0NYaLqnCb9S0pO6yFxym+VmbbCCF4ZBPJc2DmVGdBQMhILFIYZ9nAIM/VWwu6l/iu8ADB2n6MOWKaz6Wiq08G+Fw1qpQAmFi7UANxIRCyL38cQVq70QLUNVMauR+ZrDjEOIY+qWHImRzWm+uiKKWAAUVMq0LW7+gGyLgDrBzS7fzdLN18tDCd9vnmPh8fVfTmQb9ISirP/It5d7Z0OOz+peb3VM9fRASEUbU/b1ZlHYLT+wXGJr2UUACulultj8h3joAgbr8F3mTkGWWv0DEBNcs9CKLQwlY7NIj+yzqn/lhK45cq4ouyW8UuqHG1EaI/+Do7+Irx8+i2OcSxkK5wopfV777JwqFjhPSn4fyGt5We6v926E9OgOOhL+stK5LWmiIkyqUPjRS3PWKiU+k61CaOGwqjswSSO9cVUvAGmvWxkldcoLwp5o0/oCezlSPSiZcXXJ2sKMCn7FuYryx+lXxGi+uxEYjWE/QAveU3g4Z9w0imqgrknTjxCS/OysIGhQd/rduOlxBqzG2+kJ1qi4/MJDDtlu4XTT25Ds7V1LED9UpIw+3iVpDDGVDmPqKYJFSIZfN2dMK1/8oE4M/iTyBygdo3nTDmVEdqJ8zvCzkOvmA6wc/dpiRbvg8twAkX0ZMSzRMFKDFoIFzxSJpQL9yfRoTJr6zZkTNyC6fpGc3WUy8Xyf9MMgtGeNkz8tjmpb1zZgYCRbhFcpDN5auZalR1z0UFgLO7zn01u7QYncA3ETMztvYgSPIiJNYqmsm3CCOeEATuXEGpaGcEqhXTMHPc/Mgmp6R4IB0g5NdgEBKJdsObKAUPGSFU+rovgzo3I0SyVfdb7RUD9i6C20LNEbTSylyIIs41KaiyDxqKXUj18Stn2emh5Sv40liCZiZLyxdSfoYxukc5SDZXL6TF/7xfIo21wLYopmJV0Rlxe9nd45L93XX6RLQub23zXX98n5yyB0Fq7VwgAqwHQAd4YhSfgxsZV+tk4L8diVqZlKeHljmObaFvKNhgXBKpcNv5FYG7gf8l2KcY32APtKWZrQ3o5L/XyzjsPTdF+AVzVNdhKSiAPWuh8fyDDSBrMO6P4pyxlxMM2ReWYjxbFig3B/KqE4kcjBhzJAa1octAKKCy374WtuvuSzPxLhRVZySBI8kf9eF5MV1SRS2WqmQoru2rTxlOPK01eDjq/YLKKxXlmYwAwhr70YA9K7L9fTTykseJSq78B92ochamoslOBI8ezA8GAbkw1JUwd5TI9cDutg2TGP0km42b65tu5EhlxCYlk2s7os24ZSuI+Qq0VlgD8s+svT7GOrbQm/6fQ28BBVOghYg6Lx3PlrH1GuY+g1sTdQ+6t3DoKsuuUlA48FWeaZ0NIBAJCBCvsjZ3vjmXJ0g44VWKxpkcDpmDaoxebcSddzcROZ8WNHm7gIDcUMMhEqJhWBZRoD5baVupY8Du5cq8GqsK9MT/I6Q9Hh3QlHxVAcWR9JrVPHYrcSGk5s6wAS/0esm/6RAWKR5hjXlMT+C3vVJMWH21v4mcskQg9+gjQvY+rCktEZXtG/QrjPfPB1gsZT9ZeBOkJwTZ5U6LZFZDe0O/VBiui0AuVGRgmUfEHWTJkJ7P4ur2nL6zlRxjLgWsKaWbLhCFSkMrpLuiY1twhqc5GsmOtVB5UOwwuB0RqjBGRYm+hqrpDFtkmcvK/ym5tufcfthzDuXP+UTQPXjqsHcYYg+rweA/gV7VMQqlkrnoIcOLDwLoTOTE0eBA+6Vovsr1eAUKrwkgKPG3gf71JLePGyAd2A8UhW6UABd7mY2Pl5AYUVajNgNe2ugRPkMcBOToi+M3YX3VT4OUxVeZco+uvE/MKBUKIOSOzVoEEawUO/LvadDX7jc4OT+pQ4RteoAJjyfmU8AaH0PEjdjbTjVt7+ysbTCV8JSnmczs5X1fCBHyWMyugD/Hhmk2UtLG0h/DVqc9jfCo4e+X2enXIywzdjnp0S/nRwuJLG5wkvN8fduT0Ci7ZAmNdSMzC0d0TqbMrHITGozNryS9m6cV0+hcsZZGZBl/CmDf2V1oSFRmYagLrV4wUkvZ+HQweuyB/jlv4XsItqxE7yc8IumFsaKUO6ZrrdV7bMYgIKoMXJaLvcjtaubebaZBqv3j6vWlkLDUydTTK6ghLg1yq/d6brUdtUPlTjOugai1VtmbiWMdcK+j0QKfmMYAcjc0kMjlHGJJlB6cJyCfbRh2i5h+GSah9aQspDflsEJexv53fH1wI4ETFGnqOfST/1FAVcxggRAAAA"];
function AmbientWallpaper(){
 const [frame,setFrame]=useState({active:0,a:0,b:1});
 useEffect(()=>{
  const preload=ZXH_WALLPAPERS.map(src=>{const image=new Image();image.src=src;return image;});
  const timer=window.setInterval(()=>setFrame(current=>current.active===0?{active:1,a:current.a,b:(current.a+1)%ZXH_WALLPAPERS.length}:{active:0,a:(current.b+1)%ZXH_WALLPAPERS.length,b:current.b}),10000);
  return()=>window.clearInterval(timer);
 },[]);
 return <div className="zxh-wallpaper-rotator" aria-hidden="true">
  <div className="zxh-wallpaper-image" style={{backgroundImage:`url("${ZXH_WALLPAPERS[frame.a]}")`,opacity:frame.active===0?1:0}}/>
  <div className="zxh-wallpaper-image" style={{backgroundImage:`url("${ZXH_WALLPAPERS[frame.b]}")`,opacity:frame.active===1?1:0}}/>
 </div>;
}
function App(){
  const [page,setPage] = useState("home");
  const [theme,setTheme]=useState(()=>{const saved=localStorage.getItem("zxh-theme")||"dark";document.documentElement.dataset.theme=saved;return saved;});
  const toggleTheme=()=>setTheme(current=>{const next=current==="light"?"dark":"light";localStorage.setItem("zxh-theme",next);document.documentElement.dataset.theme=next;return next;});
  useEffect(()=>{document.documentElement.dataset.theme=theme;const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.setAttribute("content",theme==="light"?"#f8f0f7":"#0e1513");},[theme]);
  const [mobileOpen,setMobileOpen] = useState(false);
  const [hero,setHero] = useState(null);
  const [heroItems,setHeroItems] = useState([]);
  const [movieHero,setMovieHero] = useState(null);
  const [seriesHero,setSeriesHero] = useState(null);
  const [recentSearches,setRecentSearches] = useState(()=>JSON.parse(localStorage.getItem("zxh-recent-searches")||"[]"));
  const [rows,setRows] = useState({});
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [selected,setSelected] = useState(null);
  const [player,setPlayer] = useState(null);
  const [playerBackPage,setPlayerBackPage] = useState("home");
  const nativeBackRef=useRef({page:"home",selected:null,player:null,playerBackPage:"home"});
  nativeBackRef.current={page,selected,player,playerBackPage};
  useEffect(()=>{
    const onNativeBack=event=>{
      const current=nativeBackRef.current;
      if(current.selected){setSelected(null);event.preventDefault();return;}
      if(current.player){if(window.history.state?.zxhPage==="player")window.history.back();else{setPlayer(null);setPage(current.playerBackPage||"home");}event.preventDefault();return;}
      if(current.page!=="home"){if(window.history.state?.zxhPage===current.page)window.history.back();else{setPage("home");window.history.replaceState({zxhPage:"home"},"","#home");}event.preventDefault();}
    };
    window.addEventListener("zxh-native-back",onNativeBack);
    return()=>window.removeEventListener("zxh-native-back",onNativeBack);
  },[]);
  const [heroTrailer,setHeroTrailer]=useState(null);
  const [search,setSearch] = useState("");
  const [browseFocus,setBrowseFocus] = useState("");
  const [query,setQuery] = useState("");
  const [searchFilter,setSearchFilter] = useState("all");
  const [searchGenre,setSearchGenre] = useState("all");
  const [searchSort,setSearchSort] = useState("relevance");
  const [searchPage,setSearchPage] = useState(1);
  const [searchTotalPages,setSearchTotalPages] = useState(1);
  const [searchMoreLoading,setSearchMoreLoading] = useState(false);
  const [searchLoading,setSearchLoading] = useState(false);
  const [shortDramaSearchResults,setShortDramaSearchResults] = useState([]);
  const [shortDramaSearchLoading,setShortDramaSearchLoading] = useState(false);
  const [shortDramaCollectionItems,setShortDramaCollectionItems] = useState([]);
  const [shortDramaCollectionMode,setShortDramaCollectionMode] = useState("popular");
  const [shortDramaCollectionLocale,setShortDramaCollectionLocale] = useState("en");
  const [youtubeSearchResults,setYoutubeSearchResults] = useState([]);
  const [youtubeSearchError,setYoutubeSearchError] = useState("");
  const [youtubeSearchLoading,setYoutubeSearchLoading] = useState(false);
  const [youtubeRelatedMusicResults,setYoutubeRelatedMusicResults] = useState([]);
  const [youtubeRelatedVideoResults,setYoutubeRelatedVideoResults] = useState([]);
  const [youtubeExploreVideos,setYoutubeExploreVideos] = useState({music:[],fight:[],dubbed:[],shortTv:[]});
  const [allCollection,setAllCollection]=useState({title:"",items:[],loading:false,error:"",page:0,totalPages:1,path:"",params:{}});
  const [youtubeExploreLoading,setYoutubeExploreLoading] = useState(false);
  const [youtubeExploreError,setYoutubeExploreError] = useState("");
  const [installPromptEvent,setInstallPromptEvent]=useState(null);
  const [showInstallPrompt,setShowInstallPrompt]=useState(false);
  const [installHelpMessage,setInstallHelpMessage]=useState("");

  useEffect(()=>{
    const onBeforeInstall=e=>{
      e.preventDefault();
      setInstallPromptEvent(e);
    };
    const onInstalled=()=>{
      localStorage.setItem("pwaInstalled","true");
      setShowInstallPrompt(false);
      setInstallPromptEvent(null);
      setInstallHelpMessage("");
    };
    window.addEventListener("beforeinstallprompt",onBeforeInstall);
    window.addEventListener("appinstalled",onInstalled);
    if(!window.__ZXH_NATIVE_APP__ && "serviceWorker" in navigator){
      navigator.serviceWorker.register("/sw.js").catch(()=>{});
    }
    return()=>{
      window.removeEventListener("beforeinstallprompt",onBeforeInstall);
      window.removeEventListener("appinstalled",onInstalled);
    };
  },[]);
  const dismissInstallPrompt=()=>{
    localStorage.setItem("pwaInstallPromptDismissed_v2","true");
    setShowInstallPrompt(false);
  };
  const installApp=async()=>{
    if(!installPromptEvent){
      const ua=navigator.userAgent||"";
      if(/iphone|ipad|ipod/i.test(ua)){
        setInstallHelpMessage("On iPhone/iPad: tap the Share button, choose “Add to Home Screen”, then tap Add.");
      }else if(/android/i.test(ua)){
        setInstallHelpMessage("Open your browser menu (⋮) and choose “Install app” or “Add to Home screen”.");
      }else{
        setInstallHelpMessage("Use your browser menu and choose “Install ZXH OFFICIAL XURVYNA” or “Install app”.");
      }
      return;
    }
    try{
      installPromptEvent.prompt();
      const choice=await installPromptEvent.userChoice;
      if(choice?.outcome==="accepted")localStorage.setItem("pwaInstalled","true");
      else localStorage.setItem("pwaInstallPromptDismissed_v2","true");
    }catch(error){
      setInstallHelpMessage("Open your browser menu and choose “Install app” or “Add to Home screen”.");
    }
    setShowInstallPrompt(false);
    setInstallPromptEvent(null);
  };
  const [watchlist,setWatchlist] = useState(()=>JSON.parse(localStorage.getItem("zxh-watchlist")||"[]"));
  const [history,setHistory] = useState(()=>JSON.parse(localStorage.getItem("zxh-history")||"[]"));

  const saveList=(key,value)=>{ localStorage.setItem(key,JSON.stringify(value)); };
  const isSaved = id => watchlist.some(x=>x.id===id);
  const toggleWatch = item => {
    const next = isSaved(item.id) ? watchlist.filter(x=>x.id!==item.id) : [item,...watchlist];
    setWatchlist(next); saveList("zxh-watchlist",next);
  };
  const addHistory = item => {
    const next=[item,...history.filter(x=>x.id!==item.id)].slice(0,30);
    setHistory(next); saveList("zxh-history",next);
  };

  useEffect(()=>{
    const load=async()=>{
      try{
        setLoading(true); setError("");
        const [trending,popularM,popularTV,topM,nowM,airTV,trendingM,trendingTV] = await Promise.all([
          api("/trending/all/week"),
          api("/movie/popular",{region:"US"}),
          api("/tv/popular"),
          api("/movie/top_rated",{region:"US"}),
          api("/movie/now_playing",{region:"US"}),
          api("/tv/on_the_air"),
          api("/trending/movie/week"),
          api("/trending/tv/week")
        ]);
        const optionalShelves=await Promise.allSettled([
          api("/discover/movie",{with_original_language:"hi",region:"IN",sort_by:"popularity.desc",language:"hi-IN"}),
          api("/discover/tv",{with_original_language:"hi",sort_by:"popularity.desc",language:"hi-IN"}),
          api("/discover/tv",{with_genres:"16",with_original_language:"ja",sort_by:"popularity.desc"}),
          api("/tv/top_rated"),
          api("/discover/tv",{with_original_language:"ko",sort_by:"popularity.desc"})
        ]);
        const [hindiMovies,hindiTV,animeTV,topTV,koreanTV]=optionalShelves.map(result=>result.status==="fulfilled"?result.value:{results:[]});
        const clean=a=>a.results?.filter(x=>x.poster_path) || [];
        const trend=clean(trending);
        setHeroItems(trend.slice(0,5));
        setHero(trend[0]);
        setMovieHero((trendingM.results||[]).find(x=>x.backdrop_path)||popularM.results?.[0]||null);
        setSeriesHero((trendingTV.results||[]).find(x=>x.backdrop_path)||popularTV.results?.[0]||null);
        setRows({
          "Trending This Week":trend,
          "Trending Movies":clean(trendingM),
          "Trending Series":clean(trendingTV),
          "Popular Movies":clean(popularM),
          "Popular Series":clean(popularTV),
          "Top Rated":clean(topM),
          "Now Playing":clean(nowM),
          "On Air":clean(airTV),
          "Hindi Movies":clean(hindiMovies),
          "Hindi Series":clean(hindiTV),
          "Anime":clean(animeTV),
          "Top Rated Series":clean(topTV),
          "Korean Series":clean(koreanTV)
        });
      }catch(e){setError(e.message || "Unable to load movies.");}
      finally{setLoading(false);}
    };
    load();
  },[]);

  useEffect(()=>{
    if(page!=="search"||query)return;
    let active=true;
    const searchVideos=async term=>{
      const response=await fetch("/api/youtube/search?q="+encodeURIComponent(term));
      const payload=await response.json().catch(()=>({}));
      if(!response.ok||payload.error)throw new Error(payload.error?.message||payload.error||"Video discovery unavailable.");
      return Array.isArray(payload.results)?payload.results:[];
    };
    setYoutubeExploreLoading(true);
    setYoutubeExploreError("");
    Promise.allSettled([
      searchVideos("latest official Hindi songs music videos"),
      searchVideos("WWE official highlights wrestling"),
      searchVideos("official Hindi dubbed movie trailers clips")
    ]).then(results=>{
      if(!active)return;
      setYoutubeExploreVideos({
        music:results[0].status==="fulfilled"?results[0].value:[],
        fight:results[1].status==="fulfilled"?results[1].value:[],
        dubbed:results[2].status==="fulfilled"?results[2].value:[],
        shortTv:[]
      });
      if(results.every(result=>result.status==="rejected"))setYoutubeExploreError("Music and short-video discovery is temporarily unavailable.");
    }).finally(()=>{if(active)setYoutubeExploreLoading(false);});
    return()=>{active=false;};
  },[page,query]);

  // Rotate the five featured movie/series titles every five seconds.
  useEffect(()=>{
    if(page!=="home"||heroItems.length<2)return;
    const pool=heroItems.slice(0,5);
    const timer=window.setInterval(()=>setHero(current=>{
      const index=pool.findIndex(item=>item.id===current?.id&&item.media_type===current?.media_type);
      return pool[(index+1+pool.length)%pool.length]||pool[0];
    }),5000);
    return()=>window.clearInterval(timer);
  },[page,heroItems]);

  // Rotate the cinematic page backdrop through available TMDB artwork every 10 seconds.
  useEffect(()=>{
    const images=heroItems.filter(item=>item?.backdrop_path).map(item=>backdrop(item.backdrop_path));
    if(!images.length)return;
    let index=0;
    const apply=()=>document.documentElement.style.setProperty("--zxh-ambient-image",`url("${images[index]}")`);
    apply();
    const timer=window.setInterval(()=>{index=(index+1)%images.length;apply();},10000);
    return()=>window.clearInterval(timer);
  },[heroItems]);

  // Keep the featured Hero stable while scrolling.
  useEffect(()=>{
    if(!selected) return;
    document.body.style.overflow="hidden";
    const onKey=e=>e.key==="Escape" && setSelected(null);
    window.addEventListener("keydown",onKey);
    return ()=>{document.body.style.overflow="";window.removeEventListener("keydown",onKey)};
  },[selected]);

  const go = key => { window.history.pushState({zxhPage:key},"","#"+key); setPage(key); setMobileOpen(false); setSearch(""); setQuery(""); setBrowseFocus(""); setPlayer(null); if(key!=="category"&&key!=="live")setActiveCategory(""); window.scrollTo({top:0,behavior:"auto"}); };
  useEffect(()=>{
    if(!window.history.state?.zxhPage) window.history.replaceState({zxhPage:page},"",window.location.pathname+window.location.search);
    const onPop=event=>{const next=event.state?.zxhPage||"home";setPage(next);setPlayer(null);setSelected(null);setMobileOpen(false);setSearch("");setQuery("");setBrowseFocus("");window.scrollTo({top:0,behavior:"auto"});};
    window.addEventListener("popstate",onPop);
    return()=>window.removeEventListener("popstate",onPop);
  },[]);
  const [activeCategory,setActiveCategory]=useState("");
  const [categoryData,setCategoryData]=useState({});
  const [categoryLoading,setCategoryLoading]=useState(false);
  const [categoryError,setCategoryError]=useState("");
  const loadAdultCatalog=async()=>{
    setCategoryLoading(true);setCategoryError("");setCategoryData({});
    try{
      const [moviePages,tvPages]=await Promise.all([
        Promise.all([1,2,3].map(page=>api("/discover/movie",{
          with_genres:"27,53,9648",include_adult:"true",sort_by:"primary_release_date.desc",
          "vote_count.gte":"1",page
        }))),
        Promise.all([1,2,3].map(page=>api("/discover/tv",{
          certification_country:"US",certification:"TV-MA",sort_by:"popularity.desc",page
        })))
      ]);
      const unique=pages=>{
        const seen=new Set();
        return pages.flatMap(data=>data.results||[]).filter(item=>{
          if(!item.id||!item.poster_path||seen.has(item.id))return false;
          seen.add(item.id);return true;
        });
      };
      setCategoryData({
        "Midnight Movies":unique(moviePages).map(item=>({...item,media_type:"movie"})),
        "Midnight TV Series":unique(tvPages).map(item=>({...item,media_type:"tv"}))
      });
    }catch(e){setCategoryError(e.message||"Unable to load Midnight collection.");}
    finally{setCategoryLoading(false);}
  };

  const [countryCode,setCountryCode]=useState("PK");
  const [countryRows,setCountryRows]=useState({});
  const [countryLoading,setCountryLoading]=useState(false);
  const [countryError,setCountryError]=useState("");
  const countryOptions=[["PK","Pakistan"],["US","United States"],["GB","United Kingdom"],["IN","India"],["TR","Turkey"],["KR","South Korea"],["JP","Japan"],["CN","China"],["BD","Bangladesh"],["AE","UAE"],["SA","Saudi Arabia"],["CA","Canada"],["AU","Australia"],["FR","France"],["DE","Germany"],["ES","Spain"],["IT","Italy"],["BR","Brazil"],["MX","Mexico"],["ID","Indonesia"],["TH","Thailand"],["PH","Philippines"],["NG","Nigeria"],["ZA","South Africa"]];
  const loadCountry=async(code=countryCode)=>{
    window.history.pushState({zxhPage:"country"},"","#country");
    setCountryCode(code);setPage("country");setMobileOpen(false);setCountryLoading(true);setCountryError("");setCountryRows({});setPlayer(null);window.scrollTo({top:0,behavior:"auto"});
    try{
      const [movies,action,horror,anime,series,actionTV]=await Promise.all([
        api("/discover/movie",{region:code,sort_by:"popularity.desc"}),
        api("/discover/movie",{region:code,with_genres:"28",sort_by:"popularity.desc"}),
        api("/discover/movie",{region:code,with_genres:"27",sort_by:"popularity.desc"}),
        api("/discover/tv",{with_origin_country:code,with_genres:"16",sort_by:"popularity.desc"}),
        api("/discover/tv",{with_origin_country:code,sort_by:"popularity.desc"}),
        api("/discover/tv",{with_origin_country:code,with_genres:"10759",sort_by:"popularity.desc"})
      ]);
      const clean=(d,type)=>(d.results||[]).filter(x=>x.poster_path).map(x=>({...x,media_type:type}));
      setCountryRows({[(countryOptions.find(x=>x[0]===code)?.[1]||code)+" Movies"]:clean(movies,"movie"),"Action Movies":clean(action,"movie"),"Horror Movies":clean(horror,"movie"),"Anime":clean(anime,"tv"),"TV Series":clean(series,"tv"),"Action Series":clean(actionTV,"tv")});
    }catch(e){setCountryError(e.message||"Could not load country collections.");}
    finally{setCountryLoading(false)}
  };
  const chooseCategory=async(key,label)=>{
    setMobileOpen(false);
    if(key==="live"){setActiveCategory(key);go("live");return;}
    if(key==="shortdrama"){window.history.pushState({zxhPage:"shortdrama"},"","#shortdrama");setActiveCategory(key);setPage("shortdrama");setPlayer(null);setSelected(null);setCategoryData({});setCategoryLoading(false);setCategoryError("");window.scrollTo({top:0,behavior:"auto"});return;}
    if(key==="midnight"){
      window.history.pushState({zxhPage:"category"},"","#category");
      setActiveCategory(key);setPage("category");setPlayer(null);
      window.scrollTo({top:0,behavior:"auto"});
      await loadAdultCatalog();
      return;
    }
    window.history.pushState({zxhPage:"category"},"","#category");
    setActiveCategory(key);setPage("category");setPlayer(null);setCategoryLoading(true);setCategoryError("");setCategoryData({});
    window.scrollTo({top:0,behavior:"auto"});
    try{
      let path="/discover/movie",params={},type="movie",fixedRows=null;
      if(key==="trending"){fixedRows=[["Trending This Week",()=>api("/trending/all/week")],["Trending Movies",()=>api("/trending/movie/week")],["Trending Series",()=>api("/trending/tv/week")],["Popular Movies",()=>api("/movie/popular")],["Popular Series",()=>api("/tv/popular")]];}
      else if(key==="movies"){fixedRows=[["Trending",()=>api("/trending/movie/week")],["Popular",()=>api("/movie/popular")],["Top Rated",()=>api("/movie/top_rated")],["Now Playing",()=>api("/movie/now_playing")]];}
      else if(key==="series"){type="tv";fixedRows=[["Trending TV Shows & Web Series",()=>api("/trending/tv/week")],["Popular Series",()=>api("/tv/popular")],["Top Rated Series",()=>api("/tv/top_rated")],["Currently Airing",()=>api("/tv/on_the_air")]];}
      else if(key==="anime"){path="/discover/tv";type="tv";params={with_genres:"16",with_original_language:"ja"};}
      else if(key==="bollywood"){params={with_original_language:"hi",region:"IN"};}
      else if(key==="hollywood"){params={with_original_language:"en",region:"US"};}
      else if(key==="pakistani"){params={with_original_language:"ur"};}
      else if(key==="korean"){path="/discover/tv";type="tv";params={with_original_language:"ko"};}
      else if(key==="turkish"){path="/discover/tv";type="tv";params={with_original_language:"tr"};}
      else if(key==="action"||key==="comedy"||key==="horror"){params={with_genres:key==="action"?"28":key==="comedy"?"35":"27"};}
      if(fixedRows){
        const results=await Promise.all(fixedRows.map(async([name,load])=>[name,load()]));
        const resolved=await Promise.all(results.map(async([name,promise])=>[name,await promise]));
          const sections={};
        for(const [name,data] of resolved)sections[name]=(data.results||[]).filter(x=>x.poster_path).map(x=>({...x,media_type:mediaTypeFor(x,type)}));
        setCategoryData(sections);
      }else{
        const [trending,popular,topRated]=await Promise.all([
          api(path,{...params,sort_by:"popularity.desc"}),
          api(path,{...params,sort_by:"vote_count.desc"}),
          api(path,{...params,sort_by:"vote_average.desc","vote_count.gte":50})
        ]);
        const clean=data=>(data.results||[]).filter(x=>x.poster_path).map(x=>({...x,media_type:type}));
        setCategoryData({["Trending in "+label]:clean(trending),["Popular "+label]:clean(popular),["Top Rated "+label]:clean(topRated)});
      }
    }catch(e){setCategoryError(e.message||"Unable to load this category.");}
    finally{setCategoryLoading(false);}
  };

  const openPlayer = entry => { setPlayerBackPage(page === "player" ? playerBackPage : page); window.history.pushState({zxhPage:"player"},"","#player"); setPlayer(entry); setSelected(null); setPage("player"); window.scrollTo({top:0,behavior:"auto"}); };
  const openShortDramaCollection = (items,mode="popular",locale="en") => {setShortDramaCollectionItems(items||[]);setShortDramaCollectionMode(mode);setShortDramaCollectionLocale(locale);window.history.pushState({zxhPage:"shortdrama-collection"},"","#shortdrama-collection");setPage("shortdrama-collection");setPlayer(null);setSelected(null);window.scrollTo({top:0,behavior:"auto"});};
  const openShortDramaItem = async item => {
    try {
      const call = async params => {const response=await fetch("/api/shortdrama?"+new URLSearchParams(params),{cache:"no-store"});const payload=await response.json().catch(()=>({}));if(!response.ok||payload.success===false)throw new Error(payload.error?.message||payload.error||"Short Drama request failed.");return payload;};
      const locale=item.locale||"en";const [detail,list]=await Promise.all([call({op:"detail",id:String(item.id),lang:locale}),call({op:"episodes",id:String(item.id),lang:locale})]);
      const unwrap=value=>{if(Array.isArray(value))return value;if(value&&typeof value==="object"){for(const key of ["data","result","list","items","episodes","records","content"])if(value[key]!==undefined){const found=unwrap(value[key]);if(found.length)return found;}}return [];};
      const raw=detail.data||detail.result||detail;const title=raw.title||raw.name||raw.showName||raw.show_name||raw.dramaName||item.title||"Short Drama";const poster=raw.poster||raw.cover||raw.coverUrl||raw.cover_url||raw.cover_image||raw.image||raw.imageUrl||item.poster||"";const logo=raw.logo||raw.logoUrl||raw.logo_url||raw.brandLogo||raw.brand_logo||"";const description=raw.description||raw.synopsis||raw.intro||raw.desc||raw.story||raw.summary||"";const episodes=unwrap(list).map((ep,index)=>({...ep,number:Number(ep.episode||ep.ep||ep.episodeNo||ep.episode_no||ep.episode_order||ep.order||ep.number||index+1),url:ep.url||ep.playUrl||ep.play_url||ep.videoUrl||ep.video_url||ep.video||ep.m3u8||ep.streamUrl||""}));
      if(!episodes.length)throw new Error("اس ڈرامے کی episodes list ابھی دستیاب نہیں۔");
      openPlayer({kind:"shortdrama",source:"shortdrama",title,poster,logo,description,showId:String(item.id),episodeNumber:episodes[0].number,episodes,streamUrl:episodes[0].url,locale});
    } catch(e) {setError(e.message||"Unable to open this Short Drama.");}
  };
  const closePlayer = () => { if(window.history.state?.zxhPage==="player") window.history.back(); else {setPlayer(null);setPage(playerBackPage||"home");window.scrollTo({top:0,behavior:"auto"});} };

  const openDetails=async(item)=>{
    try{
      const type=item.media_type || (item.first_air_date ? "tv":"movie");
      const data=await api(`/${type}/${item.id}`,{append_to_response:"credits,videos,recommendations"});
      let imdbId=data.imdb_id||"";
      try{const ids=await api(`/${type}/${item.id}/external_ids`);imdbId=ids.imdb_id||imdbId;}catch{}
      const servers=[
        {id:"1",name:"SERVER 1",movie:id=>"https://vidlink.pro/movie/"+id,tv:(id,s,e)=>"https://vidlink.pro/tv/"+id+"/"+s+"/"+e},
        {id:"2",name:"SERVER 2",movie:id=>"https://player.vidzee.wtf/embed/movie/"+id,tv:(id,s,e)=>"https://player.vidzee.wtf/embed/tv/"+id+"/"+s+"/"+e},
        {id:"3",name:"SERVER 3",movie:id=>"https://vidrock.net/embed/movie/"+id,tv:(id,s,e)=>"https://vidrock.net/embed/tv/"+id+"/"+s+"/"+e},
        {id:"4",name:"SERVER 4",movie:id=>"https://vidnest.fun/movie/"+id,tv:(id,s,e)=>"https://vidnest.fun/tv/"+id+"/"+s+"/"+e},
        {id:"5",name:"SERVER 5",movie:id=>"https://cinesrc.st/embed/movie/"+id,tv:(id,s,e)=>"https://cinesrc.st/embed/tv/"+id+"?s="+s+"&e="+e},
        {id:"6",name:"SERVER 6",movie:id=>"https://anyplay.stream/embed/movie/68ca4cf7203ee8afe6ee44cf/"+id,tv:(id,s,e)=>"https://anyplay.stream/embed/movie/68ca4cf7203ee8afe6ee44cf/"+id+"/"+s+"/"+e},
        {id:"7",name:"SERVER 7",dynamic:true,movie:()=>"",tv:()=>""},
        {id:"8",name:"SERVER 8",movie:id=>"https://multiembed.mov/?video_id="+id+"&tmdb=1",tv:(id,s,e)=>"https://multiembed.mov/?video_id="+id+"&tmdb=1&s="+s+"&e="+e},
        {id:"9",name:"SERVER 9",movie:id=>"https://vidsrcme.su/embed/movie/"+id,tv:(id,s,e)=>"https://vidsrcme.su/embed/tv/"+id+"/"+s+"/"+e},
        {id:"10",name:"SERVER 10",movie:id=>imdbId?"https://autoembed.co/movie/imdb/"+imdbId:"",tv:(id,s,e)=>imdbId?"https://autoembed.co/tv/imdb/"+imdbId+"-"+s+"-"+e:""},
        {id:"11",name:"SERVER 11",movie:id=>imdbId?"https://www.2embed.cc/embed/"+imdbId:"",tv:(id,s,e)=>imdbId?"https://www.2embed.cc/embedtv/"+imdbId+"&s="+s+"&e="+e:""}
      ];
      const seasons=(data.seasons||[]).filter(x=>Number.isInteger(x.season_number)&&x.season_number>=0).map(x=>({number:x.season_number,name:x.name}));
      const season=Number(seasons.find(x=>x.number>0)?.number||1);
      addHistory({...item,media_type:type});setSelected(null);
      openPlayer({kind:"stream",source:"direct-servers",serverIndex:0,servers,tmdbId:data.id,mediaType:type,vertical:!!item.shortTv,detail:{...data,media_type:type},season,episode:1,seasons,title:titleOf(data),poster:img(data.poster_path,"w780"),description:data.overview||"",imdbId});
    }catch(e){setError("Could not open this title.");}
  };

  const openHeroTrailer=async(item)=>{
    try{
      const type=item.media_type||(item.first_air_date?"tv":"movie");
      const detail=await api(`/${type}/${item.id}`,{append_to_response:"videos"});
      const video=detail.videos?.results?.find(v=>v.site==="YouTube"&&v.type==="Trailer"&&v.key)
        ||detail.videos?.results?.find(v=>v.site==="YouTube"&&v.type==="Teaser"&&v.key);
      if(video?.key)setHeroTrailer({videoId:video.key,title:titleOf(item)});
      else setError("Trailer is not available for this title yet.");
    }catch{setError("Trailer could not be loaded. Please try again.");}
  };
  const closeHeroTrailer=useCallback(()=>setHeroTrailer(null),[]);

  const doSearch=async(e,value)=>{
    e?.preventDefault();
    const q=(value??search).trim();
    if(!q)return;
    const normalized=q.toLowerCase().replace(/\[[^\]]*\]/g," ").replace(/[^a-z0-9\s-]/g," ").replace(/\s+/g," ").trim();
    const categoryIntent=(()=>{
      const movieOnly=/\bmovies?\b/.test(normalized);
      const seriesOnly=/\b(series|shows?|dramas?|kdrama|k-drama)\b/.test(normalized);
      const pair=(label,code,moviePath="/discover/movie",tvPath="/discover/tv",extra={})=>{
        const movie=[moviePath,{...extra,with_original_language:code,sort_by:"popularity.desc"}];
        const tv=[tvPath,{...extra,with_original_language:code,sort_by:"popularity.desc"}];
        return {label,requests:seriesOnly&&!movieOnly?[tv]:movieOnly?[movie]:[movie,tv]};
      };
      
      if(/\b(korean|korea|k\s*drama|kdrama|k-drama)\b/.test(normalized))return pair("Korean","ko");
      if(/\b(hollywood|american)\b/.test(normalized))return pair("Hollywood","en","/discover/movie","/discover/tv",{region:"US",with_origin_country:"US"});
      if(/\b(bollywood|hindi)\b/.test(normalized))return pair("Hindi","hi","/discover/movie","/discover/tv",{region:"IN"});
      if(/\b(pakistani|pakistan)\b/.test(normalized))return pair("Pakistani","ur");
      if(/\b(turkish|turkey)\b/.test(normalized))return pair("Turkish","tr");
      if(/\b(anime|japanese)\b/.test(normalized))return {label:"Anime",requests:[["/discover/movie",{with_genres:"16",with_original_language:"ja",sort_by:"popularity.desc"}],["/discover/tv",{with_genres:"16",with_original_language:"ja",sort_by:"popularity.desc"}]]};
      const genres={action:"28",comedy:"35",horror:"27",romance:"10749",thriller:"53",animation:"16",documentary:"99",crime:"80",fantasy:"14","sci-fi":"878"};
      const genre=Object.keys(genres).find(name=>normalized.split(" ").includes(name));
      if(genre){
        const movie=["/discover/movie",{with_genres:genres[genre],sort_by:"popularity.desc"}];
        const tv=["/discover/tv",{with_genres:genres[genre],sort_by:"popularity.desc"}];
        return {label:genre[0].toUpperCase()+genre.slice(1),requests:seriesOnly&&!movieOnly?[tv]:movieOnly?[movie]:[movie,tv]};
      }
      return null;
    })();
    const browseAliases={trending:"shelf-trending",hot:"shelf-trending",popular:"shelf-trending",movie:"shelf-movies",movies:"shelf-movies",tv:"shelf-series",series:"shelf-series","tv series":"shelf-series","tv shows":"shelf-series",anime:"shelf-anime",hindi:"shelf-hindi","hindi movies":"shelf-hindi","hindi dubbed":"shelf-hindi-dubbed","hindi dubbed movies":"shelf-hindi-dubbed",music:"shelf-music",songs:"shelf-music",wwe:"shelf-fightzone",wrestling:"shelf-fightzone",fight:"shelf-fightzone",fightzone:"shelf-fightzone"};
    const browseTarget=browseAliases[q.toLowerCase()];
    if(browseTarget){
      if(page!=="search")window.history.pushState({zxhPage:"search"},"","#search");
      setPage("search");setQuery("");setSearch(q);setBrowseFocus(browseTarget);
      setSearchLoading(false);setYoutubeSearchLoading(false);window.scrollTo({top:0,behavior:"auto"});return;
    }
    setBrowseFocus("");
    setRecentSearches(current=>{const next=[q,...current.filter(x=>x.toLowerCase()!==q.toLowerCase())].slice(0,8);localStorage.setItem("zxh-recent-searches",JSON.stringify(next));return next;});
    if(page!=="search")window.history.pushState({zxhPage:"search"},"","#search");
    setSearch(q);setPage("search");setQuery(q);setSearchFilter("all");setSearchGenre("all");setSearchSort("relevance");
    setSearchPage(1);setSearchTotalPages(1);setSearchLoading(true);setError("");
    setShortDramaSearchResults([]);setShortDramaSearchLoading(true);
    fetch("/api/shortdrama?op=search&q="+encodeURIComponent(q)+"&lang=en",{cache:"no-store"}).then(async response=>{const payload=await response.json().catch(()=>({}));if(!response.ok||payload.success===false)throw new Error(payload.error||"Short Drama search unavailable");const unwrap=value=>{if(Array.isArray(value))return value;if(value&&typeof value==="object"){for(const key of ["data","result","list","items","shows","dramas","records","content"])if(value[key]!==undefined){const found=unwrap(value[key]);if(found.length)return found;}}return [];};return unwrap(payload).map(item=>({...item,id:String(item.id||item.showId||item.show_id||item.contentId||item.bookId||item.code||""),title:item.title||item.name||item.showName||item.bookName||"Untitled drama",poster:item.poster||item.cover||item.coverUrl||item.image||item.thumb||item.thumbnail||""})).filter(item=>item.id&&item.title);}).then(items=>setShortDramaSearchResults(items)).catch(()=>setShortDramaSearchResults([])).finally(()=>setShortDramaSearchLoading(false));
    setRows(current=>({...current,"Search Results":[]}));setYoutubeSearchLoading(true);setYoutubeSearchError("");
    setYoutubeSearchResults([]);setYoutubeRelatedMusicResults([]);setYoutubeRelatedVideoResults([]);
    window.scrollTo({top:0,behavior:"auto"});
    const youtubeRequest=(term,official=false)=>fetch("/api/youtube/search?q="+encodeURIComponent(term)+(official?"&official=1":"")).then(async response=>{
      const payload=await response.json().catch(()=>({}));
      if(!response.ok||payload.error)throw new Error(payload.error?.message||payload.error||"YouTube search failed.");
      return Array.isArray(payload.results)?payload.results:[];
    });
    // Video results are supplementary; category searches stay focused on movie/series catalogues.
    if(!categoryIntent){
      Promise.allSettled([
        youtubeRequest(q,true),
        youtubeRequest(q+" soundtrack songs official music"),
        youtubeRequest(q+" official video clips trailer")
      ]).then(results=>{
        setYoutubeSearchResults(results[0].status==="fulfilled"?results[0].value:[]);
        if(results[0].status==="rejected")setYoutubeSearchError(results[0].reason?.message||"YouTube search is unavailable.");
        setYoutubeRelatedMusicResults(results[1].status==="fulfilled"?results[1].value:[]);
        setYoutubeRelatedVideoResults(results[2].status==="fulfilled"?results[2].value:[]);
        setYoutubeSearchLoading(false);
      });
    }else{
      setYoutubeSearchResults([]);setYoutubeRelatedMusicResults([]);setYoutubeRelatedVideoResults([]);
      setYoutubeSearchLoading(false);
    }
    try{
      let successful=[];
      if(categoryIntent){
        const discovered=await Promise.all(categoryIntent.requests.map(([path,params])=>api(path,params)));
        successful=discovered;
      }else{
        // Remove bracketed language hints before querying the catalogue, while retaining the original title query.
        const cleanQuery=q.replace(/\s*\[(?:hindi|english|urdu|tamil|telugu|malayalam|kannada|bengali|punjabi|dubbed|subbed)\]\s*/ig," ").replace(/\s+/g," ").trim();
        const terms=[...new Set([q,cleanQuery].filter(Boolean))];
        const attempts=await Promise.allSettled([
          ...terms.map(term=>api("/search/multi",{query:term,include_adult:"false"})),
          ...terms.map(term=>api("/search/multi",{query:term,include_adult:"false",language:"hi-IN"})),
          ...terms.map(term=>api("/search/tv",{query:term,include_adult:"false"}))
        ]);
        successful=attempts.filter(x=>x.status==="fulfilled").map(x=>x.value);
        if(!successful.length)throw attempts.find(x=>x.status==="rejected")?.reason||new Error("Search failed.");
      }
      const collected=successful.flatMap((data,index)=>(data.results||[]).map(item=>({...item,media_type:item.media_type||(categoryIntent?(categoryIntent.requests[index]?.[0].includes("/tv/")?"tv":"movie"):"tv")})));
      const primary=collected.filter(item=>(item.media_type==="movie"||item.media_type==="tv")&&item.poster_path);
      const seen=new Set();
      const merged=primary.filter(item=>{const key=String(item.media_type)+":"+item.id;if(seen.has(key))return false;seen.add(key);return true;});
      const data=successful[0];
      setRows(current=>({...current,"Search Results":merged}));
      setSearchTotalPages(categoryIntent?1:Math.min(Number(data.total_pages||1),500));
    }catch(error){
      setRows(current=>({...current,"Search Results":[]}));
      setError(error?.message||"Search failed. Please try again.");
    }finally{setSearchLoading(false);}
  };

  const loadMoreSearch=async()=>{
    if(searchMoreLoading||searchPage>=searchTotalPages||!query)return;
    const nextPage=searchPage+1;
    setSearchMoreLoading(true);
    try{
      const data=await api("/search/multi",{query,include_adult:"false",page:String(nextPage)});
      const more=(data.results||[]).filter(x=>(x.media_type==="movie"||x.media_type==="tv")&&x.poster_path);
      setRows(current=>{
        const existing=current["Search Results"]||[];
        const seen=new Set(existing.map(item=>String(item.media_type||"")+":"+item.id));
        const unique=more.filter(item=>{
          const key=String(item.media_type||"")+":"+item.id;
          if(seen.has(key))return false;
          seen.add(key);return true;
        });
        return {...current,"Search Results":[...existing,...unique]};
      });
      setSearchPage(nextPage);
      setSearchTotalPages(Math.min(Number(data.total_pages||searchTotalPages),500));
    }catch(e){setError(e.message||"Could not load more search results.");}
    finally{setSearchMoreLoading(false);}
  };

  const openAllCollection=async(title,items,tab)=>{
    window.history.pushState({zxhPage:"ranking"},"","#ranking");
    setPage("ranking");setMobileOpen(false);window.scrollTo({top:0,behavior:"auto"});
    const seed=Array.isArray(items)?items:[];
    if(title.startsWith("Search:")){setAllCollection({title,items:seed,loading:false,error:"",page:1,totalPages:1,path:"",params:{}});return;}
    const firstType=seed.some(item=>item.media_type==="tv"||item.first_air_date)?"tv":"movie";
    const configs={
      "Trending This Week":["/trending/all/week",{}],"Trending":["/trending/all/week",{}],
      "Trending Movies":["/trending/movie/week",{}],"Trending Series":["/trending/tv/week",{}],
      "Popular Movies":["/movie/popular",{}],"Popular Series":["/tv/popular",{}],
      "Top Rated":["/movie/top_rated",{}],"Top Rated Series":["/tv/top_rated",{}],
      "Now Playing":["/movie/now_playing",{}],"On Air":["/tv/on_the_air",{}],
      "Currently Airing":["/tv/on_the_air",{}],"Hindi Movies":["/discover/movie",{with_original_language:"hi",region:"IN"}],
      "Hindi Series":["/discover/tv",{with_original_language:"hi"}],"Anime":["/discover/tv",{with_genres:"16",with_original_language:"ja"}],"Korean Series":["/discover/tv",{with_original_language:"ko",sort_by:"popularity.desc"}],
      "Action":["/discover/movie",{with_genres:"28"}],"Comedy":["/discover/movie",{with_genres:"35"}],
      "Horror":["/discover/movie",{with_genres:"27"}]
    };
    let requestTitle=title,config=configs[title];
    if(title==="Ranking"){
      requestTitle=tab+" Ranking";
      config=tab==="TV Series"?["/tv/top_rated",{}]:tab==="Anime"?["/discover/tv",{with_genres:"16",with_original_language:"ja",sort_by:"vote_average.desc","vote_count.gte":"20"}]:tab==="Trending"?["/trending/all/week",{}]:["/movie/top_rated",{region:"US"}];
    }
    if(!config){
      const tv=seed.length>0&&seed.every(item=>item.media_type==="tv"||item.first_air_date);
      const mixed=seed.some(item=>item.media_type==="tv"||item.first_air_date)&&seed.some(item=>item.media_type==="movie"||item.release_date);
      config=mixed?["/trending/all/week",{}]:[tv?"/discover/tv":"/discover/movie",{sort_by:"popularity.desc"}];
      if(/short\s*tv/i.test(title))config=["/discover/tv",{"with_runtime.gte":"1","with_runtime.lte":"5",sort_by:"popularity.desc"}];
      else if(/anime/i.test(title))config=["/discover/tv",{with_genres:"16",with_original_language:"ja",sort_by:"popularity.desc"}];
      else if(/series|shows|tv|airing/i.test(title))config=["/discover/tv",{sort_by:"popularity.desc"}];
      else if(/hindi|bollywood/i.test(title))config=[tv?"/discover/tv":"/discover/movie",{with_original_language:"hi",region:"IN",sort_by:"popularity.desc"}];
      else if(/korean/i.test(title))config=[/movies?/i.test(title)?"/discover/movie":"/discover/tv",{with_original_language:"ko",sort_by:"popularity.desc"}];
      else if(/turkish/i.test(title))config=["/discover/tv",{with_original_language:"tr",sort_by:"popularity.desc"}];
      else if(/pakistani/i.test(title))config=["/discover/movie",{with_original_language:"ur",sort_by:"popularity.desc"}];
    }
    setAllCollection({title:requestTitle,items:[],loading:true,error:"",page:0,totalPages:1,path:config[0],params:config[1]});
    try{
      const pages=await Promise.all([1,2,3,4,5].map(page=>api(config[0],{...config[1],page:String(page)})));
      const seen=new Set();
      const results=pages.flatMap(data=>data.results||[]).filter(item=>{
        if(!item.id||!item.poster_path)return false;
        const type=item.media_type||(item.first_air_date?"tv":"movie");
        const key=type+":"+item.id;if(seen.has(key))return false;seen.add(key);return true;
      }).map(item=>({...item,media_type:item.media_type||(item.first_air_date?"tv":"movie"),shortTv:/short\s*tv/i.test(requestTitle)}));
      const totalPages=Math.min(500,Math.max(1,...pages.map(data=>Number(data.total_pages||1))));
      setAllCollection({title:requestTitle,items:results,loading:false,error:"",page:Math.min(5,totalPages),totalPages,path:config[0],params:config[1]});
    }catch(error){setAllCollection(current=>({...current,loading:false,error:error.message||"Unable to load this collection."}));}
  };
  const loadMoreAllCollection=async()=>{
    if(allCollection.loading||allCollection.page>=allCollection.totalPages)return;
    const nextPages=Array.from({length:Math.min(5,allCollection.totalPages-allCollection.page)},(_,i)=>allCollection.page+i+1);
    setAllCollection(current=>({...current,loading:true,error:""}));
    try{
      const pages=await Promise.all(nextPages.map(page=>api(allCollection.path,{...allCollection.params,page:String(page)})));
      setAllCollection(current=>{
        const seen=new Set(current.items.map(item=>(item.media_type||"movie")+":"+item.id));
        const more=pages.flatMap(data=>data.results||[]).filter(item=>{
          if(!item.id||!item.poster_path)return false;
          const type=item.media_type||(item.first_air_date?"tv":"movie"),key=type+":"+item.id;
          if(seen.has(key))return false;seen.add(key);return true;
        }).map(item=>({...item,media_type:item.media_type||(item.first_air_date?"tv":"movie")}));
        return {...current,items:[...current.items,...more],page:nextPages[nextPages.length-1],loading:false,totalPages:Math.min(500,Math.max(current.totalPages,...pages.map(data=>Number(data.total_pages||1))))};
      });
    }catch(error){setAllCollection(current=>({...current,loading:false,error:error.message||"Unable to load more titles."}));}
  };

  const sectionData = useMemo(()=>{
    if(page==="ranking"||page==="shortdrama"||page==="shortdrama-collection") return {};
    if(page==="list") return {"My List":watchlist};
    if(page==="history") return {"Continue Exploring":history};
    if(page==="movie") return {"Trending Movies":rows["Trending Movies"]||[],"Popular Movies":rows["Popular Movies"]||[],"Top Rated":rows["Top Rated"]||[],"Now Playing":rows["Now Playing"]||[]};
    if(page==="tv") return {"Trending Series":rows["Trending Series"]||[],"Popular Series":rows["Popular Series"]||[],"On Air":rows["On Air"]||[]};
    if(page==="search") return {"Search Results":rows["Search Results"]||[]};
    if(page==="category") return categoryData;
    if(page==="country") return countryRows;
    return rows;
  },[page,rows,watchlist,history,activeCategory,categoryData,countryRows]);

  const visibleSearchResults = useMemo(()=>{
    const items=(rows["Search Results"]||[]).filter(item=>{
      const typeMatch=searchFilter==="all"||item.media_type===searchFilter||(searchFilter==="anime"&&(item.genre_ids||[]).includes(16));
      const genreMatch=searchGenre==="all"||(item.genre_ids||[]).includes(Number(searchGenre));
      return typeMatch&&genreMatch;
    });
    if(searchSort==="relevance")return items;
    return items.sort((a,b)=>searchSort==="latest"?String(b.release_date||b.first_air_date||"").localeCompare(String(a.release_date||a.first_air_date||"")):searchSort==="rating"?Number(b.vote_average||0)-Number(a.vote_average||0):Number(b.popularity||0)-Number(a.popularity||0));
  },[rows,searchFilter,searchGenre,searchSort]);
  const matchedCollectionTitle=query?searchCollectionTitle(query):"";
  const matchedCollectionItems=matchedCollectionTitle==="Short TV"?visibleSearchResults.map(item=>({...item,shortTv:true})):visibleSearchResults;

  return <div className="app" data-theme={theme} data-page={page}><AmbientWallpaper/>
    {!selected && page!=="player" && page!=="search" && page!=="downloads" && page!=="shortdrama-collection" && <Header search={search} setSearch={setSearch} submit={doSearch} openSearch={()=>go("search")} open={mobileOpen} setOpen={setMobileOpen} go={go} page={page} activeCategory={activeCategory} chooseCategory={chooseCategory} theme={theme} toggleTheme={toggleTheme} countryCode={countryCode} countryOptions={countryOptions} loadCountry={loadCountry}/>}
    {!selected && page==="search" && <SearchTopBar search={search} setSearch={setSearch} submit={doSearch} clearSearch={()=>{setSearch("");setQuery("");setBrowseFocus("");}} onBack={()=>{if(window.history.length>1)window.history.back();else go("home");}}/>}
    {error && <div className="toast"><AlertCircle size={17}/>{error}<button onClick={()=>setError("")}><X size={15}/></button></div>}
    {loading && !hero && page!=="home" && page!=="downloads" ? <div className="loading-screen" role="status" aria-live="polite"><div className="loading-mark"><span className="brand-mark">Z</span><span className="loading-progress"><i/></span></div><strong>ZXH OFFICIAL</strong><span>Preparing your cinema experience…</span></div> :
      <>
        {loading && !hero && page==="home" && <section className="hero hero-loading" aria-label="Featured titles loading"><div className="hero-shade"/><div className="hero-content"><span className="eyebrow">MOVIBOX · HOME</span><h1>Discover your next story</h1><p>Loading featured movies and series…</p><div className="hero-actions"><span className="hero-skeleton-pill"/><span className="hero-skeleton-pill"/></div></div></section>}
        {page==="player" && player ? (player.source==="shortdrama" ? <Suspense fallback={<div className="country-loading">Opening Short Drama Player…</div>}><ShortDramaPlayer entry={player} onBack={closePlayer}/></Suspense> : <PlayerScreen entry={player} onBack={closePlayer} openDetails={openDetails}/>) : page==="live" ? <><Suspense fallback={<div className="loading-screen live-route-loading" role="status" aria-live="polite"><div className="loading-mark"><span className="brand-mark">Z</span><span className="loading-progress"><i/></span></div><strong>ZXH OFFICIAL</strong><span>Opening Live TV…</span></div>}><LiveTV/></Suspense></> : <>
        {(page==="home"||page==="movie"||page==="tv"||page==="category") && (page==="home"?hero:page==="movie"?movieHero:page==="tv"?seriesHero:Object.values(categoryData).flat().find(x=>x?.backdrop_path)) && <Hero item={page==="home"?hero:page==="movie"?movieHero:page==="tv"?seriesHero:Object.values(categoryData).flat().find(x=>x?.backdrop_path)} openDetails={openDetails} openTrailer={openHeroTrailer} toggleWatch={toggleWatch} saved={isSaved((page==="home"?hero:page==="movie"?movieHero:page==="tv"?seriesHero:Object.values(categoryData).flat().find(x=>x?.backdrop_path)).id)}/>}
        <main className={["home","movie","tv"].includes(page) ? "content home-content":"content"}>
          {page==="shortdrama" && <Suspense fallback={<div className="country-loading">Opening Short Drama…</div>}><ShortDramaLanding onOpenCollection={openShortDramaCollection} onPlay={openShortDramaItem}/></Suspense>}
          {page==="shortdrama-collection" && <Suspense fallback={<div className="country-loading">Opening Short Drama collection…</div>}><ShortDrama initialItems={shortDramaCollectionItems} initialMode={shortDramaCollectionMode} initialLocale={shortDramaCollectionLocale} onPlay={openPlayer} onBack={()=>window.history.back()}/></Suspense>}
          {page==="downloads" && <DownloadsScreen onBrowse={()=>go("search")} recommendations={rows["Trending This Week"]||[]} openDetails={openDetails}/>}
          {page==="home" && <RankingModule api={api} openDetails={openDetails} onAll={(tab,items)=>openAllCollection("Ranking",items,tab)}/> }
          {page==="search" && (query ? <><div className="page-head search-results-head"><div><span className="eyebrow">MOVIEBOX · EXPLORE</span><h1>Filter, Explore and Search</h1><p>Results for “{query}” · {(rows["Search Results"]||[]).length} titles</p></div><button className="glass-btn" onClick={()=>go("home")}><ArrowLeft size={16}/> Home</button></div><div className="search-filter-bar" role="group" aria-label="Content type"><button type="button" className={searchFilter==="all"?"active":""} onClick={()=>setSearchFilter("all")}>All <span>{(rows["Search Results"]||[]).length}</span></button><button type="button" className={searchFilter==="movie"?"active":""} onClick={()=>setSearchFilter("movie")}>Movie <span>{(rows["Search Results"]||[]).filter(x=>x.media_type==="movie").length}</span></button><button type="button" className={searchFilter==="tv"?"active":""} onClick={()=>setSearchFilter("tv")}>Series <span>{(rows["Search Results"]||[]).filter(x=>x.media_type==="tv").length}</span></button><button type="button" className={searchFilter==="anime"?"active":""} onClick={()=>setSearchFilter("anime")}>Anime <span>{(rows["Search Results"]||[]).filter(x=>(x.genre_ids||[]).includes(16)).length}</span></button></div><div className="search-genre-bar" role="group" aria-label="Genre filters"><span>GENRE</span>{[["all","All"],["28","Action"],["35","Comedy"],["18","Drama"],["99","Documentary"],["27","Horror"],["53","Thriller"]].map(([id,label])=><button type="button" key={id} className={searchGenre===id?"active":""} onClick={()=>setSearchGenre(id)}>{label}</button>)}</div><div className="search-sort-bar" role="group" aria-label="Sort results"><button type="button" className={searchSort==="relevance"?"active":""} onClick={()=>setSearchSort("relevance")}>Best match</button><button type="button" className={searchSort==="popular"?"active":""} onClick={()=>setSearchSort("popular")}>For you</button><button type="button" className={searchSort==="latest"?"active":""} onClick={()=>setSearchSort("latest")}>Latest</button><button type="button" className={searchSort==="rating"?"active":""} onClick={()=>setSearchSort("rating")}>Rating</button></div></> : <SearchLanding recent={recentSearches} clearRecent={()=>{setRecentSearches([]);localStorage.removeItem("zxh-recent-searches");}} setSearch={setSearch} searchNow={term=>doSearch(null,term)} browseRows={rows} exploreVideos={youtubeExploreVideos} exploreLoading={youtubeExploreLoading} exploreError={youtubeExploreError} browseLoading={loading} focusShelf={browseFocus} openDetails={openDetails} openPlayer={openPlayer} onCollection={openAllCollection} onShortDrama={()=>go("shortdrama")}/> )}
          {page==="list" && <PageTitle icon={<Heart/>} title="My List" text="Your saved cinematic picks."/>}
          {page==="history" && <PageTitle icon={<History/>} title="History" text="Recently explored titles."/>}
          {page==="ranking" && <div className="page-head category-page-head all-ranking-heading"><div><span className="eyebrow">ZXH COLLECTION · {(allCollection.title||"RANKING").toUpperCase()}</span><h1>{allCollection.title||"Ranking"}</h1><p>{allCollection.items.length} available titles · numbered continuously</p></div><button type="button" className="glass-btn" onClick={()=>window.history.back()}><ArrowLeft size={16}/> Back</button></div>}
          {page==="ranking"&&allCollection.loading&&<p className="country-loading">Loading all available titles…</p>}
          {page==="ranking"&&allCollection.error&&<p className="zxh-status-error">{allCollection.error}</p>}
          {page==="ranking"&&!allCollection.error&&(allCollection.title.startsWith("Search:")?<SearchCollectionPage title={allCollection.title} items={allCollection.items} openDetails={openDetails} onBack={()=>window.history.back()}/>:<div className="all-ranking-page"><AllCollectionGrid items={allCollection.items} openDetails={openDetails}/>{allCollection.page<allCollection.totalPages&&<button type="button" className="all-ranking-load-more" onClick={loadMoreAllCollection} disabled={allCollection.loading}>{allCollection.loading?"Loading…":"LOAD MORE TITLES"}</button>}</div>)}
          {page==="category" && activeCategory!=="shortdrama" && <div className="page-head category-page-head"><div><span className="eyebrow">ZXH COLLECTION</span><h1>{categoryLabels[activeCategory]||"Trending"}</h1><p>{activeCategory==="midnight"?"Explore late-night movies and TV-MA series, with each title listed only once.":activeCategory==="series"?"Discover trending TV shows, web series, popular seasons and top-rated series.":"Explore separate trending, popular and top-rated picks in this collection."}</p></div></div>}
          {page==="category"&&activeCategory==="shortdrama"&&<Suspense fallback={<div className="country-loading"/>}><ShortDramaLanding onOpenCollection={openShortDramaCollection} onPlay={openShortDramaItem}/></Suspense>}
          {page==="category"&&activeCategory!=="shortdrama"&&categoryLoading&&<p className="country-loading">Building your {categoryLabels[activeCategory]||"category"} collection…</p>}
          {page==="category"&&activeCategory!=="shortdrama"&&categoryError&&<p className="zxh-status-error">{categoryError}</p>}
          {page==="country" && <div className="page-head category-page-head"><div><span className="eyebrow">COUNTRY COLLECTION</span><h1>{countryOptions.find(x=>x[0]===countryCode)?.[1]||countryCode}</h1><p>Movies, genres, anime and television from your selected country.</p></div></div>}
          {page==="country"&&countryLoading&&<p className="country-loading">Loading country collections…</p>}
          {page==="country"&&countryError&&<p className="zxh-status-error">{countryError}</p>}
          {page==="search"&&query&&<>{(searchLoading||shortDramaSearchLoading)&&!(rows["Search Results"]||[]).length&&!shortDramaSearchResults.length?<div className="search-status" role="status" aria-live="polite">Searching movies, series & short dramas…</div>:null}{!shortDramaSearchLoading&&shortDramaSearchResults.length>0&&<button type="button" className="search-query-collection-card short-drama-search-card" onClick={()=>openShortDramaCollection(shortDramaSearchResults)}><span className="search-query-collection-poster"><img src={shortDramaSearchResults[0]?.poster||""} alt="" loading="lazy"/></span><span><strong>Short Drama Collection</strong><small>{shortDramaSearchResults.length} matching dramas · Open collection</small></span><ChevronRight size={20}/></button>}{matchedCollectionTitle&&!searchLoading&&matchedCollectionItems.length>0&&<button type="button" className="search-query-collection-card" onClick={()=>openAllCollection("Search: "+matchedCollectionTitle,matchedCollectionItems)}><span className="search-query-collection-poster"><img src={img(matchedCollectionItems[0]?.poster_path,"w342")} alt="" loading="lazy"/></span><span><strong>{matchedCollectionTitle}</strong><small>{matchedCollectionItems.length} titles · Open collection</small></span><ChevronRight size={20}/></button>}<div className="search-results-grid">{visibleSearchResults.map((item,index)=><MovieCard key={item.media_type+"-"+item.id+"-"+index} item={item} index={index} openDetails={openDetails}/>)}</div>{!searchLoading&&error&&<div className="search-status search-error" role="alert">{error}</div>}{!searchLoading&&!error&&!visibleSearchResults.length&&<div className="search-status" role="status">No movie or series results found for “{query}”. Try another title or open the Short Drama collection above.</div>}{searchPage<searchTotalPages&&<button type="button" className="search-load-more" onClick={loadMoreSearch} disabled={searchMoreLoading}>{searchMoreLoading?"Loading more…":"LOAD MORE RESULTS"} <ChevronRight size={16}/></button>}</>}
          {page!=="downloads"&&page!=="search"&&page!=="ranking"&&Object.entries(sectionData).map(([name,items])=><MovieRow key={name} title={name} items={items} openDetails={openDetails} ranking onAll={(title,items)=>openAllCollection(title,items)}/>) }
          {page==="home" && <TmdbUniverse api={api} setRows={setRows} openDetails={openDetails} MovieRow={MovieRow} onAll={(title,items)=>openAllCollection(title,items)}/>}
          {page==="search"&&query&&<YouTubeSearchRow title="YouTube Videos" items={youtubeSearchResults} loading={youtubeSearchLoading} error={youtubeSearchError} openPlayer={openPlayer}/>}
          {page==="search"&&query&&<YouTubeSearchRow title="Related Music" items={youtubeRelatedMusicResults} loading={youtubeSearchLoading} error="" openPlayer={openPlayer}/>}
          {page==="search"&&query&&<YouTubeSearchRow title="Related Videos & Clips" items={youtubeRelatedVideoResults} loading={youtubeSearchLoading} error="" openPlayer={openPlayer}/>} 
          {Object.values(sectionData).every(a=>!a?.length) && !(page==="search"&&(youtubeSearchLoading||youtubeSearchResults.length||youtubeRelatedMusicResults.length||youtubeRelatedVideoResults.length)) && !(page==="category"&&categoryLoading) && !(page==="country"&&countryLoading) && page!=="home" && page!=="downloads" && page!=="shortdrama" && page!=="shortdrama-collection" && !(page==="category"&&activeCategory==="shortdrama") && !(page==="search"&&(!query||shortDramaSearchLoading)) && <Empty page={page}/>}
        </main>
        </>}
      </>
    }

    {!selected && page!=="player" && <MobileNav page={page} go={go}/> }
    {heroTrailer&&<TrailerAutoPlayer videoId={heroTrailer.videoId} title={heroTrailer.title} onClose={closeHeroTrailer}/>}
    {!window.__ZXH_NATIVE_APP__ && <div id="installPromptOverlay" className="install-overlay" hidden={!showInstallPrompt} role="dialog" aria-modal="true" aria-labelledby="install-title">
      <div className="install-card">
        <button id="installClose" className="install-close" type="button" onClick={dismissInstallPrompt} aria-label="Close install popup">×</button>
        <img src="/assets/xurvyna-app-icon-512.jpg" alt="ZXH Official Xurvyna" className="install-icon"/>
        <span className="kicker">ZXH / APP EXPERIENCE</span>
        <h2 id="install-title">KEEP ZXH<br/><i>WITH YOU.</i></h2>
        <p>Add ZXH OFFICIAL XURVYNA to your home screen for a clean, app-like experience with faster access.</p>
        {installHelpMessage&&<p className="install-help" role="status">{installHelpMessage}</p>}
        <button id="installBtn" type="button" className="btn dark install-main" onClick={installApp}>INSTALL APP <b>↓</b></button>
        <button id="installLater" type="button" className="install-later" onClick={dismissInstallPrompt}>NOT NOW</button>
      </div>
    </div>}
  </div>
}


function mediaTypeFor(x,fallback){return x.media_type||(x.first_air_date?"tv":fallback);}

function SearchTopBar({search,setSearch,submit,clearSearch,onBack}){
  return <div className="search-screen-topbar"><button type="button" onClick={onBack} aria-label="Back"><ArrowLeft/></button><form className="search-screen-input" role="search" onSubmit={submit}><Search size={20}/><input autoFocus value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search movies, series, actors…"/>{search&&<button type="button" aria-label="Clear search" onClick={clearSearch}><X size={16}/></button>}<button className="search-submit" type="submit">Search</button></form></div>;
}

function SearchLanding({recent,clearRecent,setSearch,searchNow,browseRows,exploreVideos,exploreLoading,exploreError,browseLoading,focusShelf,openDetails,openPlayer,onCollection,onShortDrama}){
  const [activeTab,setActiveTab]=useState("Movie");
  const [communityItems]=useState(["Game of Thrones [Hindi]","Naruto: Shippuden [Hindi]","Money Heist [Hindi]","Bigg Boss [Hindi]"]);
  const trending=(browseRows["Trending Movies"]||browseRows["Trending This Week"]||[]).slice(0,10);
  
  
  const series=(browseRows["Trending Series"]||[]).slice(0,10);
  const videos=activeTab==="Music"?(exploreVideos.music||[]):activeTab==="Community"?(exploreVideos.fight||[]):[];
  const pick=value=>{setSearch(value);searchNow(value);};
  const activeItems=activeTab==="Movie"?trending:activeTab==="Series"?series:[];
  useEffect(()=>{if(focusShelf){const target=focusShelf==="shelf-series"?"Series":focusShelf==="shelf-music"?"Music":focusShelf==="shelf-fightzone"?"Community":focusShelf==="shelf-anime"||focusShelf==="shelf-hindi"?"Movie":"Movie";setActiveTab(target);}},[focusShelf]);
  return <section className="search-landing search-moviebox">
    <div className="search-chip-section">
      <div className="search-chip-heading"><h2>🔥 Everyone is searching</h2></div>
      <div className="search-chips trending-searches">{(communityItems.length?communityItems:trending.slice(0,4).map(titleOf)).map((term,index)=><button type="button" key={term+index} onClick={()=>pick(term)}>{term}</button>)}</div>
    </div>
    {recent.length>0&&<div className="search-chip-section recent-searches"><div className="search-chip-heading"><h2>Recent Searches</h2><button type="button" onClick={clearRecent}>Clear <X size={14}/></button></div><div className="search-chips">{recent.map((term,index)=><button type="button" key={term+index} onClick={()=>pick(term)}>{term}</button>)}</div></div>}
    <div className="search-category-tabs moviebox-tabs" role="tablist" aria-label="Explore categories">
      {["Movie","Series","Short Drama","Music","Community"].map((name,index)=><button type="button" role="tab" aria-selected={activeTab===name} className={activeTab===name?"active":""} key={name} onClick={()=>setActiveTab(name)}>{index===0?"♟ ":index===2?"🎬 ":""}{name}</button>)}
    </div>
    {browseLoading&&!trending.length?<div className="search-status">Loading ranked titles…</div>:null}
    {activeTab==="Short Drama" ? (
      <section className="moviebox-ranking-list">
        <button type="button" className="moviebox-rank-item short-drama-search-entry" onClick={onShortDrama}>
          <span className="moviebox-rank-number">▶</span>
          <span className="moviebox-rank-copy"><strong>Explore Short Drama</strong><small>ShortMax · Drama collections, search, episodes and vertical player</small></span>
        </button>
      </section>
    ) : activeTab==="Movie"||activeTab==="Series" ?(
      <section className="moviebox-ranking-list">
        {activeItems.slice(0,10).map((item,index)=><button type="button" className="moviebox-rank-item" key={item.id+"-"+index} onClick={()=>openDetails(item)}>
          <span className="moviebox-rank-poster"><img src={img(item.poster_path,"w342")} alt={titleOf(item)} loading="lazy"/><b className={"moviebox-rank-number rank-"+(index+1)}>{index+1}</b><small className="moviebox-lang-tag">{item.original_language==="hi"?"Hindi":item.original_language==="pa"?"Punjabi":(item.original_language||"").toUpperCase()}</small></span>
          <span className="moviebox-rank-copy"><strong>{titleOf(item)}</strong><small>🎞️ <b>★ {scoreOf(item)}</b> <i/> {yearOf(item)||"—"} <i/> {item.media_type==="tv"||item.first_air_date?"Series":"Movie"}{item.genre_ids?.length?" · "+(item.genre_ids[0]===28?"Action":item.genre_ids[0]===18?"Drama":"Entertainment"):""}</small></span>
        </button>)}
        {!activeItems.length&&!browseLoading&&<p className="search-status">No titles available in this section yet.</p>}
      </section>
    ):(
      <section className="moviebox-ranking-list">
        {exploreLoading&&!videos.length&&<p className="search-status">Loading {activeTab.toLowerCase()}…</p>}
        {(activeTab==="Music"?videos:videos).slice(0,10).map((video,index)=><button type="button" className="moviebox-rank-item" key={video.id+"-"+index} onClick={()=>openPlayer({kind:"youtube",source:"youtube",youtubeId:video.id,title:video.title,poster:video.thumbnail,channel:video.channel,duration:video.duration,description:video.description,youtubeQueue:videos,youtubeIndex:index})}>
          <span className="moviebox-rank-number">{index+1}</span><span className="moviebox-rank-poster video"><img src={video.thumbnail||""} alt={video.title} loading="lazy"/></span><span className="moviebox-rank-copy"><strong>{video.title}</strong><small>{video.channel||"ZXH Community"} · {video.duration||"Video"}</small></span>
        </button>)}
        {activeTab==="Community"&&!videos.length&&!exploreLoading&&communityItems.map((term,index)=><button type="button" className="moviebox-rank-item community-rank" key={term} onClick={()=>pick(term)}><span className="moviebox-rank-number">{index+1}</span><span className="moviebox-rank-copy"><strong>{term}</strong><small>Popular community search</small></span></button>)}
        {!videos.length&&activeTab==="Music"&&!exploreLoading&&<p className="search-status">Music list is temporarily unavailable.</p>}
      </section>
    )}
  </section>;
}
function YouTubeSearchRow({items,loading,error,openPlayer,title="YouTube Search Results",id}){
  if(!loading&&!error&&!items.length)return null;
  return <section className="row-section youtube-search-section" id={id}>
    <div className="row-head"><div><span className="eyebrow">WATCH INSIDE ZXH</span><h2>{title}</h2></div><span className="zxh-source-label">YouTube videos</span></div>
    {loading&&!items.length&&<p>Loading videos…</p>}
    {error&&<p className="zxh-status-error">{error}</p>}
    {items.length>0&&<div className="mini-grid">{items.slice(0,10).map((video,index)=><button className="movie-card" key={video.id+"-"+index} onClick={()=>openPlayer({kind:"youtube",source:"youtube",youtubeId:video.id,title:video.title,poster:video.thumbnail,channel:video.channel,duration:video.duration,description:video.description,youtubeQueue:items,youtubeIndex:index})}>
      <div className="poster"><img src={video.thumbnail||""} alt={video.title} loading="lazy"/><span className="card-play"><Play size={18} fill="currentColor"/></span></div>
      <div className="card-info"><strong>{video.title}</strong><span>{video.channel||"YouTube"} · {video.duration||"Duration unavailable"}</span></div>
    </button>)}</div>}
  </section>;
}
const categoryItems=[["Trending","trending"],["Movies","movies"],["Series","series"],["Short Drama","shortdrama"],["Midnight","midnight"],["Anime","anime"],["Bollywood","bollywood"],["Hollywood","hollywood"],["Pakistani","pakistani"],["Korean","korean"],["Turkish","turkish"],["Action","action"],["Comedy","comedy"],["Horror","horror"],["Live TV","live"]];
const categoryLabels=Object.fromEntries(categoryItems.map(([label,key])=>[key,label]));
function Header({search,setSearch,submit,openSearch,open,setOpen,go,page,activeCategory,chooseCategory,theme,toggleTheme,countryCode,countryOptions,loadCountry}){
  const sidebarLinks=[
    ["Home",Home,"home"],["Live TV",Radio,"live"],["Sports",Trophy,"live"],
    ["Movies",Film,"movie"],["Web Series",Tv,"tv"],["Downloads",Download,"downloads"],
    ["My List",Heart,"list"],["Watch History",Clock3,"history"]
  ];
  return <header className="header hamyra-header">
    <div className="header-main">
      <button type="button" className="menu-btn hamyra-menu-trigger" aria-label="Open navigation menu" aria-expanded={open} onClick={()=>setOpen(!open)}>{open?<X size={22}/>:<Menu size={22}/>}</button>
      <button type="button" className="brand hamyra-brand" onClick={()=>go("home")} aria-label="ZXH OFFICIAL XURVYNA home">
        <span className="brand-mark">Z</span><span className="brand-wordmark">XURVYNA</span>
      </button>
      <div className="hamyra-header-actions">
        <button type="button" className="hamyra-icon-btn" onClick={()=>go("history")} aria-label="Watch history"><Bell size={19}/></button>
        <button type="button" className="hamyra-icon-btn" onClick={openSearch} aria-label="Search movies and series"><Search size={19}/></button>
      </div>
    </div>
    {open&&<>
      <button type="button" className="menu-scrim hamyra-menu-scrim" aria-label="Close navigation menu" onClick={()=>setOpen(false)}/>
      <aside className="mobile-menu glass hamyra-sidebar" aria-label="Main navigation">
        <div className="hamyra-sidebar-head">
          <div className="hamyra-sidebar-brand"><span className="brand-mark">Z</span><strong>XURVYNA</strong></div>
          <button type="button" className="hamyra-sidebar-close" onClick={()=>setOpen(false)} aria-label="Close menu"><X size={19}/></button>
        </div>
        <div className="hamyra-sidebar-scroll">
          <div className="hamyra-sidebar-label">DISCOVER</div>
          {sidebarLinks.map(([label,Icon,key])=><button type="button" key={label} className={page===key?"active":""} onClick={()=>{setOpen(false);go(key);}}><span className="hamyra-sidebar-icon"><Icon size={17}/></span><span>{label}</span></button>)}
          <div className="hamyra-sidebar-label">BROWSE CATEGORIES</div>
          {categoryItems.filter(([,key])=>key!=="live").map(([label,key])=><button type="button" key={key} className={activeCategory===key?"active":""} onClick={()=>{setOpen(false);chooseCategory(key,label);}}><span className="hamyra-sidebar-icon"><Film size={17}/></span><span>{label}</span></button>)}
          <div className="hamyra-sidebar-label">REGION</div>
          <label className="country-picker"><span>Country</span><select value={countryCode} onChange={e=>loadCountry(e.target.value)}>{countryOptions.map(([code,name])=><option value={code} key={code}>{name}</option>)}</select></label>
          <button type="button" className="country-open-btn" onClick={()=>{setOpen(false);loadCountry(countryCode);}}><Globe2 size={17}/> Explore {countryOptions.find(x=>x[0]===countryCode)?.[1]||countryCode}</button>
        </div>
        <div className="hamyra-sidebar-footer"><span>ZXH OFFICIAL</span><small>POWERED BY ZULQARNAIN X HAIDER</small></div>
      </aside>
    </>}
  </header>
}

function Hero({item,openDetails,openTrailer,toggleWatch,saved}){
  return <section className="hero" style={{"--hero":`url(${backdrop(item.backdrop_path)})`}}>
    <div className="hero-shade"/>
    <div className="hero-content">
      <div className="eyebrow"><Sparkles size={14}/> FEATURED THIS WEEK</div>
      <h1>{titleOf(item)}</h1>
      <div className="meta"><span className="rating"><Star size={14} fill="currentColor"/> {scoreOf(item)}</span><span>{yearOf(item)||"—"}</span><span>{item.media_type==="tv"?"Series":"Movie"}</span><span>HD</span></div>
      <p>{item.overview || "Discover a new cinematic favorite with ZXH Movies."}</p>
      <div className="hero-actions">
        <button className="primary-btn" onClick={()=>openDetails(item)}><Play size={17} fill="currentColor"/> WATCH</button>
        <button className="glass-btn hero-trailer-btn" onClick={()=>openTrailer(item)}><Clapperboard size={16}/> TRAILER</button>
        <button className="glass-btn" onClick={()=>toggleWatch(item)}>{saved?<Check size={17}/>:<Plus size={17}/>} {saved?"IN MY LIST":"ADD TO LIST"}</button>
      </div>
    </div>
    <div className="hero-poster"><img src={img(item.poster_path,"w780")} alt={titleOf(item)} loading="eager"/></div>
    <div className="scroll-cue">SCROLL TO EXPLORE <ChevronRight size={15}/></div>
  </section>
}

function RankingModule({api,openDetails,onAll}){
  const [tab,setTab]=useState("Movies");
  const [items,setItems]=useState([]);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  useEffect(()=>{
    let active=true;
    setLoading(true);setError("");
    const load=async()=>{
      try{
        let data;
        if(tab==="TV Series") data=await api("/tv/top_rated",{page:"1"});
        else if(tab==="Anime") data=await api("/discover/tv",{with_genres:"16",with_original_language:"ja",sort_by:"vote_average.desc","vote_count.gte":"20"});
        else if(tab==="Trending") data=await api("/trending/all/week");
        else data=await api("/movie/top_rated",{region:"US",page:"1"});
        const results=(data.results||[]).filter(item=>item.poster_path).map(item=>({
          ...item,media_type:item.media_type||(tab==="TV Series"||tab==="Anime"?"tv":"movie")
        }));
        if(active)setItems(results.slice(0,5));
      }catch(e){if(active){setItems([]);setError(e.message||"Ranking is temporarily unavailable.");}}
      finally{if(active)setLoading(false);}
    };
    load();
    return()=>{active=false;};
  },[tab]);
  const tabs=["Movies","TV Series","Anime","Trending"];
  return <section className="ranking-module">
    <div className="ranking-head">
      <div><span className="eyebrow">TOP PICKS · UPDATED</span><h2>Ranking</h2></div>
      <button type="button" className="ranking-all" onClick={()=>onAll(tab,items)}>All <ChevronRight size={15}/></button>
    </div>
    <div className="ranking-tabs" role="tablist" aria-label="Ranking category">
      {tabs.map(name=><button type="button" role="tab" aria-selected={tab===name} key={name} className={tab===name?"active":""} onClick={()=>setTab(name)}>{name}</button>)}
    </div>
    {loading?<div className="ranking-list ranking-loading" aria-label="Loading rankings">{[0,1,2,3].map(i=><div className="ranking-skeleton" key={i}><i/><span/></div>)}</div>:
      error?<p className="ranking-error" role="status">{error}</p>:
      <div className="ranking-list">
        {items.map((item,index)=><button type="button" className="ranking-card" key={item.id+"-"+index} onClick={()=>openDetails(item)} aria-label={"Open ranking "+(index+1)+": "+titleOf(item)}>
          <div className="ranking-poster">
            <img src={img(item.poster_path,"w500")} alt={titleOf(item)} loading="lazy" decoding="async"/>
            <span className="ranking-media-type">{item.media_type==="tv"||item.first_air_date?"SERIES":"MOVIE"}</span><span className={"ranking-number rank-"+(index+1)}>{index+1}</span>
            <span className="ranking-score"><Star size={10} fill="currentColor"/>{scoreOf(item)}</span>
          </div>
          <span className="ranking-title">{titleOf(item)}</span>
        </button>)}
      </div>}
  </section>;
}

function MovieRow({title,items,openDetails,id,onAll}){
  if(!items?.length) return null;
  return <section className="row-section home-ranking-collection" id={id}>
    <div className="ranking-head"><div><span className="eyebrow">TOP PICKS · {title.toUpperCase()}</span><h2>{title}</h2></div>{onAll&&<button type="button" className="ranking-all" onClick={()=>onAll(title,items)}>All <ChevronRight size={15}/></button>}</div>
    <div className="ranking-list">
      {items.map((item,index)=><button type="button" className="ranking-card" key={item.media_type+"-"+item.id+"-"+index} onClick={()=>openDetails(item)} aria-label={"Open "+title+" rank "+(index+1)+": "+titleOf(item)}>
        <div className="ranking-poster"><img src={img(item.poster_path,"w500")} alt={titleOf(item)} loading="lazy" decoding="async"/><span className="ranking-media-type">{item.media_type==="tv"||item.first_air_date?"SERIES":"MOVIE"}</span><span className={"ranking-number rank-"+(index+1)}>{index+1}</span><span className="ranking-category-tag">{genreLabelOf(item)}</span><span className="ranking-score"><Star size={10} fill="currentColor"/>{scoreOf(item)}</span></div>
        <span className="ranking-title">{titleOf(item)}</span>
      </button>)}
    </div>
  </section>;
}
function searchCollectionTitle(query){
  const q=String(query||"").toLowerCase().replace(/[^a-z0-9\s-]/g," ").replace(/\s+/g," ").trim();
  if(/\b(korean|korea|k\s*drama|kdrama|k-drama)\b/.test(q))return /\b(movie|movies|film|films)\b/.test(q)?"Most Popular Korean Movies":"Most Popular K-Dramas";
  if(/\b(hindi|bollywood)\b/.test(q))return /\b(series|drama|show)\b/.test(q)?"Popular Hindi Series":"Popular Hindi Movies";
  if(/\b(hollywood|american)\b/.test(q))return "Popular Hollywood Movies";
  if(/\b(pakistani|pakistan)\b/.test(q))return "Popular Pakistani Movies";
  if(/\b(turkish|turkey)\b/.test(q))return "Popular Turkish Series";
  if(/\b(anime|japanese)\b/.test(q))return "Top Anime";
  const genre=["action","comedy","horror","romance","thriller","animation","documentary","crime","fantasy"];
  const match=genre.find(x=>q.split(" ").includes(x));
  return match?"Popular "+match[0].toUpperCase()+match.slice(1)+" Movies":"";
}
function SearchCollectionPage({title,items,openDetails,onBack}){
  const label=title.replace(/^Search:\s*/,"");
  const hero=items.find(item=>item.backdrop_path)||items[0];
  return <main className="search-collection-page">
    <section className="search-collection-hero" style={{backgroundImage:hero?.backdrop_path?"linear-gradient(90deg,rgba(8,9,12,.96),rgba(8,9,12,.50)),url("+img(hero.backdrop_path,"w1280")+")":"linear-gradient(120deg,#161b27,#07090d)"}}>
      <button type="button" className="glass-btn" onClick={onBack}><ArrowLeft size={16}/> Back</button>
      <span className="eyebrow">ZXH OFFICIAL COLLECTION</span><h1>{label}</h1><p>{items.length} titles in this collection</p>
    </section>
    <section className="search-collection-results">{items.map((item,index)=><article className="search-collection-result" key={(item.media_type||"tv")+"-"+item.id}>
      <div className="search-collection-result-poster"><img src={img(item.poster_path,"w342")} alt={titleOf(item)} loading="lazy"/><b>TOP<br/>{String(index+1).padStart(2,"0")}</b></div>
      <div className="search-collection-result-copy"><div className="search-collection-result-title"><strong>{titleOf(item)}</strong><span>★ {scoreOf(item)}</span></div><p>{item.overview||"Discover this title in the ZXH OFFICIAL collection."}</p><button type="button" onClick={()=>openDetails(item)}><Play size={14} fill="currentColor"/> Play</button></div>
    </article>)}</section>
  </main>;
}
function AllCollectionGrid({items,openDetails}){
  if(!items?.length)return <p className="search-status">No titles found in this collection.</p>;
  return <div className="all-ranking-grid">{items.map((item,index)=><button type="button" className="ranking-card" key={(item.media_type||"movie")+"-"+item.id+"-"+index} onClick={()=>openDetails(item)} aria-label={"Open rank "+(index+1)+": "+titleOf(item)}>
    <div className="ranking-poster"><img src={img(item.poster_path,"w500")} alt={titleOf(item)} loading="lazy" decoding="async"/><span className="ranking-media-type">{item.media_type==="tv"||item.first_air_date?"SERIES":"MOVIE"}</span><span className={"ranking-number rank-"+(index+1)}>{index+1}</span><span className="ranking-score"><Star size={10} fill="currentColor"/>{scoreOf(item)}</span></div>
    <span className="ranking-title">{titleOf(item)}</span>
  </button>)}</div>;
}
function MovieCard({item,openDetails,index=0}){
  const isSeries=item.media_type==="tv"||!!item.first_air_date;
  const seasonCount=Number(item.number_of_seasons||item.seasons?.filter(season=>season.season_number>0).length||0);
  const posterLabel=isSeries?(seasonCount?`${seasonCount} ${seasonCount===1?"SEASON":"SEASONS"}`:"SERIES"):"HD";
  return <button className="movie-card" onClick={()=>openDetails(item)} aria-label={`Open ${titleOf(item)} details`} title={titleOf(item)}>
    <div className="poster">
      <img src={img(item.poster_path,"w500")} alt={titleOf(item)} loading="lazy" decoding="async" onError={event=>{event.currentTarget.hidden=true;}}/>
      <span className={"ranking-number rank-"+(index+1)}>{index+1}</span>
      <div className="poster-gloss"/>
      <span className="score"><Star size={11} fill="currentColor"/>{scoreOf(item)}</span>
      <span className={`quality${isSeries?" series-quality":""}`}>{posterLabel}</span>
      <span className="card-play"><Play size={18} fill="currentColor"/></span>
    </div>
    <div className="card-info"><strong>{titleOf(item)}</strong><span>{yearOf(item)||"—"} <i/> {isSeries?"TV Show / Web Series":"Movie"}{seasonCount?` · ${seasonCount} ${seasonCount===1?"Season":"Seasons"}`:""}</span></div>
  </button>
}

function PageTitle({icon,title,text}){return <div className="page-title"><div className="title-icon">{icon}</div><div><span className="eyebrow">YOUR SPACE</span><h1>{title}</h1><p>{text}</p></div></div>}
function Empty({page}){return <div className="empty"><Bookmark size={34}/><h3>{page==="search"?"No titles found":"Nothing here yet"}</h3><p>Try another collection or search for a different title.</p></div>}

function Details({item,close,toggleWatch,saved,openDetails,openPlayer}){
  const [showTrailer,setShowTrailer]=useState(false);
  const [activeSource,setActiveSource]=useState("");
  const activateSource=(source)=>{setActiveSource(source);setShowTrailer(false);setYoutubeResults([]);setYoutubeError("");setYoutubeLoading(false);setArchiveResults([]);setArchiveError("");setArchiveLoading(false);};
  const [archiveResults,setArchiveResults]=useState([]);
  const [archiveLoading,setArchiveLoading]=useState(false);
  const [archiveError,setArchiveError]=useState("");
  const [youtubeResults,setYoutubeResults]=useState([]);
  const [youtubeLoading,setYoutubeLoading]=useState(false);
  const [youtubeError,setYoutubeError]=useState("");
  const findYouTubeVideos=async()=>{
    activateSource("youtube");
    setYoutubeLoading(true);setYoutubeError("");setYoutubeResults([]);
    try{
      const suffix=item.media_type==="tv"?" full episodes":" full movie";
      const response=await fetch("/api/youtube/search?q="+encodeURIComponent(titleOf(item)+suffix));
      const payload=await response.json();
      if(!response.ok||payload.error) throw new Error(payload.error?.message||"YouTube search failed.");
      setYoutubeResults(payload.results||[]);
      if(!(payload.results||[]).length)setYoutubeError("No embeddable long-form YouTube videos found. Try another title.");
    }catch(e){setYoutubeError(e.message||"Unable to search YouTube.");}
    finally{setYoutubeLoading(false);}
  };
  const findArchiveStreams=async()=>{
    activateSource("archive");
    setArchiveLoading(true);setArchiveError("");setArchiveResults([]);
    try{
      const response=await fetch("/api/archive/search?q="+encodeURIComponent(titleOf(item)));
      const payload=await response.json();
      if(!response.ok||payload.error) throw new Error(payload.error?.message||"Public-domain source search failed.");
      setArchiveResults(payload.results||[]);
      if(!(payload.results||[]).length)setArchiveError("No verified public-domain / Creative Commons playable copy was found for this title.");
    }catch(e){setArchiveError(e.message||"Unable to search legal free sources.");}
    finally{setArchiveLoading(false);}
  };
  const [autoWatchLoading,setAutoWatchLoading]=useState(false);
  const [autoWatchError,setAutoWatchError]=useState("");
  const watchNow=async()=>{
    if(autoWatchLoading)return;
    setAutoWatchLoading(true);setAutoWatchError("");setActiveSource("");
    const isSeries=item.media_type==="tv";
    const season=Number(item.seasons?.find(s=>s.season_number>0)?.season_number||1);
    const episode=1;
    let imdbId=item.imdb_id||"";
    try{
      const externalIds=await api(`/${isSeries?"tv":"movie"}/${item.id}/external_ids`);
      imdbId=externalIds.imdb_id||imdbId;
    }catch{}
    const servers=[
      {id:"1",name:"SERVER 1",movie:id=>"https://vidlink.pro/movie/"+id,tv:(id,s,e)=>"https://vidlink.pro/tv/"+id+"/"+s+"/"+e},
      {id:"2",name:"SERVER 2",movie:id=>"https://player.vidzee.wtf/embed/movie/"+id,tv:(id,s,e)=>"https://player.vidzee.wtf/embed/tv/"+id+"/"+s+"/"+e},
      {id:"3",name:"SERVER 3",movie:id=>"https://vidrock.net/embed/movie/"+id,tv:(id,s,e)=>"https://vidrock.net/embed/tv/"+id+"/"+s+"/"+e},
      {id:"4",name:"SERVER 4",movie:id=>"https://vidnest.fun/movie/"+id,tv:(id,s,e)=>"https://vidnest.fun/tv/"+id+"/"+s+"/"+e},
      {id:"5",name:"SERVER 5",movie:id=>"https://cinesrc.st/embed/movie/"+id,tv:(id,s,e)=>"https://cinesrc.st/embed/tv/"+id+"?s="+s+"&e="+e},
      {id:"6",name:"SERVER 6",movie:id=>"https://anyplay.stream/embed/movie/68ca4cf7203ee8afe6ee44cf/"+id,tv:(id,s,e)=>"https://anyplay.stream/embed/movie/68ca4cf7203ee8afe6ee44cf/"+id+"/"+s+"/"+e},
      {id:"7",name:"SERVER 7",dynamic:true,movie:()=>"",tv:()=>""},
      {id:"8",name:"SERVER 8",movie:id=>"https://multiembed.mov/?video_id="+id+"&tmdb=1",tv:(id,s,e)=>"https://multiembed.mov/?video_id="+id+"&tmdb=1&s="+s+"&e="+e},
      {id:"9",name:"SERVER 9",movie:id=>"https://vidsrcme.su/embed/movie/"+id,tv:(id,s,e)=>"https://vidsrcme.su/embed/tv/"+id+"/"+s+"/"+e},
      {id:"10",name:"SERVER 10",movie:id=>imdbId?"https://autoembed.co/movie/imdb/"+imdbId:"",tv:(id,s,e)=>imdbId?"https://autoembed.co/tv/imdb/"+imdbId+"-"+s+"-"+e:""},
      {id:"11",name:"SERVER 11",movie:id=>imdbId?"https://www.2embed.cc/embed/"+imdbId:"",tv:(id,s,e)=>imdbId?"https://www.2embed.cc/embedtv/"+imdbId+"&s="+s+"&e="+e:""}
    ];
    const makeUrl=(server)=>isSeries?server.tv(item.id,season,episode):server.movie(item.id);
    openPlayer({kind:"stream",source:"direct-servers",serverIndex:0,servers,tmdbId:item.id,mediaType:isSeries?"tv":"movie",vertical:!!item.shortTv,detail:item,season,episode,seasons:(item.seasons||[]).filter(x=>Number.isInteger(x.season_number)&&x.season_number>=0).map(x=>({number:x.season_number,name:x.name})),title:titleOf(item),poster:img(item.poster_path,"w780"),description:item.overview||""});
    setAutoWatchLoading(false);
  };
  const trailer=item.videos?.results?.find(v=>v.site==="YouTube"&&v.type==="Trailer"&&v.key)
    || item.videos?.results?.find(v=>v.site==="YouTube"&&v.type==="Teaser"&&v.key);
  const cast=item.credits?.cast?.slice(0,8)||[];
  const rec=item.recommendations?.results?.filter(x=>x.poster_path).slice(0,8)||[];
  return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&close()}>
    <div className="details-modal">
      <button className="modal-close" onClick={close}><X/></button>
      <div className="details-cover" style={{"--cover":`url(${backdrop(item.backdrop_path)})`}}>
        <div className="cover-shade"/>
        <div className="details-top">
          <img src={img(item.poster_path,"w500")} alt={titleOf(item)}/>
          <div className="details-copy">
            <span className="eyebrow">{item.media_type==="tv"?"SERIES":"MOVIE"}</span>
            <h1>{titleOf(item)}</h1>
            <div className="meta"><span className="rating"><Star size={14} fill="currentColor"/> {scoreOf(item)}</span><span>{yearOf(item)||"—"}</span><span>{item.runtime?`${item.runtime} min`:item.number_of_seasons?`${item.number_of_seasons} Seasons`:"HD"}</span></div>
            <p>{item.overview || "No overview available."}</p>
            <div className="hero-actions"><button className="primary-btn" onClick={watchNow} disabled={autoWatchLoading}><Play size={17} fill="currentColor"/> {autoWatchLoading?"Starting…":"WATCH"}</button>{trailer&&<button className="glass-btn" onClick={()=>{setActiveSource("trailer");setShowTrailer(true);}}><Play size={16}/> Trailer</button>}<button className="glass-btn" onClick={()=>toggleWatch(item)}>{saved?<Check/>:<Plus/>}{saved?" In My List":" Add to List"}</button></div>{autoWatchError&&<p className="zxh-status-error" role="status">{autoWatchError}</p>}
            <div className="genres">{item.genres?.map(g=><span key={g.id}>{g.name}</span>)}</div>
          </div>
        </div>
      </div>
      <div className="details-body">
        {activeSource==="youtube"&&(youtubeLoading||youtubeError||youtubeResults.length>0)&&<div className="detail-block youtube-block">
          <div className="trailer-heading"><div><h3>YouTube · Play Inside ZXH</h3><span className="zxh-source-label">Official YouTube embedded player · no app redirect</span></div></div>
          {youtubeLoading&&<p>Finding embeddable long-form videos…</p>}
          {youtubeError&&<p className="zxh-status-error">{youtubeError}</p>}
          {youtubeResults.map((video,index)=><button className="zxh-source-result" key={video.id+"-"+index} onClick={()=>openPlayer({kind:"youtube",source:"youtube",youtubeId:video.id,title:video.title,poster:video.thumbnail,channel:video.channel,duration:video.duration,description:video.description,youtubeQueue:youtubeResults,youtubeIndex:index})}>
            <img src={video.thumbnail||""} alt="" loading="lazy"/><span><strong>{video.title}</strong><small>{video.channel} · {video.duration||"Duration unavailable"} · YouTube embed</small></span><Play size={17}/>
          </button>)}
          <p className="youtube-note">Only videos that allow embedding can play here. Full-film availability and viewing rights depend on the uploader.</p>
        </div>}
        {activeSource==="archive"&&(archiveLoading||archiveError||archiveResults.length>0)&&<div className="detail-block archive-block">
          <div className="trailer-heading"><div><h3>Free Legal Streaming Sources</h3><span className="zxh-source-label">Internet Archive · verified license metadata</span></div></div>
          {archiveLoading&&<p>Searching public-domain and Creative Commons videos…</p>}
          {archiveError&&<p className="zxh-status-error">{archiveError}</p>}
          {archiveResults.map((source,index)=><button className="zxh-source-result" key={source.id+"-"+index} onClick={()=>openPlayer({kind:"archive",source:"archive",id:source.id,title:source.title,poster:source.poster,streamUrl:source.url,format:source.format,license:source.license})}>
            <span className="episode-number"><Play size={15}/></span><span><strong>{source.title}</strong><small>{source.format} · {source.license}</small></span><ChevronRight size={18}/>
          </button>)}
        </div>}
        {activeSource==="trailer"&&showTrailer&&trailer&&<div className="detail-block trailer-block"><div className="trailer-heading"><h3>Now Playing · {titleOf(item)} Trailer</h3><button className="glass-btn" onClick={()=>setShowTrailer(false)}><X size={15}/> Close</button></div><div className="trailer-frame"><iframe src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(trailer.key)}?autoplay=1&rel=0&modestbranding=1`} title={`${titleOf(item)} trailer`} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/></div></div>}
        <div className="detail-block"><h3>About this title</h3><p>{item.overview || "No description available."}</p></div>
        {cast.length>0&&<div className="detail-block"><h3>Cast</h3><div className="cast">{cast.map(c=><div className="cast-item" key={c.id}><img src={img(c.profile_path,"w185")} alt={c.name}/><strong>{c.name}</strong><span>{c.character}</span></div>)}</div></div>}
        {rec.length>0&&<section className="detail-block details-more-like-this"><div className="zxh-more-like-heading"><h3>More Like This</h3></div><div className="zxh-more-like-grid">{rec.map((x,index)=>{const recommendation={...x,media_type:item.media_type};return <button type="button" className="ranking-card" key={x.id+"-"+index} onClick={()=>openDetails(recommendation)}><div className="ranking-poster"><img src={img(x.poster_path,"w500")} alt={titleOf(x)} loading="lazy"/><span className="ranking-media-type">{item.media_type==="tv"?"SERIES":"MOVIE"}</span><span className={"ranking-number rank-"+(index+1)}>{index+1}</span><span className="ranking-category-tag">{genreLabelOf(recommendation)}</span><span className="ranking-score"><Star size={10} fill="currentColor"/>{scoreOf(x)}</span></div><span className="ranking-title">{titleOf(x)}</span></button>})}</div></section>}
      </div>
    </div>
  </div>
}


function YouTubeAutoPlayer({entry}){
  const hostRef=useRef(null);
  const playerRef=useRef(null);
  const indexRef=useRef(Math.max(0,entry.youtubeIndex||0));
  const [activeIndex,setActiveIndex]=useState(indexRef.current);
  const [fallbackMessage,setFallbackMessage]=useState("");
  const queue=Array.isArray(entry.youtubeQueue)&&entry.youtubeQueue.length?entry.youtubeQueue:[{id:entry.youtubeId,title:entry.title,channel:entry.channel,duration:entry.duration}];
  const active=queue[Math.min(activeIndex,queue.length-1)];
  useEffect(()=>{
    let cancelled=false;
    const mount=()=>{
      if(cancelled||!hostRef.current||!window.YT?.Player)return;
      playerRef.current=new window.YT.Player(hostRef.current,{
        videoId:queue[indexRef.current]?.id,
        playerVars:{autoplay:1,rel:0,playsinline:1,origin:window.location.origin},
        events:{
          onError:()=>{
            if(cancelled)return;
            const next=indexRef.current+1;
            if(next<queue.length){
              indexRef.current=next;
              setActiveIndex(next);
              setFallbackMessage("This video is blocked or unavailable. Trying the next playable result…");
              playerRef.current?.loadVideoById(queue[next].id);
            }else{
              setFallbackMessage("All matching YouTube results refused playback. Try another title or source.");
            }
          }
        }
      });
    };
    if(window.YT?.Player) mount();
    else{
      const previous=window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady=()=>{if(typeof previous==="function")previous();mount()};
      if(!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')){
        const script=document.createElement("script");
        script.src="https://www.youtube.com/iframe_api";
        document.head.appendChild(script);
      }
    }
    return ()=>{cancelled=true;if(playerRef.current){try{playerRef.current.destroy()}catch{}playerRef.current=null}};
  },[]);
  return <div className="youtube-auto-player">
    <div ref={hostRef} className="youtube-iframe-host"/>
    {fallbackMessage&&<p className="youtube-fallback-message" role="status">{fallbackMessage}</p>}
    <div className="youtube-queue-status">Playing result {Math.min(activeIndex+1,queue.length)} of {queue.length}: {active?.title||entry.title}</div>
  </div>;
}

function TrailerAutoPlayer({videoId,title,onClose}){
 return <div className="zxh-trailer-overlay" role="dialog" aria-modal="true" aria-label={title+" trailer"}>
   <div className="zxh-trailer-box">
     <button type="button" className="zxh-trailer-close" onClick={onClose} aria-label="Close trailer">×</button>
     <div className="zxh-trailer-host">
       <iframe
         src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&controls=1&rel=0&playsinline=1&modestbranding=1`}
         title={title+" trailer"}
         allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
         referrerPolicy="strict-origin-when-cross-origin"
         allowFullScreen
       />
     </div>
   </div>
 </div>;
}

function PlayerScreen({entry,onBack,openDetails}){
  const [showPlayerInfo,setShowPlayerInfo]=useState(false);
  const [activeCastMember,setActiveCastMember]=useState(null);
  const [castWorks,setCastWorks]=useState([]);
  const [castWorksLoading,setCastWorksLoading]=useState(false);
  const [castWorksError,setCastWorksError]=useState("");
  const [downloadNotice,setDownloadNotice]=useState("");
  const downloadNoticeTimer=useRef(null);
  const playerCast=entry.detail?.credits?.cast||entry.detail?.cast||[];
  const loadCastWorks=async(person)=>{
    if(activeCastMember?.id===person.id){setActiveCastMember(null);setCastWorks([]);return;}
    setActiveCastMember(person);setCastWorks([]);setCastWorksError("");setCastWorksLoading(true);
    try{const data=await api(`/person/${person.id}/combined_credits`);const works=[...(data.cast||[]),...(data.crew||[])].filter(x=>x.id&&x.poster_path).sort((a,b)=>(b.popularity||0)-(a.popularity||0));const seen=new Set();setCastWorks(works.filter(x=>{const k=x.id+":"+(x.media_type||"");if(seen.has(k))return false;seen.add(k);return true;}).slice(0,30));}
    catch(error){setCastWorksError(error.message||"Unable to load credits.");}
    finally{setCastWorksLoading(false);}
  };
  const flashDownloadNotice=message=>{
    setDownloadNotice(message);
    if(downloadNoticeTimer.current)clearTimeout(downloadNoticeTimer.current);
    window.setTimeout(()=>document.getElementById("zxh-player-download-error")?.scrollIntoView({behavior:"smooth",block:"center"}),80);
    downloadNoticeTimer.current=setTimeout(()=>{
      setDownloadNotice("");
      window.setTimeout(()=>document.querySelector(".zxh-cinverse-player .player-shell")?.scrollIntoView({behavior:"smooth",block:"start"}),100);
    },2200);
  };
  useEffect(()=>()=>{if(downloadNoticeTimer.current)clearTimeout(downloadNoticeTimer.current);},[]);
  const detail=entry.detail||{};
  const [activeServerIndex,setActiveServerIndex]=useState(Math.max(0,Number(entry.serverIndex)||0));
  const [selectedSeason,setSelectedSeason]=useState(Number(entry.season||1));
  const [selectedEpisode,setSelectedEpisode]=useState(Number(entry.episode||1));
  const [seasonEpisodes,setSeasonEpisodes]=useState([]);
  const [seasonEpisodesLoading,setSeasonEpisodesLoading]=useState(false);
  const [seasonEpisodesError,setSeasonEpisodesError]=useState("");
  const [server7Data,setServer7Data]=useState(null);
  const [server7Loading,setServer7Loading]=useState(false);
  const [server7Error,setServer7Error]=useState("");
  const [server7SelectedUrl,setServer7SelectedUrl]=useState("");
  const [savedToList,setSavedToList]=useState(()=>{try{return JSON.parse(localStorage.getItem("zxh-my-list")||"[]").some(x=>String(x.id)===String(entry.tmdbId||entry.id));}catch{return false;}});
  const [playerTab,setPlayerTab]=useState("for-you");
  const [playerRecommendations,setPlayerRecommendations]=useState([]);
  const [recommendationsLoading,setRecommendationsLoading]=useState(false);
  const [recommendationsError,setRecommendationsError]=useState("");
  const playerTitle=entry.title||detail.title||detail.name||"Now Playing";
  const playerYear=(detail.release_date||detail.first_air_date||entry.year||"").slice(0,4);
  const playerCountry=detail.production_countries?.[0]?.name||detail.origin_country?.[0]||"";
  const playerGenre=detail.genres?.[0]?.name||entry.genre||"";
  const playerRating=detail.vote_average||entry.rating||"";
  const toggleMyList=()=>{
    try{
      const list=JSON.parse(localStorage.getItem("zxh-my-list")||"[]");
      const exists=list.some(x=>String(x.id)===String(entry.tmdbId||entry.id));
      const next=exists?list.filter(x=>String(x.id)!==String(entry.tmdbId||entry.id)):[...list,{id:entry.tmdbId||entry.id,title:playerTitle,poster,media_type:entry.mediaType||"movie",addedAt:Date.now()}];
      localStorage.setItem("zxh-my-list",JSON.stringify(next));setSavedToList(!exists);
    }catch{setSavedToList(value=>!value);}
  };
  const sharePlayer=async()=>{
    const url=window.location.href;
    try{if(navigator.share)await navigator.share({title:playerTitle,url});else if(navigator.clipboard)await navigator.clipboard.writeText(url);}catch{}
  };
  const scrollToDownloads=()=>{const hasDirect=downloads.length>0||!!(server7Data?.download?.download_url||server7Data?.download?.download_page);if(!hasDirect){flashDownloadNotice("Download not available — streaming only.");return;}const target=document.getElementById("zxh-player-downloads")||document.getElementById("zxh-player-download-source");target?.scrollIntoView({behavior:"smooth",block:"center"});};
  useEffect(()=>{
    if(entry.source!=="direct-servers"||entry.mediaType!=="tv")return;
    let cancelled=false;
    setSeasonEpisodesLoading(true);setSeasonEpisodesError("");setSeasonEpisodes([]);
    api(`/tv/${entry.tmdbId}/season/${selectedSeason}`).then(data=>{
      if(cancelled)return;
      const episodes=Array.isArray(data.episodes)?data.episodes:[];
      setSeasonEpisodes(episodes);
      setSelectedEpisode(current=>episodes.some(ep=>ep.episode_number===current)?current:Number(episodes[0]?.episode_number||1));
      if(!episodes.length)setSeasonEpisodesError("No episodes are listed for this season.");
    }).catch(error=>{if(!cancelled)setSeasonEpisodesError(error.message||"Unable to load episodes.");})
      .finally(()=>{if(!cancelled)setSeasonEpisodesLoading(false);});
    return()=>{cancelled=true;};
  },[entry.source,entry.mediaType,entry.tmdbId,selectedSeason]);
  useEffect(()=>{
    if(entry.source==="youtube"||entry.source==="archive")return;
    let cancelled=false;
    const type=entry.mediaType==="tv"||entry.kind==="episode"?"tv":"movie";
    const id=entry.tmdbId||detail.id||entry.id;
    if(!id)return;
    setRecommendationsLoading(true);setRecommendationsError("");setPlayerRecommendations([]);
    api(`/${type}/${id}/recommendations`).then(data=>{
      if(cancelled)return;
      setPlayerRecommendations((data.results||[]).filter(item=>item.poster_path).slice(0,20).map(item=>({...item,media_type:type})));
    }).catch(error=>{if(!cancelled)setRecommendationsError(error.message||"Could not load recommendations.");})
      .finally(()=>{if(!cancelled)setRecommendationsLoading(false);});
    return()=>{cancelled=true;};
  },[entry.source,entry.mediaType,entry.kind,entry.tmdbId,entry.id,detail.id]);
  const activeServer=entry.source==="direct-servers"?entry.servers?.[activeServerIndex]:null;
  useEffect(()=>{
    if(activeServer?.id!=="7")return;
    let cancelled=false;
    setServer7Loading(true);setServer7Error("");setServer7Data(null);setServer7SelectedUrl("");
    const params=new URLSearchParams({
      q:entry.title||"Unknown title",
      tmdb:String(entry.tmdbId),
      type:entry.mediaType==="tv"?"tv":"movie",
      season:String(selectedSeason),
      episode:String(selectedEpisode)
    });
    fetch("/api/davidcyril/watch?"+params.toString())
      .then(async response=>{
        const payload=await response.json().catch(()=>null);
        if(!response.ok||!payload?.success||!payload?.result)throw new Error(payload?.error?.message||"SERVER 7 could not find a playable source.");
        return payload.result;
      })
      .then(result=>{
        if(cancelled)return;
        const streams=Object.entries(result.streams||{}).filter(([,url])=>typeof url==="string"&&/^https?:\/\//i.test(url)).map(([name,url])=>({name,url}));
        if(!streams.length)throw new Error("SERVER 7 returned no playable sources for this title.");
        setServer7Data({...result,streams});
        setServer7SelectedUrl(streams[0].url);
      })
      .catch(error=>{if(!cancelled)setServer7Error(error.message||"SERVER 7 is temporarily unavailable.");})
      .finally(()=>{if(!cancelled)setServer7Loading(false);});
    return()=>{cancelled=true;};
  },[activeServer?.id,entry.title,entry.tmdbId,entry.mediaType,selectedSeason,selectedEpisode]);
  const directEmbedUrl=activeServer
    ?(activeServer.dynamic?server7SelectedUrl:(entry.mediaType==="tv"?activeServer.tv(entry.tmdbId,selectedSeason,selectedEpisode):activeServer.movie(entry.tmdbId)))
    :entry.embedUrl;
  const playerShellRef=useRef(null);
  const nativeVideoRef=useRef(null);
  const [isFullscreen,setIsFullscreen]=useState(false);
  const [forceLandscape,setForceLandscape]=useState(false);
  useEffect(()=>{const sync=()=>{const active=!!document.fullscreenElement;setIsFullscreen(active);if(active){try{const orientation=window.screen?.orientation;if(orientation?.lock){Promise.resolve(orientation.lock("landscape")).then(()=>setForceLandscape(false)).catch(()=>setForceLandscape(window.matchMedia("(orientation: portrait)").matches));}else setForceLandscape(window.matchMedia("(orientation: portrait)").matches);}catch{setForceLandscape(window.matchMedia("(orientation: portrait)").matches);}}else{setForceLandscape(false);try{window.screen?.orientation?.unlock?.()}catch{}}};document.addEventListener("fullscreenchange",sync);return()=>document.removeEventListener("fullscreenchange",sync)},[]);
  const togglePlayerFullscreen=async()=>{try{if(document.fullscreenElement){await document.exitFullscreen();return;}const el=playerShellRef.current;if(!el)return;const request=el.requestFullscreen||el.webkitRequestFullscreen;if(!request)throw new Error("Fullscreen is not supported by this browser.");await request.call(el,{navigationUI:"hide"});let locked=false;try{if(window.screen?.orientation?.lock){await window.screen.orientation.lock("landscape");locked=true;}}catch{}setForceLandscape(!locked && window.matchMedia("(orientation: portrait)").matches);}catch(e){console.warn("Fullscreen:",e);setForceLandscape(true)}};
  const streams=Array.isArray(detail.streams)?detail.streams.filter(s=>s&&s.url):[];
  const downloads=[...(Array.isArray(detail.downloads)?detail.downloads.filter(d=>d&&d.url):[]),...(server7Data?.download&&(server7Data.download.download_url||server7Data.download.download_page)?[{url:server7Data.download.download_url||server7Data.download.download_page,filename:server7Data.download.filename,label:"Download"}]:[])].filter((item,index,list)=>list.findIndex(x=>x.url===item.url)===index);
  const poster=detail.poster||entry.poster||"";
  const queueDownload=resource=>{try{const current=JSON.parse(localStorage.getItem("zxh-download-queue")||"[]");const item={id:String(entry.tmdbId||entry.id||"title")+"-"+Date.now(),title:playerTitle,poster,url:resource.url,filename:resource.filename||"",label:resource.label||"Download",mediaType:entry.mediaType||"movie",addedAt:Date.now()};localStorage.setItem("zxh-download-queue",JSON.stringify([item,...current.filter(x=>x.url!==item.url)].slice(0,60)));}catch{}};
  const embedPath="";
  if(entry.vertical)return <main className="short-tv-watch-screen">
    <div className="short-tv-watch-top"><button type="button" onClick={onBack} aria-label="Back"><ArrowLeft size={22}/></button><span>EP{String(selectedEpisode).padStart(2,"0")}</span><button type="button" onClick={togglePlayerFullscreen}>{isFullscreen?"Exit":"Fullscreen"}</button></div>
    <section className="short-tv-watch-frame" ref={playerShellRef}>
      {entry.source==="direct-servers"?(activeServer?.id==="7"?(server7Loading?<div className="server7-status">Connecting…</div>:server7Error?<div className="server7-status server7-error">{server7Error}</div>:server7SelectedUrl?<iframe key={server7SelectedUrl} src={server7SelectedUrl} title={playerTitle} allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen loading="eager"/>:<div className="server7-status">No playable source available.</div>):<iframe key={directEmbedUrl} src={directEmbedUrl} title={playerTitle+" · ZXH OFFICIAL"} allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen loading="eager" referrerPolicy="strict-origin-when-cross-origin"/>):<div className="server7-status">No playable source is available.</div>}
      <div className="short-tv-watch-gradient"/>
      <div className="short-tv-watch-actions"><button type="button" onClick={()=>flashDownloadNotice("Download not available — streaming only.")}><Download size={22}/></button><button type="button" onClick={toggleMyList}><Bookmark size={22} fill={savedToList?"currentColor":"none"}/></button><button type="button" onClick={sharePlayer}><Share2 size={22}/></button></div>
      <div className="short-tv-watch-caption"><span className="short-tv-watch-series">{detail.name||playerTitle}</span><h1>{playerTitle}</h1><p>{seasonEpisodes.find(ep=>ep.episode_number===selectedEpisode)?.overview||detail.overview||"Watch short episodes in the ZXH OFFICIAL vertical player."}</p></div>
      <div className="short-tv-watch-episode"><Layers size={17}/><span>EP{String(selectedEpisode).padStart(2,"0")} / EP{String(seasonEpisodes.length||detail.number_of_episodes||1).padStart(2,"0")}</span><select aria-label="Select episode" value={selectedEpisode} onChange={event=>setSelectedEpisode(Number(event.target.value))}>{(seasonEpisodes.length?seasonEpisodes:[{episode_number:1,name:"Episode 1"}]).map(ep=><option key={ep.id||ep.episode_number} value={ep.episode_number}>EP{String(ep.episode_number).padStart(2,"0")} · {ep.name||"Episode "+ep.episode_number}</option>)}</select><ChevronDown size={17}/></div>
      <div className="short-tv-watch-bottom"><button type="button" onClick={togglePlayerFullscreen}><Maximize2 size={16}/> Fullscreen</button><span>VERTICAL SHORT TV · ZXH OFFICIAL</span><button type="button" onClick={()=>setSelectedEpisode(current=>Math.min(seasonEpisodes.length||current+1,current+1))}>Next <ChevronRight size={16}/></button></div>
    </section>
    {downloadNotice&&<div className="zxh-player-download-error" role="status">{downloadNotice}</div>}
  </main>;
  return <main className="player-page zxh-cinverse-player">
    <div className="player-topbar">
      <div className="player-controls"><button className="glass-btn" onClick={onBack}><ArrowLeft size={17}/> Back</button><button className="glass-btn" onClick={togglePlayerFullscreen}><span>{isFullscreen?"Exit Fullscreen":"Fullscreen"}</span></button></div>
      <span className="zxh-source-label">ZXH OFFICIAL PLAYER</span>
    </div>
    <section className={"player-shell"+(forceLandscape?" force-landscape":"")+(entry.vertical?" short-tv-player":"")} ref={playerShellRef}>
      {entry.source==="archive" ? <video ref={nativeVideoRef} className="archive-video" controls autoPlay playsInline poster={poster||undefined}><source src={entry.streamUrl} type={entry.format==="MPEG4"?"video/mp4":entry.format==="WebM"?"video/webm":undefined}/>Your browser cannot play this video format.</video> : entry.source==="youtube" ? <YouTubeAutoPlayer key={entry.youtubeId} entry={entry}/> : activeServer?.id==="7" ? (server7Loading?<div className="server7-status">Connecting to SERVER 7…</div>:server7Error?<div className="server7-status server7-error">{server7Error}</div>:server7SelectedUrl?<iframe key={server7SelectedUrl} src={server7SelectedUrl} title={playerTitle} allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen loading="eager" referrerPolicy="strict-origin-when-cross-origin"/>:<div className="server7-status">Choose an available source below.</div>) : (entry.source==="direct-servers"?<iframe key={directEmbedUrl} src={directEmbedUrl} title={playerTitle+" · ZXH OFFICIAL"} allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen loading="eager" referrerPolicy="strict-origin-when-cross-origin"/>:<div className="server7-status">No playable source is available.</div>)}
    </section>
    <section className="zxh-player-details">
      <div className="zxh-player-titleline"><div><h1>{playerTitle}</h1><button type="button" className="zxh-info-link" onClick={()=>setShowPlayerInfo(value=>!value)} aria-expanded={showPlayerInfo}>Info <ChevronRight size={19}/></button></div></div>
      <div className="zxh-player-meta"><span>◉</span>{playerRating&&<><span className="zxh-rating">★ {Number(playerRating).toFixed(1)}</span><i>|</i></>}{playerYear&&<><span>{playerYear}</span><i>|</i></>}{playerCountry&&<><span>{playerCountry}</span><i>|</i></>}{playerGenre&&<span>{playerGenre}</span>}</div>
      <div className="zxh-player-actions">
        <button type="button" onClick={toggleMyList}><Plus size={21}/>{savedToList?"Added to list":"Add to list"}</button>
        <button type="button" onClick={sharePlayer}><Share2 size={21}/>Share</button>
        <button type="button" onClick={scrollToDownloads}><Download size={21}/>Download</button>
        <button type="button" onClick={togglePlayerFullscreen}><Maximize2 size={20}/>View</button>
      </div>
      {showPlayerInfo&&<section className="zxh-player-info-panel" id="zxh-player-info-panel"><div className="zxh-info-panel-head"><h2>{playerTitle}</h2><button type="button" onClick={()=>setShowPlayerInfo(false)}>CLOSE</button></div><div className="zxh-info-facts"><span>{entry.mediaType==="tv"?"TV SERIES":"MOVIE"}</span>{playerYear&&<span>{playerYear}</span>}{playerCountry&&<span>{playerCountry}</span>}{playerRating&&<span>★ {Number(playerRating).toFixed(1)}</span>}</div><div className="genres">{(detail.genres||[]).map(g=><span key={g.id}>{g.name}</span>)}</div><p>{detail.overview||entry.description||"No description available."}</p>{playerCast.length>0&&<><h3>Cast & Crew</h3><div className="zxh-cast-strip">{playerCast.slice(0,16).map(person=><button type="button" key={person.id} className={activeCastMember?.id===person.id?"active":""} onClick={()=>loadCastWorks(person)}><img src={img(person.profile_path,"w185")} alt={person.name}/><strong>{person.name}</strong><small>{person.character||person.known_for_department||"Cast"}</small></button>)}</div></>}{activeCastMember&&<div className="zxh-person-works"><h3>{activeCastMember.name} · Filmography</h3>{castWorksLoading&&<p>Loading titles…</p>}{castWorksError&&<p>{castWorksError}</p>}<div className="zxh-person-works-grid">{castWorks.map((work,index)=><button type="button" key={work.id+"-"+index} onClick={()=>openDetails({...work,media_type:work.media_type||"movie"})}><img src={img(work.poster_path,"w342")} alt={titleOf(work)}/><span>{titleOf(work)}</span></button>)}</div></div>}{(detail.recommendations?.results||[]).filter(x=>x.poster_path).length>0&&<div className="zxh-info-recommendations"><h3>More Like This</h3><div className="zxh-person-works-grid">{detail.recommendations.results.filter(x=>x.poster_path).slice(0,12).map((work,index)=><button type="button" key={work.id+"-rec-"+index} onClick={()=>openDetails({...work,media_type:entry.mediaType})}><img src={img(work.poster_path,"w342")} alt={titleOf(work)}/><span>{titleOf(work)}</span></button>)}</div></div>}</section>}
      <section className="zxh-player-resources" id="zxh-player-resources">
        <div className="zxh-resource-heading"><h2>Resources</h2><span>Available playback sources</span></div>
        {entry.source==="direct-servers"&&<div className={"player-playback-selectors"+(entry.mediaType==="tv"?" is-series":"")} aria-label="Playback selection">
          {entry.mediaType==="tv"&&<>
            <label><span>SEASON</span><select value={selectedSeason} onChange={event=>setSelectedSeason(Number(event.target.value))}>{(entry.seasons||[]).map(season=><option key={season.number} value={season.number}>Season {season.number}</option>)}</select></label>
            <label><span>EPISODE</span><select value={selectedEpisode} onChange={event=>setSelectedEpisode(Number(event.target.value))} disabled={seasonEpisodesLoading||!seasonEpisodes.length}>{seasonEpisodes.map(episode=><option key={episode.id||episode.episode_number} value={episode.episode_number}>Episode {episode.episode_number}</option>)}</select></label>
          </>}
          <label><span>SERVER</span><select value={activeServerIndex} onChange={event=>setActiveServerIndex(Number(event.target.value))}>{entry.servers.map((server,index)=><option key={server.id} value={index}>{server.name}</option>)}</select></label>
          {seasonEpisodesLoading&&<small>Loading episodes…</small>}
          {seasonEpisodesError&&<small className="series-picker-error">{seasonEpisodesError}</small>}
        </div>}
        {entry.source==="direct-servers"&&activeServer?.id==="7"&&server7Data?.streams?.length>0&&<div className="zxh-resource-list">{server7Data.streams.map((source,index)=><button type="button" key={source.name||source.url} className={server7SelectedUrl===source.url?"active":""} onClick={()=>setServer7SelectedUrl(source.url)}><span>{source.name||"SERVER 7."+index+1}</span><small>{server7SelectedUrl===source.url?"PLAYING":"SELECT SOURCE"}</small></button>)}</div>}
        
      </section>
      {entry.source==="youtube"&&<p className="youtube-note">Now playing inside ZXH OFFICIAL.</p>}
      
      {downloads.length>0&&<section className="player-data-block zxh-player-downloads" id="zxh-player-downloads"><div className="player-download-list">{downloads.map((d,i)=><a key={d.url||i} href={d.url} download={d.filename||undefined} onClick={()=>queueDownload({url:d.url,filename:d.filename,label:d.label||"Download "+(i+1)})}>{d.label||"Download "+(i+1)} <Download size={16}/></a>)}</div></section>}
      {downloadNotice&&<p id="zxh-player-download-error" className="zxh-player-download-error zxh-download-flash" role="status">{downloadNotice}</p>}
      <div className="zxh-player-tabs"><button className={playerTab==="for-you"?"active":""} onClick={()=>setPlayerTab("for-you")}>For you</button><button className={playerTab==="comments"?"active":""} onClick={()=>setPlayerTab("comments")}>Comments</button></div>
      {playerTab==="for-you"&&<section className="zxh-player-for-you">{recommendationsLoading&&<p className="zxh-player-recommend-note">Loading recommendations…</p>}{recommendationsError&&<p className="zxh-player-recommend-note">{recommendationsError}</p>}{playerRecommendations.length>0&&<><div className="zxh-recommend-heading"><span className="eyebrow">ZXH OFFICIAL · FOR YOU</span><h2>Recommended for you</h2></div><div className="zxh-recommend-grid">{playerRecommendations.map((item,index)=><button type="button" className="ranking-card" key={(item.media_type||"movie")+"-"+item.id+"-"+index} onClick={()=>openDetails(item)} aria-label={"Open recommendation "+titleOf(item)}><div className="ranking-poster"><img src={img(item.poster_path,"w500")} alt={titleOf(item)} loading="lazy" decoding="async"/><span className="ranking-media-type">{item.media_type==="tv"||item.first_air_date?"SERIES":"MOVIE"}</span><span className={"ranking-number rank-"+(index+1)}>{index+1}</span><span className="ranking-category-tag">{genreLabelOf(item)}</span><span className="ranking-score"><Star size={10} fill="currentColor"/>{scoreOf(item)}</span></div><span className="ranking-title">{titleOf(item)}</span></button>)}</div></>}{!recommendationsLoading&&!recommendationsError&&!playerRecommendations.length&&<p className="zxh-player-recommend-note">No recommendations available for this title yet.</p>}</section>}
      {playerTab==="comments"&&<div className="zxh-player-recommend-note">Comments are not available for this title yet.</div>}
    </section>
  </main>
}


function DownloadsScreen({onBrowse,recommendations=[],openDetails}){
  const [tab,setTab]=useState("moviebox");
  const [items,setItems]=useState(()=>{try{return JSON.parse(localStorage.getItem("zxh-download-queue")||"[]");}catch{return [];}});
  const [localFiles,setLocalFiles]=useState([]);
  const fileInput=useRef(null);
  const formatSize=bytes=>{if(!Number.isFinite(bytes)||bytes<=0)return "Unknown size";const units=["B","KB","MB","GB"];let value=bytes,index=0;while(value>=1024&&index<units.length-1){value/=1024;index++;}return value.toFixed(index?1:0)+" "+units[index];};
  const removeItem=id=>{const next=items.filter(item=>item.id!==id);setItems(next);localStorage.setItem("zxh-download-queue",JSON.stringify(next));};
  const addFiles=event=>{const chosen=Array.from(event.target.files||[]).map((file,index)=>({id:file.name+"-"+file.lastModified+"-"+index,name:file.name,size:file.size,url:URL.createObjectURL(file)}));setLocalFiles(current=>[...chosen,...current]);event.target.value="";};
  return <section className="downloads-screen">
    <div className="downloads-titlebar"><h1>Downloads</h1></div>
    <div className="downloads-section-head"><h2>Downloaded</h2></div>
    <div className="downloads-tabs" role="tablist" aria-label="Download categories">
      <button type="button" role="tab" aria-selected={tab==="moviebox"} className={tab==="moviebox"?"active":""} onClick={()=>setTab("moviebox")}>MovieBox</button>
      <button type="button" role="tab" aria-selected={tab==="local"} className={tab==="local"?"active":""} onClick={()=>setTab("local")}>Local files</button>
      <button type="button" role="tab" aria-selected={tab==="received"} className={tab==="received"?"active":""} onClick={()=>setTab("received")}>Received</button>
    </div>
    {tab==="moviebox" && (items.length>0 ? <div className="downloads-list">{items.map(item=><article className="download-entry" key={item.id}>
      {item.poster?<img src={item.poster.startsWith("http")?item.poster:"https://image.tmdb.org/t/p/w185"+item.poster} alt="" loading="lazy"/>:<div className="download-entry-placeholder"><Download size={22}/></div>}
      <div className="download-entry-copy"><strong>{item.title}</strong><span>{item.label||"Download source"} · Ready</span></div>
      <a className="download-entry-action" href={item.url} download={item.filename||undefined}><Download size={17}/></a>
      <button className="download-entry-remove" type="button" aria-label="Remove download" onClick={()=>removeItem(item.id)}><X size={16}/></button>
    </article>)}</div> : <div className="downloads-empty">
      <div className="downloads-empty-art"><Download size={42}/><span>⌁</span></div>
      <p>Your downloads will show up here</p>
      <button type="button" onClick={onBrowse}>Find more free sources</button>
    </div>)}
    {tab==="local" && <div className="downloads-local">
      <input ref={fileInput} type="file" accept="video/*,audio/*" multiple hidden onChange={addFiles}/>
      <button type="button" className="downloads-pick-files" onClick={()=>fileInput.current?.click()}><FolderOpen size={19}/> Browse local files</button>
      {localFiles.length?localFiles.map(file=><article className="download-entry" key={file.id}><div className="download-entry-placeholder"><Play size={20}/></div><div className="download-entry-copy"><strong>{file.name}</strong><span>{formatSize(file.size)}</span></div><a className="download-entry-action" href={file.url} target="_blank" rel="noreferrer"><Play size={17}/></a></article>):<div className="downloads-empty compact"><div className="downloads-empty-art"><FolderOpen size={38}/></div><p>Browse videos and audio saved on your device</p><button type="button" onClick={()=>fileInput.current?.click()}>Browse files</button></div>}
    </div>}
    {tab==="received" && <div className="downloads-empty compact"><div className="downloads-empty-art"><FolderOpen size={38}/></div><p>Received files will show up here</p><span className="downloads-hint">Files shared to this app will appear here when supported by your device</span></div>}
    <section className="downloads-for-you"><div className="downloads-section-head"><h2>For You</h2></div><div className="downloads-recommendations">{recommendations.filter(item=>item?.poster_path).slice(0,8).map((item,index)=><button type="button" className="downloads-recommend-card" key={(item.media_type||"movie")+"-"+item.id} onClick={()=>openDetails(item)}><div className="downloads-rec-poster"><img src={"https://image.tmdb.org/t/p/w342"+item.poster_path} alt={item.title||item.name||"Movie poster"} loading="lazy"/><b className={"ranking-number rank-"+(index+1)}>{index+1}</b></div><span>{item.title||item.name||"Untitled"}</span></button>)}</div></section>
  </section>;
}

function MobileNav({page,go}){
 const items=[["Home",Home,"home"],["Movies",Film,"movie"],["Series",Tv,"tv"],["Live TV",Radio,"live"],["Downloads",Download,"downloads"]];
 return <nav className="mobile-nav" aria-label="Main navigation">{items.map(([label,Icon,key])=><button type="button" className={page===key?"active":""} key={key} onClick={()=>go(key)} aria-current={page===key?"page":undefined}><Icon/><span>{label}</span></button>)}</nav>
}
export default App;
