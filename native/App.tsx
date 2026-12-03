import "react-native-gesture-handler";
import {API,IMG,Item,DownloadItem,titleOf,typeOf,poster,api} from "./src/services/api/apiClient";
import {C} from "./src/shared/theme/colors";
import {servers} from "./src/data/servers";
import {styles} from "./src/shared/theme/styles";
import {Screen,Header,Busy,PosterCard,Shelf} from "./src/shared/components/Primitives";
import {HomeScreen} from "./src/features/home/screens/HomeScreen";
import {CatalogScreen,SearchScreen} from "./src/features/search/screens/SearchScreen";
import {CollectionScreen,DetailsScreen} from "./src/features/collection/screens/CollectionScreen";
import {PlayerScreen,ShortTVPlayerScreen,YouTubePlayerScreen,NativeStreamScreen} from "./src/players/MoviePlayer";
import {ShortDramaNativePlayer,ShortDramaScreen} from "./src/features/short-drama/screens/ShortDramaScreen";
import {LiveTVScreen} from "./src/features/live-tv/screens/LiveTVScreen";
import {DownloadsScreen} from "./src/features/downloads/screens/DownloadsScreen";
import {shortDramaArray,sdFirst,shortDramaItem,shortDramaEpisodeUrl,shortDramaEpisodeNumber} from "./src/features/short-drama/utils/normalizers";
import {ensureDownloadNotificationPermission} from "./src/shared/permissions/notifications";
import React, {useEffect,useMemo,useRef,useState} from "react";
import {ActivityIndicator,Alert,BackHandler,Dimensions,FlatList,Image,Keyboard,Linking,Platform,Pressable,RefreshControl,ScrollView,Share,StatusBar,StyleSheet,Text,TextInput,View,Modal,PermissionsAndroid} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {NavigationContainer,createNavigationContainerRef} from "@react-navigation/native";
import {createBottomTabNavigator} from "@react-navigation/bottom-tabs";
import {createNativeStackNavigator} from "@react-navigation/native-stack";
import {SafeAreaProvider,useSafeAreaInsets} from "react-native-safe-area-context";
import {WebView} from "react-native-webview";
import * as DocumentPicker from "expo-document-picker";
import * as MediaLibrary from "expo-media-library/legacy";
import * as ScreenOrientation from "expo-screen-orientation";
import * as FileSystem from "expo-file-system/legacy";
import {VideoView,useVideoPlayer} from "expo-video";
import {StatusBar as ExpoStatusBar} from "expo-status-bar";
import {initializeDownloads,subscribeDownloads,readDownloads,pauseDownload,resumeDownload,cancelDownload,retryDownload,removeDownload,listSavedDownloads,enqueueAuthorizedDownloads,XurvynaDownload} from "./src/features/downloads/services/downloadManager";
import {discoverDownloadSources,chooseVerifiedDownloadSource} from "./src/features/downloads/utils/downloadSources";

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
function MeScreen({navigation}:any){const [list,setList]=useState<any[]>([]);const load=()=>AsyncStorage.getItem("zxh-watchlist").then(x=>setList(JSON.parse(x||"[]"))).catch(()=>{});useEffect(()=>{load();return navigation.addListener("focus",load)},[navigation]);return <Screen><Header title="My List" right={<View style={{flexDirection:"row",alignItems:"center",gap:12}}><Pressable onPress={()=>navigation.navigate("Permissions")}><Text style={styles.teal}>PERMISSIONS</Text></Pressable><Pressable onPress={()=>navigation.navigate("History")}><Text style={styles.teal}>HISTORY ›</Text></Pressable></View>}/>{list.length?<FlatList data={list} numColumns={3} keyExtractor={(x:any)=>String(x.id)+typeOf(x)} contentContainerStyle={styles.grid} renderItem={({item,index}:any)=><PosterCard item={item} index={index} onPress={()=>navigation.navigate("Details",{item})}/>} />:<View style={styles.empty}><Text style={styles.emptyIcon}>♡</Text><Text style={styles.emptyText}>Your saved titles will appear here</Text><Pressable onPress={()=>navigation.navigate("Search")} style={styles.primaryButton}><Text style={styles.primaryButtonText}>DISCOVER TITLES</Text></Pressable></View>}</Screen>}
function HistoryScreen({navigation}:any){const [items,setItems]=useState<Item[]>([]);const load=()=>AsyncStorage.getItem("zxh-history").then(raw=>setItems(JSON.parse(raw||"[]"))).catch(()=>{});useEffect(()=>{load();return navigation.addListener("focus",load)},[navigation]);return <Screen><Header title="History" right={<Pressable onPress={async()=>{await AsyncStorage.removeItem("zxh-history");setItems([])}}><Text style={styles.teal}>CLEAR</Text></Pressable>}/>{items.length?<FlatList data={items} numColumns={3} keyExtractor={(x:any)=>String(x.id)+typeOf(x)} contentContainerStyle={styles.grid} renderItem={({item,index}:any)=><PosterCard item={item} index={index} onPress={()=>navigation.navigate("Details",{item})}/>} />:<View style={styles.empty}><Text style={styles.emptyIcon}>◷</Text><Text style={styles.emptyText}>Your watch history will appear here</Text></View>}</Screen>}
function HomeStackNavigator(){return <HomeStack.Navigator id="ZXHHomeStack" screenOptions={{headerShown:false,animation:"slide_from_right"}}><HomeStack.Screen name="HomeMain" component={HomeScreen}/><HomeStack.Screen name="Search" component={SearchScreen}/><HomeStack.Screen name="Collection" component={CollectionScreen}/><HomeStack.Screen name="Me" component={MeScreen}/><HomeStack.Screen name="Permissions" component={PermissionsScreen}/><HomeStack.Screen name="History" component={HistoryScreen}/><HomeStack.Screen name="ShortDrama" component={ShortDramaScreen}/></HomeStack.Navigator>}
function Tabs(){const insets=useSafeAreaInsets();return <Tab.Navigator id="ZXHBottomTabs" screenOptions={{headerShown:false,tabBarStyle:{backgroundColor:"#09090f",borderTopColor:"#342044",height:56+insets.bottom,paddingTop:5,paddingBottom:Math.max(insets.bottom,5),elevation:18},tabBarActiveTintColor:"#d52bff",tabBarInactiveTintColor:"#9ca7ae",tabBarLabelStyle:{fontSize:10,fontWeight:"700"}}}><Tab.Screen name="Home" component={HomeStackNavigator} options={{tabBarLabel:"Home",tabBarIcon:({color})=><Text style={{color,fontSize:19}}>⌂</Text>}}/><Tab.Screen name="Movies" component={CatalogScreen} options={{tabBarLabel:"Movies",tabBarIcon:({color})=><Text style={{color,fontSize:18}}>▣</Text>}}/><Tab.Screen name="Series" component={CatalogScreen} options={{tabBarLabel:"Series",tabBarIcon:({color})=><Text style={{color,fontSize:18}}>▤</Text>}}/><Tab.Screen name="Live TV" component={LiveTVScreen} options={{tabBarLabel:"Live TV",tabBarIcon:({color})=><Text style={{color,fontSize:18}}>▣</Text>}}/><Tab.Screen name="Downloads" component={DownloadsScreen} options={{tabBarLabel:"Downloads",tabBarIcon:({color})=><Text style={{color,fontSize:18}}>↓</Text>}}/></Tab.Navigator>}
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
 return <NavigationContainer ref={navigationRef}><Stack.Navigator id="ZXHRootStack" screenOptions={{headerShown:false,contentStyle:{backgroundColor:C.bg},animation:"slide_from_right"}}><Stack.Screen name="Tabs" component={Tabs}/><Stack.Screen name="Details" component={DetailsScreen}/><Stack.Screen name="Player" component={PlayerScreen}/><Stack.Screen name="ShortTVPlayer" component={ShortTVPlayerScreen}/><Stack.Screen name="YouTubePlayer" component={YouTubePlayerScreen}/><Stack.Screen name="NativeStream" component={NativeStreamScreen}/></Stack.Navigator></NavigationContainer>}
export default function App(){return <SafeAreaProvider><ExpoStatusBar style="light"/><StatusBar barStyle="light-content"/><Root/></SafeAreaProvider>}
