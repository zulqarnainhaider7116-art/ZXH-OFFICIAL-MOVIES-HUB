import React from "react";
import {createNativeStackNavigator} from "@react-navigation/native-stack";
import {HomeScreen} from "../../features/home/screens/HomeScreen";
import {SearchScreen} from "../../features/search/screens/SearchScreen";
import {CollectionScreen} from "../../features/collection/screens/CollectionScreen";
import {MeScreen} from "../../features/profile/screens/ProfileScreen";
import {PermissionsScreen} from "../../shared/permissions/screens/PermissionsScreen";
import {HistoryScreen} from "../../features/history/screens/HistoryScreen";
import {ShortDramaScreen} from "../../features/short-drama/screens/ShortDramaScreen";
const HomeStack=createNativeStackNavigator();
function HomeStackNavigator(){return <HomeStack.Navigator id="ZXHHomeStack" screenOptions={{headerShown:false,animation:"slide_from_right"}}><HomeStack.Screen name="HomeMain" component={HomeScreen}/><HomeStack.Screen name="Search" component={SearchScreen}/><HomeStack.Screen name="Collection" component={CollectionScreen}/><HomeStack.Screen name="Me" component={MeScreen}/><HomeStack.Screen name="Permissions" component={PermissionsScreen}/><HomeStack.Screen name="History" component={HistoryScreen}/><HomeStack.Screen name="ShortDrama" component={ShortDramaScreen}/></HomeStack.Navigator>}
export {HomeStackNavigator};
