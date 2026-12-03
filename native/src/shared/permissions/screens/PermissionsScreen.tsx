import React,{useEffect,useState} from "react";
import {Alert,Linking,PermissionsAndroid,Platform,Pressable,ScrollView,Text,View} from "react-native";
import * as DocumentPicker from "expo-document-picker";
import * as MediaLibrary from "expo-media-library/legacy";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {C} from "../../theme/colors";
import {styles} from "../../theme/styles";
import {Header,Screen} from "../../components/Primitives";
function PermissionsScreen({navigation}:any){
 const [status,setStatus]=useState<Record<string,boolean>>({});
 const [busy,setBusy]=useState("");
 const android=Platform.OS==="android";
 const permissionList=[
  {key:"notifications",label:"Notifications",detail:"Download progress, completion and important app alerts.",permission:"android.permission.POST_NOTIFICATIONS",min:33},
  {key:"images",label:"Photos & images",detail:"Access images only when you choose to use a media feature.",permission:"android.permission.READ_MEDIA_IMAGES",legacy:"android.permission.READ_EXTERNAL_STORAGE",min:33},
  {key:"videos",label:"Video library",detail:"Access shared videos when you choose a media-library feature.",permission:"android.permission.READ_MEDIA_VIDEO",legacy:"android.permission.READ_EXTERNAL_STORAGE",min:33},
  {key:"audio",label:"Audio library",detail:"Access shared audio files when you choose an audio feature.",permission:"android.permission.READ_MEDIA_AUDIO",legacy:"android.permission.READ_EXTERNAL_STORAGE",min:33},
  {key:"storage",label:"Files & storage access",detail:"Verify Android's system file picker so you can select files without unsafe unrestricted storage access.",permission:""}
 ];
 const refresh=async()=>{
  if(!android){setStatus({});return;}
  const next:Record<string,boolean>={};
  for(const item of permissionList){
   if(item.key==="storage"){next[item.key]=(await AsyncStorage.getItem("xurvyna-file-picker-verified"))==="true";continue;}
   if(item.key==="notifications"&&Number(Platform.Version)<33){next[item.key]=true;continue;}
   const version=Number(Platform.Version);
   try{
    if(version>=34&&(item.key==="images"||item.key==="videos")){
     const [full,selected]=await Promise.all([PermissionsAndroid.check(item.permission as any),PermissionsAndroid.check("android.permission.READ_MEDIA_VISUAL_USER_SELECTED" as any)]);
     next[item.key]=full||selected;
    }else{
     const permission=version<33?(item.legacy||item.permission):item.permission;
     next[item.key]=await PermissionsAndroid.check(permission as any);
    }
   }catch{next[item.key]=false;}
  }
  setStatus(next);
 };
 useEffect(()=>{refresh();const off=navigation.addListener("focus",refresh);return off;},[navigation]);
 const ask=async(item:any)=>{
  if(!android){Alert.alert("Not required","This permission screen is for Android devices.");return;}
  if(item.key==="notifications"&&Number(Platform.Version)<33){Alert.alert("Already available","Android does not require notification runtime permission on this version.");return;}
  if(item.key==="storage"){
   setBusy(item.key);
   try{
    const result=await DocumentPicker.getDocumentAsync({copyToCacheDirectory:true,multiple:false});
    const verified=!result.canceled&&!!result.assets?.length;
    if(verified)await AsyncStorage.setItem("xurvyna-file-picker-verified","true");
    setStatus(current=>({...current,storage:verified}));
    if(verified)Alert.alert("File access verified","Android opened the system picker and XURVYNA received access to the file you selected. This is scoped access, not unrestricted access to all phone storage.");
    else Alert.alert("No file selected","Storage access was not changed.");
   }catch(e:any){Alert.alert("File access",e.message||"Android's system file picker could not be opened.");}
   finally{setBusy("");}
   return;
  }
  const version=Number(Platform.Version);
  const permission=version<33?(item.legacy||item.permission):item.permission;
  setBusy(item.key);
  try{
   const rationale={title:"XURVYNA · "+item.label,message:"Allow XURVYNA to use this permission only when you choose the related feature.",buttonPositive:"Allow",buttonNegative:"Deny",buttonNeutral:"Later"};
   let granted=false,blocked=false;
   if(version>=34&&(item.key==="images"||item.key==="videos")){
    const results=await PermissionsAndroid.requestMultiple([item.permission,"android.permission.READ_MEDIA_VISUAL_USER_SELECTED"] as any);
    granted=results[item.permission]===PermissionsAndroid.RESULTS.GRANTED||results["android.permission.READ_MEDIA_VISUAL_USER_SELECTED"]===PermissionsAndroid.RESULTS.GRANTED;
    blocked=Object.values(results).some((value:any)=>value===PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN);
   }else{
    const result=await PermissionsAndroid.request(permission as any,rationale as any);
    granted=result===PermissionsAndroid.RESULTS.GRANTED;
    blocked=result===PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN;
   }
   await refresh();
   if(granted)Alert.alert("Permission allowed",item.label+" access is enabled. Android may limit access to only the media you select.");
   else if(blocked)Alert.alert("Permission blocked","You can enable it any time from Android Settings.",[{text:"Cancel",style:"cancel"},{text:"Open Settings",onPress:()=>Linking.openSettings()}]);
   else Alert.alert("Permission not allowed", "XURVYNA will continue without "+item.label.toLowerCase()+" access.");
  }catch(e:any){Alert.alert("Permission request",e.message||"Unable to request this permission.");}
  finally{setBusy("");}
 };
 const row=(item:any)=><View key={item.key} style={{padding:14,marginBottom:10,borderRadius:14,backgroundColor:C.panel,borderWidth:1,borderColor:C.line}}><View style={{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:8}}><View style={{flex:1}}><Text style={{color:C.text,fontSize:14,fontWeight:"900"}}>{item.label}</Text><Text style={{color:C.muted,fontSize:11,lineHeight:16,marginTop:5}}>{item.detail}</Text></View><Text style={{color:status[item.key]?"#20d890":"#d6a65a",fontSize:10,fontWeight:"900"}}>{item.key==="storage"?(status[item.key]?"VERIFIED":"SYSTEM PICKER"):status[item.key]?"ALLOWED":"NOT ALLOWED"}</Text></View><Pressable disabled={!!busy} onPress={()=>ask(item)} style={{alignSelf:"flex-start",marginTop:12,paddingHorizontal:15,paddingVertical:9,borderRadius:9,backgroundColor:"#3a174b",opacity:busy===item.key?0.6:1}}><Text style={{color:"#fff",fontSize:11,fontWeight:"900"}}>{busy===item.key?"PLEASE WAIT…":item.key==="storage"?"VERIFY FILE ACCESS":status[item.key]?"CHECK / UPDATE":"ALLOW PERMISSION"}</Text></Pressable></View>;
 return <Screen><Header title="App Permissions" right={<Pressable onPress={refresh}><Text style={styles.teal}>↻ REFRESH</Text></Pressable>}/><ScrollView contentContainerStyle={{padding:14,paddingBottom:30}}><Text style={{color:C.text,fontSize:20,fontWeight:"900",marginBottom:6}}>Your choice. Your control.</Text><Text style={{color:C.muted,fontSize:12,lineHeight:18,marginBottom:17}}>XURVYNA never grants permissions silently. Tap Allow only for the access you want. You can change these choices later in Android Settings.</Text>{permissionList.map(row)}<View style={{padding:14,borderRadius:13,backgroundColor:"#171421",borderWidth:1,borderColor:"#493255",marginTop:3}}><Text style={{color:C.text,fontSize:13,fontWeight:"900"}}>Files, APKs & downloads</Text><Text style={{color:C.muted,fontSize:11,lineHeight:17,marginTop:5}}>App downloads stay in XURVYNA's private storage. When you choose a file or folder, Android's system picker asks you to select it. No unrestricted access to all phone files is requested.</Text></View><Pressable onPress={()=>Linking.openSettings()} style={{marginTop:16,padding:14,alignItems:"center",borderRadius:11,backgroundColor:C.panel2,borderWidth:1,borderColor:C.line}}><Text style={{color:C.text,fontSize:12,fontWeight:"900"}}>OPEN ANDROID APP SETTINGS</Text></Pressable></ScrollView></Screen>;
}

export {PermissionsScreen};
