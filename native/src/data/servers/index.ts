export const servers=[
 {id:"1",name:"SERVER 1",movie:(id:number,imdb="")=>"https://vidlink.pro/movie/"+id,tv:(id:number,s:number,e:number,imdb="")=>"https://vidlink.pro/tv/"+id+"/"+s+"/"+e},
 {id:"2",name:"SERVER 2",movie:(id:number,imdb="")=>"https://player.vidzee.wtf/embed/movie/"+id,tv:(id:number,s:number,e:number,imdb="")=>"https://player.vidzee.wtf/embed/tv/"+id+"/"+s+"/"+e},
 {id:"3",name:"SERVER 3",movie:(id:number,imdb="")=>"https://vidrock.net/embed/movie/"+id,tv:(id:number,s:number,e:number,imdb="")=>"https://vidrock.net/embed/tv/"+id+"/"+s+"/"+e},
 {id:"4",name:"SERVER 4",movie:(id:number,imdb="")=>"https://vidnest.fun/movie/"+id,tv:(id:number,s:number,e:number,imdb="")=>"https://vidnest.fun/tv/"+id+"/"+s+"/"+e},
 {id:"5",name:"SERVER 5",movie:(id:number,imdb="")=>"https://cinesrc.st/embed/movie/"+id,tv:(id:number,s:number,e:number,imdb="")=>"https://cinesrc.st/embed/tv/"+id+"?s="+s+"&e="+e},
 {id:"6",name:"SERVER 6",movie:(id:number,imdb="")=>"https://anyplay.stream/embed/movie/68ca4cf7203ee8afe6ee44cf/"+id,tv:(id:number,s:number,e:number,imdb="")=>"https://anyplay.stream/embed/movie/68ca4cf7203ee8afe6ee44cf/"+id+"/"+s+"/"+e},
 {id:"7",name:"SERVER 7",movie:(id:number,imdb="")=>"",tv:(id:number,s:number,e:number,imdb="")=>""},
 {id:"8",name:"SERVER 8",movie:(id:number,imdb="")=>"https://multiembed.mov/?video_id="+id+"&tmdb=1",tv:(id:number,s:number,e:number,imdb="")=>"https://multiembed.mov/?video_id="+id+"&tmdb=1&s="+s+"&e="+e},
 {id:"9",name:"SERVER 9",movie:(id:number,imdb="")=>"https://vidsrcme.su/embed/movie/"+id,tv:(id:number,s:number,e:number,imdb="")=>"https://vidsrcme.su/embed/tv/"+id+"/"+s+"/"+e},
 {id:"10",name:"SERVER 10",movie:(id:number,imdb="")=>imdb?"https://autoembed.co/movie/imdb/"+imdb:"",tv:(id:number,s:number,e:number,imdb="")=>imdb?"https://autoembed.co/tv/imdb/"+imdb+"-"+s+"-"+e:""},
 {id:"11",name:"SERVER 11",movie:(id:number,imdb="")=>imdb?"https://www.2embed.cc/embed/"+imdb:"",tv:(id:number,s:number,e:number,imdb="")=>imdb?"https://www.2embed.cc/embedtv/"+imdb+"&s="+s+"&e="+e:""}
];;
