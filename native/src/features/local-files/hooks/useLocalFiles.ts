import {useCallback,useState} from "react";
import {Alert} from "react-native";
import * as MediaLibrary from "expo-media-library/legacy";
import * as VideoThumbnails from "expo-video-thumbnails";

export function useLocalFiles(){
 const [files,setFiles]=useState<any[]>([]);
 const [busy,setBusy]=useState(false);
 const [mediaPermission,setMediaPermission]=useState(false);
 const loadLocalMedia=useCallback(async()=>{
  try{
   setBusy(true);
   let permission=await MediaLibrary.getPermissionsAsync(false,["video","audio"] as any);
   if(!permission.granted)permission=await MediaLibrary.requestPermissionsAsync(false,["video","audio"] as any);
   setMediaPermission(!!permission.granted);
   if(!permission.granted){setFiles([]);return;}
   const result=await MediaLibrary.getAssetsAsync({mediaType:[MediaLibrary.MediaType.video,MediaLibrary.MediaType.audio],first:500,sortBy:[MediaLibrary.SortBy.modificationTime]});
   const enriched=await Promise.all((result.assets||[]).map(async(asset:any)=>{
    if(asset.mediaType!==MediaLibrary.MediaType.video)return asset;
    try{
     const thumb=await VideoThumbnails.getThumbnailAsync(asset.uri,{time:1000,quality:0.75});
     return {...asset,thumbnailUri:thumb.uri};
    }catch{return asset;}
   }));
   setFiles(enriched);
  }catch(e:any){Alert.alert("Local files",e.message||"Unable to read device media.");}
  finally{setBusy(false);}
 },[]);
 return {files,busy,mediaPermission,loadLocalMedia};
}
