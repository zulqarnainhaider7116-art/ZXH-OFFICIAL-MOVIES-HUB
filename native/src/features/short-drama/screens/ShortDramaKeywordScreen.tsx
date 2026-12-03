import {Modal,Pressable,ScrollView,Text,View} from "react-native";
export function ShortDramaKeywordScreen({visible,categories,onClose,onSelect}:any){
 return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
  <Pressable onPress={onClose} style={{flex:1,backgroundColor:"rgba(0,0,0,.72)",justifyContent:"flex-start"}}>
   <Pressable onPress={()=>{}} style={{flex:1,marginTop:0,backgroundColor:"rgba(0,0,0,.94)",paddingTop:28,paddingHorizontal:18}}>
    <View style={{height:48,flexDirection:"row",alignItems:"center",justifyContent:"space-between",borderBottomWidth:1,borderBottomColor:"#252525"}}><Text style={{color:"#fff",fontSize:16,fontWeight:"900"}}>Keyword</Text><Pressable onPress={onClose}><Text style={{color:"#fff",fontSize:26}}>×</Text></Pressable></View>
    <ScrollView>
     <Pressable onPress={()=>onSelect("all")} style={{paddingVertical:14}}><Text style={{color:"#fff",fontSize:14}}>All</Text></Pressable>
     {categories.map((category:any)=><Pressable key={String(category.id)} onPress={()=>onSelect(String(category.id))} style={{paddingVertical:14,borderBottomWidth:1,borderBottomColor:"#202020"}}><Text style={{color:"#fff",fontSize:14}}>{category.name}</Text></Pressable>)}
    </ScrollView>
   </Pressable>
  </Pressable>
 </Modal>;
}
