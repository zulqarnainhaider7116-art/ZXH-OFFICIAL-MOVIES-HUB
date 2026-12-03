import "react-native-gesture-handler";
import React from "react";
import {StatusBar} from "react-native";
import {SafeAreaProvider} from "react-native-safe-area-context";
import {StatusBar as ExpoStatusBar} from "expo-status-bar";
import {RootNavigator} from "./src/app/navigation/RootNavigator";
export default function App(){return <SafeAreaProvider><ExpoStatusBar style="light"/><StatusBar barStyle="light-content"/><RootNavigator/></SafeAreaProvider>}
