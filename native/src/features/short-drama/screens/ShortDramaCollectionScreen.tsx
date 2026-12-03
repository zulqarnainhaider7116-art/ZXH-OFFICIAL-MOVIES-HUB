import {FlatList,Pressable,Text,View} from "react-native";
import {C} from "../../../shared/theme/colors";
import {styles} from "../../../shared/theme/styles";
import {Busy} from "../../../shared/components/Primitives";
export function ShortDramaCollectionScreen({items,loading,error,hasMore,moreBusy,onRetry,onLoadMore,renderCard}:any){
 if(loading&&!items.length)return <Busy/>;
 if(error&&!items.length)return <View style={{padding:20,alignItems:"center"}}><Text style={styles.error}>{error}</Text><Pressable onPress={onRetry} style={{marginTop:12}}><Text style={styles.teal}>RETRY</Text></Pressable></View>;
 return <FlatList data={items} keyExtractor={(item:any)=>String(item.id)} numColumns={3} showsVerticalScrollIndicator={false} contentContainerStyle={{paddingHorizontal:12,paddingTop:12,paddingBottom:25}} columnWrapperStyle={{justifyContent:"space-between"}} renderItem={({item,index}:any)=>renderCard(item,index)} ListFooterComponent={hasMore&&items.length>0?<Pressable disabled={moreBusy} onPress={onLoadMore} style={{alignSelf:"center",marginVertical:16,paddingHorizontal:22,paddingVertical:12,borderRadius:7,backgroundColor:C.panel}}><Text style={{color:C.teal,fontSize:11,fontWeight:"900"}}>{moreBusy?"LOADING…":"LOAD MORE"}</Text></Pressable>:null}/>;
}
