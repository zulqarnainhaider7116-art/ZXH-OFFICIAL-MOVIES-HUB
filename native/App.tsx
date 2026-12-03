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
import {PermissionsScreen} from "./src/shared/permissions/screens/PermissionsScreen";
import {MeScreen} from "./src/features/profile/screens/ProfileScreen";
import {HistoryScreen} from "./src/features/history/screens/HistoryScreen";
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

const HomeStack=createNativeStackNavigator();
const Tab=createBottomTabNavigator();
const Stack=createNativeStackNavigator();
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
