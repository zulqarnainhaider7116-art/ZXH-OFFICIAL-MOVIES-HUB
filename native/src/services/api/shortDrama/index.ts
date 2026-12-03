import {API} from "../apiClient";
import {shortDramaArray,sdFirst,shortDramaItem,shortDramaEpisodeUrl,shortDramaEpisodeNumber} from "../../../features/short-drama/utils/normalizers";

export {shortDramaArray,sdFirst,shortDramaItem,shortDramaEpisodeUrl,shortDramaEpisodeNumber};

export async function requestShortDrama(params:any){
 const query=new URLSearchParams(Object.entries(params).map(([key,value])=>[key,String(value)]));
 const response=await fetch(API+"/api/shortdrama?"+query.toString(),{cache:"no-store"} as any);
 const payload=await response.json().catch(()=>({}));
 if(!response.ok||payload.success===false)throw new Error(payload.error?.message||payload.error||"Short Drama request failed.");
 return payload;
}
export const normalizeShortDramaList=(payload:any)=>shortDramaArray(payload).map(shortDramaItem).filter(item=>item.id&&item.title);
export const normalizeShortDramaCategories=(payload:any)=>shortDramaArray(payload).map((item:any,index:number)=>({id:String(sdFirst(item,["id","categoryId","category_id","genre_id","type_id","key","code"],index+1)),name:String(sdFirst(item,["name","title","categoryName","category_name","genre_name","type_name","keyword"],""))})).filter(item=>item.name);
export async function fetchShortDramaLanding(){
 const operations=[{op:"hot",lang:"en"},{op:"new",lang:"en",page:1,pageSize:24},{op:"trending",lang:"en"},{op:"recommended",lang:"en"},{op:"categories",lang:"en"},{op:"popular",lang:"in"}];
 const results=await Promise.allSettled(operations.map(requestShortDrama));
 const value=(index:number)=>results[index].status==="fulfilled"?results[index].value:null;
 const hotItems=normalizeShortDramaList(value(0));
 const latestItems=normalizeShortDramaList(value(1));
 const trendingItems=normalizeShortDramaList(value(2));
 const recommendedItems=normalizeShortDramaList(value(3));
 const indiaItems=normalizeShortDramaList(value(5)).map(item=>({...item,locale:"in"}));
 return {hotItems,latestItems,trendingItems,recommendedItems,indiaItems,categories:value(4)?normalizeShortDramaCategories(value(4)):[],first:hotItems.length?hotItems:latestItems,error:!hotItems.length&&!latestItems.length&&!trendingItems.length&&!recommendedItems.length&&!indiaItems.length?(results.find(result=>result.status==="rejected") as any)?.reason?.message||"No Short Drama titles were returned.":""};
}
export async function fetchShortDramaCollection({mode,query="",lang="en",category="all",page=1}:any){
 let payload:any;
 if(String(query).trim())payload=await requestShortDrama({op:"search",q:String(query).trim(),lang,page,pageSize:60});
 else if(category!=="all")payload=await requestShortDrama({op:"category",category,lang,page,pageSize:60});
 else payload=await requestShortDrama({op:mode,lang,page,pageSize:60});
 return normalizeShortDramaList(payload);
}
export async function fetchShortDramaDetails(id:string,lang="en"){
 const [detail,episodePayload]=await Promise.all([requestShortDrama({op:"detail",id,lang}),requestShortDrama({op:"episodes",id,lang})]);
 const detailRaw=detail.data||detail.result||detail;
 const drama=shortDramaItem({...detailRaw,id});
 const episodes=shortDramaArray(episodePayload).map((raw:any,index:number)=>({...raw,number:shortDramaEpisodeNumber(raw,index),url:shortDramaEpisodeUrl(raw)}));
 if(!episodes.length)throw new Error("Episodes list unavailable.");
 return {drama,episodes};
}
export async function resolveShortDramaPlayback(episode:any,drama:any,lang="en"){
 let url="";
 try{
  const payload=await requestShortDrama({op:"play",id:drama.id,episode:String(episode.number),lang});
  const deep=(value:any,depth=0):string=>{
   if(depth>6||!value)return"";
   if(typeof value==="string")return (value.startsWith("https://")||value.startsWith("http://"))?value:"";
   if(typeof value!=="object")return"";
   const direct=shortDramaEpisodeUrl(value);
   if((direct.startsWith("https://")||direct.startsWith("http://")))return direct;
   for(const child of Object.values(value)){const found=deep(child,depth+1);if(found)return found;}
   return"";
  };
  url=deep(payload)||episode.url;
 }catch{url=episode.url||"";}
 if(!(url.startsWith("https://")||url.startsWith("http://")))throw new Error("Playback URL is not available for this episode.");
 return url;
}
