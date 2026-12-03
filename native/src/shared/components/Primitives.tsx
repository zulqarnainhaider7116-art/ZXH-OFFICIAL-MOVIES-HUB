import React from "react";
import {ActivityIndicator,FlatList,Image,Pressable,Text,View} from "react-native";
import {useSafeAreaInsets} from "react-native-safe-area-context";
import {C} from "../theme/colors";
import {styles} from "../theme/styles";
import {poster,titleOf,typeOf} from "../../services/api/apiClient";
function Screen({children,style}:any){const insets=useSafeAreaInsets();return <View style={[styles.screen,{paddingTop:insets.top},style]}>{children}</View>}
function Header({title,right}:any){return <View style={styles.header}><Text style={styles.headerTitle}>{title}</Text>{right}</View>}
function Busy(){return <View style={styles.center}><ActivityIndicator color={C.teal} size="large"/></View>}
function PosterCard({item,onPress,index=0}:any){const rank=index+1;return <Pressable onPress={onPress} style={styles.posterCard}><View style={{position:"relative"}}><Image source={{uri:poster(item.poster_path)}} style={styles.poster}/><View style={[styles.dashRankBadge,{borderColor:rank===1?"#ffd447":rank===2?"#d9e5f2":rank===3?"#e89a62":["#b65cff","#20d8c5","#ff5b87"][index%3]}]}><Text style={[styles.dashRankText,{color:["#ffd447","#c9d8e8","#e89a62","#b65cff","#20d8c5","#ff5b87"][index%6]}]}>{rank}</Text></View></View><Text numberOfLines={2} style={styles.posterTitle}>{titleOf(item)}</Text><Text style={styles.posterMeta}>★ {Number(item.vote_average||0).toFixed(1)} · {(item.release_date||item.first_air_date||"").slice(0,4)}</Text></Pressable>}
function Shelf({title,items,onAll,onOpen}:any){if(!items?.length)return null;return <View style={styles.shelf}><View style={styles.shelfHead}><Text style={styles.shelfTitle}>{title}</Text>{onAll&&<Pressable onPress={onAll}><Text style={styles.seeAll}>SEE ALL ›</Text></Pressable>}</View><FlatList horizontal data={items} keyExtractor={(x:any)=>String(x.id)+typeOf(x)} showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:12,paddingHorizontal:16}} renderItem={({item,index}:any)=><PosterCard item={item} index={index} onPress={()=>onOpen(item)}/>} /></View>}

export {Screen,Header,Busy,PosterCard,Shelf};
