import type {Item} from "../../../services/api/apiClient";
export const shortDramaArray=(payload:any):any[]=>{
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
export const sdFirst=(raw:any,keys:string[],fallback:any="")=>{for(const key of keys){const value=raw?.[key];if(value!==undefined&&value!==null&&value!=="")return value;}return fallback;};
export const shortDramaItem=(raw:any)=>({
 ...raw,
 id:String(sdFirst(raw,["id","showId","show_id","dramaId","drama_id","bookId","book_id","seriesId","series_id","contentId","videoId","video_id"],"")),
 title:String(sdFirst(raw,["title","name","showName","show_name","bookName","book_name","seriesName","series_name","dramaName","drama_name","video_name"],"Untitled")),
 poster:String(sdFirst(raw,["poster","cover","coverUrl","cover_url","cover_image","coverImage","vertical_cover","verticalCover","image","imageUrl","image_url","thumb","thumb_url","thumbnail"],"")),
 synopsis:String(sdFirst(raw,["description","synopsis","intro","desc","story","summary"],"")),
 rating:sdFirst(raw,["rating","score","vote_average"],"")
});
export const shortDramaEpisodeUrl=(raw:any)=>String(sdFirst(raw,["url","playUrl","play_url","videoUrl","video_url","video","m3u8","streamUrl","stream_url","play_url_hls","playableUrl","playbackUrl","playback_url","src"],""));
export const shortDramaEpisodeNumber=(raw:any,index:number)=>Number(sdFirst(raw,["episode","ep","episodeNo","episode_no","episode_order","episodeOrder","order","number","index"],index+1))||index+1;
