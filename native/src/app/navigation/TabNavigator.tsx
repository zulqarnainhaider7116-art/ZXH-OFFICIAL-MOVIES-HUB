import React from "react";
import {Text} from "react-native";
import {createBottomTabNavigator} from "@react-navigation/bottom-tabs";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {HomeStackNavigator} from "./HomeNavigator";
import {CatalogScreen} from "../../features/search/screens/SearchScreen";
import {LiveTVScreen} from "../../features/live-tv/screens/LiveTVScreen";
import {DownloadsScreen} from "../../features/downloads/screens/DownloadsScreen";
const Tab=createBottomTabNavigator();
function Tabs(){const insets=useSafeAreaInsets();return <Tab.Navigator id="ZXHBottomTabs" screenOptions={{headerShown:false,tabBarStyle:{backgroundColor:"#09090f",borderTopColor:"#342044",height:56+insets.bottom,paddingTop:5,paddingBottom:Math.max(insets.bottom,5),elevation:18},tabBarActiveTintColor:"#d52bff",tabBarInactiveTintColor:"#9ca7ae",tabBarLabelStyle:{fontSize:10,fontWeight:"700"}}}><Tab.Screen name="Home" component={HomeStackNavigator} options={{tabBarLabel:"Home",tabBarIcon:({color})=><Text style={{color,fontSize:19}}>⌂</Text>}}/><Tab.Screen name="Movies" component={CatalogScreen} options={{tabBarLabel:"Movies",tabBarIcon:({color})=><Text style={{color,fontSize:18}}>▣</Text>}}/><Tab.Screen name="Series" component={CatalogScreen} options={{tabBarLabel:"Series",tabBarIcon:({color})=><Text style={{color,fontSize:18}}>▤</Text>}}/><Tab.Screen name="Live TV" component={LiveTVScreen} options={{tabBarLabel:"Live TV",tabBarIcon:({color})=><Text style={{color,fontSize:18}}>▣</Text>}}/><Tab.Screen name="Downloads" component={DownloadsScreen} options={{tabBarLabel:"Downloads",tabBarIcon:({color})=><Text style={{color,fontSize:18}}>↓</Text>}}/></Tab.Navigator>}
export {Tabs};
