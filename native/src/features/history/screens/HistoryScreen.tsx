import React,{useEffect,useState} from "react";
import {FlatList,Pressable,Text,View} from "react-native";
import {readStoredJSON,removeStoredValue,STORAGE_KEYS} from "../../../shared/storage/appStorage";
import {C} from "../../../shared/theme/colors";
import {styles} from "../../../shared/theme/styles";
import {Header,PosterCard,Screen} from "../../../shared/components/Primitives";
import {typeOf} from "../../../services/api/apiClient";
import type {Item} from "../../../services/api/apiClient";
function HistoryScreen({navigation}:any){const [items,setItems]=useState<Item[]>([]);const load=()=>readStoredJSON<Item[]>(STORAGE_KEYS.history,[]).then(setItems);useEffect(()=>{load();return navigation.addListener("focus",load)},[navigation]);return <Screen><Header title="History" right={<Pressable onPress={async()=>{await removeStoredValue(STORAGE_KEYS.history);setItems([])}}><Text style={styles.teal}>CLEAR</Text></Pressable>}/>{items.length?<FlatList data={items} numColumns={3} keyExtractor={(x:any)=>String(x.id)+typeOf(x)} contentContainerStyle={styles.grid} renderItem={({item,index}:any)=><PosterCard item={item} index={index} onPress={()=>navigation.navigate("Details",{item})}/>} />:<View style={styles.empty}><Text style={styles.emptyIcon}>◷</Text><Text style={styles.emptyText}>Your watch history will appear here</Text></View>}</Screen>}

export {HistoryScreen};
