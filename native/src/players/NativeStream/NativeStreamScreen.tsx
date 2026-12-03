import React from "react";
import {VideoView,useVideoPlayer} from "expo-video";

export default function NativeStreamScreen({route,Screen,Header}:any){const {url,title}=route.params;const player=useVideoPlayer(url,(p)=>{p.play()});return <Screen><Header title={title}/><VideoView player={player} style={{width:"100%",height:260}} nativeControls/></Screen>}
