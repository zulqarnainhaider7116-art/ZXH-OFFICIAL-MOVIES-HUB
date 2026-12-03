import React from "react";
import {VideoView,useVideoPlayer} from "expo-video";
import {Header,Screen} from "../../shared/components/Primitives";
function NativeStreamScreen({route}:any){const {url,title}=route.params;const player=useVideoPlayer(url,(p)=>{p.play()});return <Screen><Header title={title}/><VideoView player={player} style={{width:"100%",height:260}} nativeControls/></Screen>}


export {NativeStreamScreen};
