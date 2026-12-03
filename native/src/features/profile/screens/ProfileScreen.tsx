import React,{useEffect,useState} from "react";
import {FlatList,Pressable,Text,View} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {C} from "../../../shared/theme/colors";
import {styles} from "../../../shared/theme/styles";
import {Header,PosterCard,Screen} from "../../../shared/components/Primitives";
import {typeOf} from "../../../services/api/apiClient";
function MeScreen({navigation}:any){const [list,setList]=useState<any[]>([]);const load=()=>AsyncStorage.getItem("zxh-watchlist").then(x=>setList(JSON.parse(x||"[]"))).catch(()=>{});useEffect(()=>{load();return navigation.addListener("focus",load)},[navigation]);return <Screen><Header title="My List" right={<View style={{flexDirection:"row",alignItems:"center",gap:12}}><Pressable onPress={()=>navigation.navigate("Permissions")}><Text style={styles.teal}>PERMISSIONS</Text></Pressable><Pressable onPress={()=>navigation.navigate("History")}><Text style={styles.teal}>HISTORY ›</Text></Pressable></View>}/>{list.length?<FlatList data={list} numColumns={3} keyExtractor={(x:any)=>String(x.id)+typeOf(x)} contentContainerStyle={styles.grid} renderItem={({item,index}:any)=><PosterCard item={item} index={index} onPress={()=>navigation.navigate("Details",{item})}/>} />:<View style={styles.empty}><Text style={styles.emptyIcon}>♡</Text><Text style={styles.emptyText}>Your saved titles will appear here</Text><Pressable onPress={()=>navigation.navigate("Search")} style={styles.primaryButton}><Text style={styles.primaryButtonText}>DISCOVER TITLES</Text></Pressable></View>}</Screen>}

export {MeScreen};
