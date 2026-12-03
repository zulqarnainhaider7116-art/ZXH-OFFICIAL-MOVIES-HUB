import React,{useEffect,useState} from "react";
import {ActivityIndicator,Alert,BackHandler,PermissionsAndroid,Platform,Text,View} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {NavigationContainer,createNavigationContainerRef} from "@react-navigation/native";
import {createNativeStackNavigator} from "@react-navigation/native-stack";
import {C} from "../../shared/theme/colors";
import {Tabs} from "./TabNavigator";
import {DetailsScreen} from "../../features/collection/screens/CollectionScreen";
import {PlayerScreen,ShortTVPlayerScreen} from "../../players/MoviePlayer";
import {YouTubePlayerScreen} from "../../players/YouTubePlayer";
import {NativeStreamScreen} from "../../players/LivePlayer";
const Stack=createNativeStackNavigator();
const navigationRef=createNavigationContainerRef();
function Root(){
 const [firstLaunchReady,setFirstLaunchReady]=useState(false);
 useEffect(()=>{let active=true;(async()=>{
  try{
   const key="xurvyna-first-launch-permissions-v1";
   const alreadyAsked=await AsyncStorage.getItem(key);
   if(!alreadyAsked&&Platform.OS==="android"){
    const version=Number(Platform.Version);
    const requested:string[]=[];
    if(version>=33)requested.push("android.permission.POST_NOTIFICATIONS");
    if(version>=34)requested.push("android.permission.READ_MEDIA_IMAGES","android.permission.READ_MEDIA_VIDEO","android.permission.READ_MEDIA_AUDIO","android.permission.READ_MEDIA_VISUAL_USER_SELECTED");
    else if(version>=33)requested.push("android.permission.READ_MEDIA_IMAGES","android.permission.READ_MEDIA_VIDEO","android.permission.READ_MEDIA_AUDIO");
    else requested.push("android.permission.READ_EXTERNAL_STORAGE");
    const missing:string[]=[];
    for(const permission of requested){try{if(!(await PermissionsAndroid.check(permission as any)))missing.push(permission);}catch{missing.push(permission);}}
    if(missing.length)await PermissionsAndroid.requestMultiple(missing as any);
    await AsyncStorage.setItem(key,"true");
   }else if(!alreadyAsked)await AsyncStorage.setItem(key,"true");
  }catch(e){try{await AsyncStorage.setItem("xurvyna-first-launch-permissions-v1","true");}catch{}}
  finally{if(active)setFirstLaunchReady(true);}
 })();return()=>{active=false};},[]);
 useEffect(()=>{const sub=BackHandler.addEventListener("hardwareBackPress",()=>{if(navigationRef.canGoBack())return false;Alert.alert("Close ZXH OFFICIAL?","Do you want to exit the app?",[{text:"Cancel",style:"cancel"},{text:"Close",style:"destructive",onPress:()=>BackHandler.exitApp()}]);return true;});return()=>sub.remove();},[]);
 if(!firstLaunchReady)return <View style={{flex:1,backgroundColor:"#05040a",alignItems:"center",justifyContent:"center"}}><ActivityIndicator size="large" color="#d52bff"/><Text style={{color:"#eadcf3",fontSize:12,fontWeight:"800",marginTop:14}}>PREPARING XURVYNA…</Text></View>;
 return <NavigationContainer ref={navigationRef}><Stack.Navigator id="ZXHRootStack" screenOptions={{headerShown:false,contentStyle:{backgroundColor:C.bg},animation:"slide_from_right"}}><Stack.Screen name="Tabs" component={Tabs}/><Stack.Screen name="Details" component={DetailsScreen}/><Stack.Screen name="Player" component={PlayerScreen}/><Stack.Screen name="ShortTVPlayer" component={ShortTVPlayerScreen}/><Stack.Screen name="YouTubePlayer" component={YouTubePlayerScreen}/><Stack.Screen name="NativeStream" component={NativeStreamScreen}/></Stack.Navigator></NavigationContainer>
}
export {Root as RootNavigator};
