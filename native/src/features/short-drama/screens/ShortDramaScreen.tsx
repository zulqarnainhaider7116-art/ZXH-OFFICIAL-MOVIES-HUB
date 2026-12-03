import React,{useEffect,useState} from "react";
import {ActivityIndicator,Alert,FlatList,Image,Modal,Platform,Pressable,ScrollView,StatusBar,StyleSheet,Text,TextInput,View} from "react-native";
import {VideoView,useVideoPlayer} from "expo-video";

const shortDramaArray=(payload:any):any[]=>{
 const seen=new Set<any>();
 const walk=(value:any,depth=0):any[]|null=>{
  if(!value||depth>6||typeof value!=="object"||seen.has(value))return null;
  seen.add(value);
  if(Array.isArray(value))return value;
  for(const key of ["data","result","list","items","content","shows","dramas","episodes","categories","records"]){if(value[key]!==undefined){const found=walk(value[key],depth+1);if(found?.length)return found;}}
  for(const child of Object.values(value)){const found=walk(child,depth+1);if(found?.length)return found;}
  return null;
 };
 return walk(payload)||[];
};
const sdFirst=(raw:any,keys:string[],fallback:any="")=>{for(const key of keys){const value=raw?.[key];if(value!==undefined&&value!==null&&value!=="")return value;}return fallback;};
const shortDramaItem=(raw:any)=>({
 ...raw,
 id:String(sdFirst(raw,["id","showId","show_id","dramaId","drama_id","bookId","book_id","seriesId","series_id","contentId","videoId","video_id"],"")),
 title:String(sdFirst(raw,["title","name","showName","show_name","bookName","book_name","seriesName","series_name","dramaName","drama_name","video_name"],"Untitled")),
 poster:String(sdFirst(raw,["poster","cover","coverUrl","cover_url","cover_image","coverImage","vertical_cover","verticalCover","image","imageUrl","image_url","thumb","thumb_url","thumbnail"],"")),
 synopsis:String(sdFirst(raw,["description","synopsis","intro","desc","story","summary"],"")),
 rating:sdFirst(raw,["rating","score","vote_average"],"")
});
const shortDramaEpisodeUrl=(raw:any)=>String(sdFirst(raw,["url","playUrl","play_url","videoUrl","video_url","video","m3u8","streamUrl","stream_url","play_url_hls","playableUrl","playbackUrl","playback_url","src"],""));
const shortDramaEpisodeNumber=(raw:any,index:number)=>Number(sdFirst(raw,["episode","ep","episodeNo","episode_no","episode_order","episodeOrder","order","number","index"],index+1))||index+1;

const shortDramaArray=(payload:any):any[]=>{
 const seen=new Set<any>();
 const walk=(value:any,depth=0):any[]|null=>{
  if(!value||depth>6||typeof value!=="object"||seen.has(value))return null;
  seen.add(value);
  if(Array.isArray(value))return value;
  for(const key of ["data","result","list","items","content","shows","dramas","episodes","categories","records"]){if(value[key]!==undefined){const found=walk(value[key],depth+1);if(found?.length)return found;}}
  for(const child of Object.values(value)){const found=walk(child,depth+1);if(found?.length)return found;}
  return null;
 };
 return walk(payload)||[];
};
const sdFirst=(raw:any,keys:string[],fallback:any="")=>{for(const key of keys){const value=raw?.[key];if(value!==undefined&&value!==null&&value!=="")return value;}return fallback;};
const shortDramaItem=(raw:any)=>({
 ...raw,
 id:String(sdFirst(raw,["id","showId","show_id","dramaId","drama_id","bookId","book_id","seriesId","series_id","contentId","videoId","video_id"],"")),
 title:String(sdFirst(raw,["title","name","showName","show_name","bookName","book_name","seriesName","series_name","dramaName","drama_name","video_name"],"Untitled")),
 poster:String(sdFirst(raw,["poster","cover","coverUrl","cover_url","cover_image","coverImage","vertical_cover","verticalCover","image","imageUrl","image_url","thumb","thumb_url","thumbnail"],"")),
 synopsis:String(sdFirst(raw,["description","synopsis","intro","desc","story","summary"],"")),
 rating:sdFirst(raw,["rating","score","vote_average"],"")
});
const shortDramaEpisodeUrl=(raw:any)=>String(sdFirst(raw,["url","playUrl","play_url","videoUrl","video_url","video","m3u8","streamUrl","stream_url","play_url_hls","playableUrl","playbackUrl","playback_url","src"],""));
const shortDramaEpisodeNumber=(raw:any,index:number)=>Number(sdFirst(raw,["episode","ep","episodeNo","episode_no","episode_order","episodeOrder","order","number","index"],index+1))||index+1;

