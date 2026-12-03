import React,{useEffect,useState} from "react";
import {ActivityIndicator,Image,Modal,Platform,Pressable,ScrollView,StatusBar,Text,View} from "react-native";
import {VideoView,useVideoPlayer} from "expo-video";
import {C} from "../../shared/theme/colors";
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


export {ShortDramaNativePlayer};
