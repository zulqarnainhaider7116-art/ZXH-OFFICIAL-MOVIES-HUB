import {useMemo,useState} from "react";
import {Image,Pressable,Text,View} from "react-native";
import {C} from "../../../shared/theme/colors";
import {styles} from "../../../shared/theme/styles";
type Props={files:any[];mediaPermission:boolean;onRefresh:()=>void;onOpen:(uri:string,title:string)=>void};
export function LocalFilesScreen({files,mediaPermission,onRefresh,onOpen}:Props){
 const [category,setCategory]=useState<"video"|"audio">("video");
 const videos=useMemo(()=>files.filter(x=>x.mediaType==="video"),[files]);
 const audio=useMemo(()=>files.filter(x=>x.mediaType==="audio"),[files]);
 const visible=category==="video"?videos:audio;
 return <View style={{flex:1}}>
  <View style={{flexDirection:"row",gap:9,paddingHorizontal:14,paddingVertical:12}}>
   {([{id:"video",label:"Videos",count:videos.length},{id:"audio",label:"Audio",count:audio.length}] as const).map(tab=><Pressable key={tab.id} onPress={()=>setCategory(tab.id)} style={{flex:1,paddingVertical:11,paddingHorizontal:12,borderRadius:10,backgroundColor:category===tab.id?C.teal:C.panel2,borderWidth:1,borderColor:category===tab.id?C.teal:C.line,flexDirection:"row",alignItems:"center",justifyContent:"center",gap:7}}><Text style={{color:category===tab.id?C.bg:C.text,fontSize:12,fontWeight:"900"}}>{tab.label}</Text><Text style={{color:category===tab.id?C.bg:C.muted,fontSize:11,fontWeight:"800"}}>{tab.count}</Text></Pressable>)}
  </View>
  {visible.length?visible.map((item:any)=>{
   const thumbnail=item.thumbnailUri||(category==="audio"&&item.albumId?"content://media/external/audio/albumart/"+item.albumId:"");
   return <Pressable key={item.id||item.uri} onPress={()=>onOpen(item.uri,item.filename||item.name||"Local media")} style={styles.downloadRow}>
    {thumbnail?<Image source={{uri:thumbnail}} style={styles.downloadPoster}/>:<View style={[styles.downloadPoster,{backgroundColor:C.panel2,alignItems:"center",justifyContent:"center"}]}><Text style={{color:C.teal,fontSize:24}}>{category==="audio"?"♫":"▶"}</Text></View>}
    <View style={{flex:1}}><Text numberOfLines={1} style={styles.channelName}>{item.filename||item.name||"Local media"}</Text><Text style={styles.muted}>{category==="audio"?"AUDIO":"VIDEO"} · {item.duration?Math.floor(item.duration/60)+" min":""}</Text></View>
    <Text style={styles.teal}>PLAY ›</Text>
   </Pressable>;
  }):<View style={styles.empty}><Text style={styles.emptyIcon}>{category==="audio"?"♫":"▣"}</Text><Text style={styles.emptyText}>{mediaPermission?("No "+(category==="audio"?"audio":"video")+" files found on this device."):"Allow media access to show device videos and audio."}</Text><Pressable onPress={onRefresh} style={styles.secondaryButton}><Text style={styles.actionText}>↻  Refresh device media</Text></Pressable></View>}
 </View>;
}