function ShortDramaNativePlayer({entry,onClose,onNext,onEpisodes,onSelectEpisode}:any){
 const [muted,setMuted]=useState(true);

 const player=useVideoPlayer(entry?.url||"", (p:any)=>{p.muted=true;p.play();});
 useEffect(()=>{player.muted=muted;},[muted,player]);
 useEffect(()=>{const sub=player.addListener("playToEnd",()=>onNext?.());return()=>sub.remove();},[player,onNext]);
 return <Modal visible={!!entry} animationType="fade" presentationStyle="fullScreen" statusBarTranslucent onRequestClose={onClose}>
  <View style={{flex:1,backgroundColor:"#000",paddingTop:Platform.OS==="android"?StatusBar.currentHeight||0:0}}>
   <View style={{flex:1,backgroundColor:"#000",justifyContent:"center"}}>
    {entry?.url?<VideoView player={player} style={{width:"100%",height:"100%"}} contentFit="contain" nativeControls/>:<View style={{alignItems:"center"}}><ActivityIndicator color={C.teal}/><Text style={{color:"#fff",marginTop:12}}>Preparing episode…</Text></View>}
    <View pointerEvents="box-none" style={{position:"absolute",top:0,left:0,right:0,paddingHorizontal:14,paddingTop:8,flexDirection:"row",alignItems:"center",justifyContent:"space-between"}}>
     <Pressable onPress={onClose} style={{width:40,height:40,borderRadius:20,backgroundColor:"rgba(0,0,0,.55)",alignItems:"center",justifyContent:"center"}}><Text style={{color:"#fff",fontSize:26}}>‹</Text></Pressable>
     <Text style={{color:"#fff",fontSize:12,fontWeight:"900",backgroundColor:"rgba(0,0,0,.55)",paddingHorizontal:12,paddingVertical:8,borderRadius:18}}>EP {entry?.episode?.number||1}</Text>
     <Pressable onPress={()=>setMuted(v=>!v)} style={{width:40,height:40,borderRadius:20,backgroundColor:"rgba(0,0,0,.55)",alignItems:"center",justifyContent:"center"}}><Text style={{color:"#fff",fontSize:11,fontWeight:"900"}}>{muted?"MUTE":"SOUND"}</Text></Pressable>
    </View>
    <View pointerEvents="box-none" style={{position:"absolute",left:0,right:0,bottom:0,paddingHorizontal:17,paddingTop:55,paddingBottom:24,backgroundColor:"rgba(0,0,0,.48)"}}>
     <View style={{flexDirection:"row",alignItems:"center",gap:10,marginBottom:10}}>
      {entry?.logo?<Image source={{uri:entry.logo}} style={{width:34,height:34,borderRadius:8,resizeMode:"contain",backgroundColor:"#211a27"}}/>:<View style={{width:34,height:34,borderRadius:9,backgroundColor:"#33213e",alignItems:"center",justifyContent:"center"}}><Text style={{color:"#e6b8ff",fontWeight:"900"}}>Z</Text></View>}
      <View style={{flex:1}}><Text style={{color:"#fff",fontSize:10,fontWeight:"900",letterSpacing:1}}>ZXH OFFICIAL</Text><Text numberOfLines={1} style={{color:"#fff",fontSize:16,fontWeight:"900",marginTop:3}}>{entry?.title||"Short Drama"}</Text></View>
     </View>
     {entry?.description?<Text numberOfLines={3} style={{color:"#eee",fontSize:11,lineHeight:17,marginBottom:12}}>{entry.description}</Text>:null}
     <View style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between"}}>
      <Text style={{color:"#fff",fontSize:11,fontWeight:"800"}}>EP {entry?.episode?.number||1} / {entry?.episodeCount||0}</Text>
      <Pressable onPress={onEpisodes} style={{paddingHorizontal:16,paddingVertical:10,borderRadius:20,backgroundColor:"#fff",flexDirection:"row",alignItems:"center",gap:7}}><Text style={{color:"#111",fontSize:11,fontWeight:"900"}}>Episodes</Text><Text style={{color:"#111",fontSize:14}}>⌄</Text></Pressable>
     </View>
    </View>
   </View>
   <Modal visible={!!entry?.episodesOpen} transparent animationType="slide" onRequestClose={onEpisodes}>
    <View style={{flex:1,backgroundColor:"rgba(0,0,0,.72)",justifyContent:"flex-end"}}>
     <View style={{backgroundColor:"#151219",borderTopLeftRadius:22,borderTopRightRadius:22,maxHeight:"72%",paddingBottom:Platform.OS==="android"?18:28}}>
      <View style={{height:58,paddingHorizontal:18,flexDirection:"row",alignItems:"center",justifyContent:"space-between",borderBottomWidth:1,borderBottomColor:"#302938"}}>
       <Text style={{color:"#fff",fontSize:16,fontWeight:"900"}}>Episodes</Text>
       <Pressable onPress={onEpisodes}><Text style={{color:"#fff",fontSize:24}}>×</Text></Pressable>
      </View>
      <View style={{padding:14,flexDirection:"row",alignItems:"center",gap:12}}>
       {entry?.poster?<Image source={{uri:entry.poster}} style={{width:54,height:72,borderRadius:8,backgroundColor:C.panel}}/>:null}
       <View style={{flex:1}}><Text numberOfLines={2} style={{color:"#fff",fontSize:13,fontWeight:"900"}}>{entry?.title}</Text><Text style={{color:"#aaa",fontSize:10,marginTop:5}}>{entry?.episodeCount||0} Episodes · Select to play</Text></View>
      </View>
      <ScrollView contentContainerStyle={{paddingHorizontal:14,paddingBottom:18}}>
       <View style={{flexDirection:"row",flexWrap:"wrap",gap:9}}>
        {(entry?.episodes||[]).map((ep:any,i:number)=><Pressable key={String(ep.id||ep.number||i)} onPress={()=>onSelectEpisode(i)} style={{width:"17.2%",aspectRatio:1,alignItems:"center",justifyContent:"center",borderRadius:10,backgroundColor:Number(entry?.episode?.number)===Number(ep.number)?"#e8c7ff":"#29232f",borderWidth:1,borderColor:Number(entry?.episode?.number)===Number(ep.number)?"#e8c7ff":"#403747"}}><Text style={{color:Number(entry?.episode?.number)===Number(ep.number)?"#1b1022":"#fff",fontSize:13,fontWeight:"900"}}>{ep.number||i+1}</Text></Pressable>)}
       </View>
      </ScrollView>
     </View>
    </View>
   </Modal>
  </View>
 </Modal>;
}

function ShortDramaScreen({navigation,API,C,Screen,Header,Busy,styles}:any){
 const [items,setItems]=useState<any[]>([]),[shelves,setShelves]=useState<any[]>([]),[categories,setCategories]=useState<any[]>([]);
 const [mode,setMode]=useState("popular"),[locale,setLocale]=useState("en"),[search,setSearch]=useState("");
 const [loading,setLoading]=useState(true),[error,setError]=useState(""),[view,setView]=useState("home"),[heroIndex,setHeroIndex]=useState(0),[page,setPage]=useState(1),[moreBusy,setMoreBusy]=useState(false),[hasMore,setHasMore]=useState(true);
 const [keyword,setKeyword]=useState("all"),[keywordOpen,setKeywordOpen]=useState(false),[filterOpen,setFilterOpen]=useState(false),[searchOpen,setSearchOpen]=useState(false);
 const [episodes,setEpisodes]=useState<any[]>([]),[playerEntry,setPlayerEntry]=useState<any>(null),[activeEpisodeIndex,setActiveEpisodeIndex]=useState(0),[playerBusy,setPlayerBusy]=useState(false),[episodesOpen,setEpisodesOpen]=useState(false);
 const request=async(params:any)=>{const response=await fetch(API+"/api/shortdrama?"+new URLSearchParams(Object.entries(params).map(([k,v])=>[k,String(v)])),{cache:"no-store"} as any);const payload=await response.json().catch(()=>({}));if(!response.ok||payload.success===false)throw new Error(payload.error?.message||payload.error||"Short Drama request failed.");return payload;};
 const normalizeList=(payload:any)=>shortDramaArray(payload).map(shortDramaItem).filter(x=>x.id&&x.title);
 const parseCategories=(payload:any)=>shortDramaArray(payload).map((x:any,i:number)=>({id:String(sdFirst(x,["id","categoryId","category_id","genre_id","type_id","key","code"],i+1)),name:String(sdFirst(x,["name","title","categoryName","category_name","genre_name","type_name","keyword"],""))})).filter(x=>x.name);
 const loadLanding=async()=>{setLoading(true);setError("");const jobs=await Promise.allSettled([request({op:"hot",lang:"en"}),request({op:"new",lang:"en",page:1,pageSize:24}),request({op:"trending",lang:"en"}),request({op:"recommended",lang:"en"}),request({op:"categories",lang:"en"}),request({op:"popular",lang:"in"})]);const value=(index:number)=>jobs[index].status==="fulfilled"?jobs[index].value:null;const hotItems=normalizeList(value(0)),latestItems=normalizeList(value(1)),trendingItems=normalizeList(value(2)),recommendedItems=normalizeList(value(3)),indiaItems=normalizeList(value(5)).map(x=>({...x,locale:"in"}));setItems(hotItems.length?hotItems:latestItems);setHeroIndex(0);setCategories(value(4)?parseCategories(value(4)):[]);setShelves([{title:"Trending Now 🔥",mode:"trending",items:trendingItems},{title:"Popular Dramas",mode:"hot",items:hotItems},{title:"Latest Episodes",mode:"new",items:latestItems},{title:"Recommended For You",mode:"recommended",items:recommendedItems},{title:"India Short Dramas 🇮🇳",mode:"popular",items:indiaItems,locale:"in"}].filter(x=>x.items.length));if(!hotItems.length&&!latestItems.length&&!trendingItems.length&&!recommendedItems.length&&!indiaItems.length)setError(jobs.find(x=>x.status==="rejected")?.reason?.message||"No Short Drama titles were returned.");setLoading(false)};
 const loadCollection=async(nextMode=mode,q=search,lang=locale,cat=keyword,pageNo=1,append=false)=>{if(append)setMoreBusy(true);else{setLoading(true);setPage(1);setHasMore(true);}setError("");try{let payload:any;if(q.trim())payload=await request({op:"search",q:q.trim(),lang,page:pageNo,pageSize:60});else if(cat!=="all")payload=await request({op:"category",category:cat,lang,page:pageNo,pageSize:60});else payload=await request({op:nextMode,lang,page:pageNo,pageSize:60});const list=normalizeList(payload);setItems(current=>append?[...current,...list.filter(x=>!current.some(y=>String(y.id)===String(x.id)))]:list);setPage(pageNo);setHasMore(list.length>=60);if(!list.length&&!append)setError("No Short Drama titles were returned.");}catch(e:any){if(!append)setItems([]);setError(e.message||"Short Drama could not load.");}finally{setLoading(false);setMoreBusy(false)}};const loadMore=()=>{if(!moreBusy&&hasMore)loadCollection(mode,search,locale,keyword,page+1,true)};
 const openCollection=(nextMode:string,lang="en",cat="all")=>{setMode(nextMode);setLocale(lang);setKeyword(cat);setSearch("");setSearchOpen(false);setView("collection");loadCollection(nextMode,"",lang,cat);};
 useEffect(()=>{loadLanding();},[]);
 useEffect(()=>{if(view!=="home"||items.length<2)return;const count=Math.min(5,items.length);const timer=setInterval(()=>setHeroIndex(current=>(current+1)%count),5000);return()=>clearInterval(timer);},[view,items.length]);
 const openDrama=async(item:any)=>{setPlayerBusy(true);try{const lang=item.locale||locale;const [detail,episodeData]=await Promise.all([request({op:"detail",id:item.id,lang}),request({op:"episodes",id:item.id,lang})]);const detailRaw=detail.data||detail.result||detail;const normalized=shortDramaItem({...item,...detailRaw});const list=shortDramaArray(episodeData).map((raw:any,index:number)=>({...raw,number:shortDramaEpisodeNumber(raw,index),url:shortDramaEpisodeUrl(raw)}));if(!list.length)throw new Error("Episodes list unavailable.");setEpisodes(list);setActiveEpisodeIndex(0);setSelectedDrama({...normalized,locale:lang});await startEpisode(0,list,normalized,lang);}catch(e:any){Alert.alert("Short Drama",e.message||"Unable to load drama episodes.");}finally{setPlayerBusy(false)}};
 const [selectedDrama,setSelectedDrama]=useState<any>(null);
 const resolveUrl=async(ep:any,drama:any,lang:string)=>{let url="";try{const payload=await request({op:"play",id:drama.id,episode:String(ep.number),lang});const deep=(value:any,depth=0):string=>{if(depth>6||!value)return"";if(typeof value==="string")return /^https?:\/\//i.test(value)?value:"";if(typeof value!=="object")return"";const direct=shortDramaEpisodeUrl(value);if(/^https?:\/\//i.test(direct))return direct;for(const child of Object.values(value)){const found=deep(child,depth+1);if(found)return found;}return"";};url=deep(payload)||ep.url;}catch(e){url=ep.url||"";}if(!/^https?:\/\//i.test(url))throw new Error("Playback URL is not available for this episode.");return url;};
 const startEpisode=async(index:number,list=episodes,drama=selectedDrama,lang=locale)=>{const ep=list[index];if(!ep||!drama)return;const url=await resolveUrl(ep,drama,lang);setActiveEpisodeIndex(index);setEpisodesOpen(false);setPlayerEntry({url,title:drama.title,poster:drama.poster,logo:sdFirst(drama,["logo","logoUrl","logo_url","brandLogo","brand_logo"],""),description:drama.synopsis,episode:ep,episodeCount:list.length,episodes:list,episodesOpen:false});};
 const playEpisode=async(index:number)=>{if(playerBusy)return;setPlayerBusy(true);try{await startEpisode(index);}catch(e:any){Alert.alert("Playback unavailable",e.message||"This episode cannot be played right now.");}finally{setPlayerBusy(false)}};
 const nextEpisode=()=>{if(activeEpisodeIndex+1<episodes.length)playEpisode(activeEpisodeIndex+1);};
 const card=(item:any,index:number)=> <Pressable key={item.id} onPress={()=>openDrama(item)} style={{width:"31.5%",marginBottom:18}}><Image source={item.poster?{uri:item.poster}:undefined} style={{width:"100%",aspectRatio:2/3,borderRadius:8,backgroundColor:C.panel}}/><Text numberOfLines={2} style={{color:C.text,fontSize:11,fontWeight:"800",marginTop:6}}>{item.title}</Text></Pressable>;
 const hero=items[heroIndex]||items[0];
 return <Screen>
  <Header title="Short Drama" right={<Pressable onPress={()=>view==="home"?navigation.goBack():setView("home")}><Text style={styles.headerAction}>{view==="home"?"‹":"⌂"}</Text></Pressable>}/>
  {view==="home"?<ScrollView showsVerticalScrollIndicator={false}>
   {hero&&<View style={{height:250,marginHorizontal:14,marginTop:8,borderRadius:14,overflow:"hidden",backgroundColor:C.panel}}>
    <Pressable onPress={()=>openDrama(hero)} style={{flex:1}}><Image source={{uri:hero.poster}} style={StyleSheet.absoluteFill as any} resizeMode="cover"/><View style={[StyleSheet.absoluteFill as any,{backgroundColor:"rgba(0,0,0,.45)"}]}/><View style={{position:"absolute",left:16,right:16,bottom:16}}><Text style={{color:"#e9c6ff",fontSize:9,fontWeight:"900",letterSpacing:2}}>FEATURED SHORT DRAMA</Text><Text numberOfLines={2} style={{color:"#fff",fontSize:22,fontWeight:"900",marginVertical:7}}>{hero.title}</Text><Text style={{color:"#fff",fontSize:11,fontWeight:"900"}}>▶  PLAY</Text></View></Pressable>
   </View>}
   {items.length>1&&<View style={{height:24,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:7}}>{items.slice(0,5).map((item:any,index:number)=><Pressable key={"sdot-"+item.id} onPress={()=>setHeroIndex(index)} style={{width:index===heroIndex?19:7,height:7,borderRadius:8,backgroundColor:index===heroIndex?"#e8c7ff":"#62556b"}}/>)}</View>}
   <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8,paddingHorizontal:14,paddingVertical:14}}>
    {[["new","✦ Latest"],["hot","♨ Hottest"],["popular","Popular"],["recommended","For You"]].map(([value,label])=><Pressable key={value} onPress={()=>openCollection(value)} style={{paddingHorizontal:16,paddingVertical:11,borderRadius:22,backgroundColor:C.panel,borderWidth:1,borderColor:C.line}}><Text style={{color:C.text,fontSize:11,fontWeight:"900"}}>{label}</Text></Pressable>)}
   </ScrollView>
   {loading?<Busy/>:error?<View style={{padding:20,alignItems:"center"}}><Text style={styles.error}>{error}</Text><Pressable onPress={loadLanding} style={{marginTop:12,padding:11,backgroundColor:C.panel,borderRadius:10}}><Text style={styles.teal}>↻ RETRY</Text></Pressable></View>:<>
    {shelves.map(shelf=><View key={shelf.title} style={{marginBottom:20}}><View style={{paddingHorizontal:14,flexDirection:"row",alignItems:"center",justifyContent:"space-between",marginBottom:10}}><Text style={{color:C.text,fontSize:16,fontWeight:"900"}}>{shelf.title}</Text><Pressable onPress={()=>openCollection(shelf.mode,shelf.locale||"en")}><Text style={{color:C.teal,fontSize:10,fontWeight:"900"}}>VIEW ALL ›</Text></Pressable></View><ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:10,paddingHorizontal:14}}>{shelf.items.slice(0,12).map((item:any,index:number)=><Pressable key={item.id} onPress={()=>openDrama(item)} style={{width:112}}><View style={{position:"relative"}}><Image source={{uri:item.poster}} style={{width:112,height:158,borderRadius:9,backgroundColor:C.panel}}/><View style={{position:"absolute",left:6,top:6,backgroundColor:"rgba(0,0,0,.72)",paddingHorizontal:6,paddingVertical:3,borderRadius:5}}><Text style={{color:"#fff",fontSize:9,fontWeight:"900"}}>{index+1}</Text></View></View><Text numberOfLines={2} style={{color:C.text,fontSize:10,fontWeight:"800",marginTop:6}}>{item.title}</Text></Pressable>)}</ScrollView></View>)}
    {categories.length>0&&<View style={{paddingHorizontal:14,marginBottom:25}}><Text style={{color:C.text,fontSize:16,fontWeight:"900",marginBottom:10}}>Browse All Categories</Text><View style={{flexDirection:"row",flexWrap:"wrap",gap:8}}>{categories.map(cat=><Pressable key={cat.id} onPress={()=>openCollection("category","en",cat.id)} style={{paddingHorizontal:13,paddingVertical:10,borderRadius:18,backgroundColor:C.panel,borderWidth:1,borderColor:C.line}}><Text style={{color:C.text,fontSize:10,fontWeight:"800"}}>{cat.name}  ›</Text></Pressable>)}</View></View>}
   </>}
  </ScrollView>:<View style={{flex:1}}>
   <View style={{paddingHorizontal:13,paddingTop:9,paddingBottom:8,flexDirection:"row",alignItems:"center",gap:12,borderBottomWidth:1,borderBottomColor:C.line}}>
    <Pressable onPress={()=>setKeywordOpen(true)}><Text style={{color:C.text,fontSize:12,fontWeight:"800"}}>Keyword⌄</Text></Pressable>
    <Pressable onPress={()=>setFilterOpen(true)} style={{flexDirection:"row",alignItems:"center",gap:5}}><Text style={{color:C.text,fontSize:12,fontWeight:"800"}}>Filter</Text><Text style={{color:C.text}}>☷</Text></Pressable>
    <View style={{flex:1}}/>
    <Pressable onPress={()=>setSearchOpen(v=>!v)}><Text style={{color:C.text,fontSize:21}}>⌕</Text></Pressable>
   </View>
   {searchOpen&&<View style={{margin:12,height:42,borderRadius:10,backgroundColor:C.panel,flexDirection:"row",alignItems:"center",paddingHorizontal:10}}><TextInput value={search} onChangeText={setSearch} onSubmitEditing={()=>loadCollection(mode,search,locale,keyword)} placeholder="Keyword" placeholderTextColor={C.muted} style={{flex:1,color:C.text,fontSize:12}}/><Pressable onPress={()=>loadCollection(mode,search,locale,keyword)}><Text style={{color:C.teal,fontWeight:"900"}}>GO</Text></Pressable></View>}
   {loading?<Busy/>:error?<View style={{padding:20,alignItems:"center"}}><Text style={styles.error}>{error}</Text><Pressable onPress={()=>loadCollection(mode,search,locale,keyword)}><Text style={styles.teal}>RETRY</Text></Pressable></View>:<FlatList data={items} keyExtractor={(x:any)=>String(x.id)} numColumns={3} showsVerticalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:12,paddingTop:12,paddingBottom:30}} columnWrapperStyle={{justifyContent:"space-between"}} renderItem={({item,index}:any)=>card(item,index)} ListFooterComponent={hasMore&&items.length>0?<Pressable disabled={moreBusy} onPress={loadMore} style={{alignSelf:"center",marginVertical:16,paddingHorizontal:22,paddingVertical:12,borderRadius:22,backgroundColor:C.panel,borderWidth:1,borderColor:C.line}}><Text style={{color:C.teal,fontSize:11,fontWeight:"900"}}>{moreBusy?"LOADING…":"LOAD MORE DRAMAS"}</Text></Pressable>:null}/>}
  </View>}
  <Modal visible={keywordOpen||filterOpen} transparent animationType="fade" onRequestClose={()=>{setKeywordOpen(false);setFilterOpen(false)}}><Pressable onPress={()=>{setKeywordOpen(false);setFilterOpen(false)}} style={{flex:1,backgroundColor:"rgba(0,0,0,.65)",justifyContent:"flex-start",paddingTop:92}}><Pressable onPress={()=>{}} style={{marginHorizontal:16,padding:15,borderRadius:14,backgroundColor:"#201b27",maxHeight:"72%"}}><View style={{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginBottom:12}}><Text style={{color:"#fff",fontSize:14,fontWeight:"900"}}>{keywordOpen?"Keyword":"Filter"}</Text><Pressable onPress={()=>{setKeywordOpen(false);setFilterOpen(false)}}><Text style={{color:"#fff",fontSize:22}}>×</Text></Pressable></View><ScrollView><Pressable onPress={()=>{setKeyword("all");setMode("popular");setKeywordOpen(false);setFilterOpen(false);loadCollection("popular",search,locale,"all")}} style={{paddingVertical:12,borderBottomWidth:1,borderBottomColor:C.line}}><Text style={{color:"#fff",fontSize:12,fontWeight:"800"}}>All</Text></Pressable>{categories.map(cat=><Pressable key={cat.id} onPress={()=>{setKeyword(cat.id);setKeywordOpen(false);setFilterOpen(false);loadCollection("category",search,locale,cat.id)}} style={{paddingVertical:12,borderBottomWidth:1,borderBottomColor:C.line}}><Text style={{color:"#fff",fontSize:12,fontWeight:"800"}}>{cat.name}</Text></Pressable>)}</ScrollView></Pressable></Pressable></Modal>
  <Modal visible={playerBusy} transparent animationType="fade"><View style={styles.serverModalBackdrop}><Busy/></View></Modal>
  <ShortDramaNativePlayer key={playerEntry?.url||"short-drama-player"} entry={playerEntry?{...playerEntry,episodesOpen}:null} onClose={()=>{setPlayerEntry(null);setEpisodesOpen(false)}} onEpisodes={()=>setEpisodesOpen(v=>!v)} onSelectEpisode={(index:number)=>{setEpisodesOpen(false);playEpisode(index)}} onNext={nextEpisode}/>
 </Screen>;
}
export default ShortDramaScreen;
