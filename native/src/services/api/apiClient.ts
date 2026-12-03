export const API=(process.env.EXPO_PUBLIC_API_BASE_URL||"https://zxh-official-movies-hub.vercel.app").replace(/\\/+$/, "");
export const IMG="https://image.tmdb.org/t/p";
export type Item={id:number;media_type?:"movie"|"tv"|"person";title?:string;name?:string;poster_path?:string|null;backdrop_path?:string|null;overview?:string;vote_average?:number;release_date?:string;first_air_date?:string;genre_ids?:number[];[key:string]:any};
export type DownloadItem={id:string;title:string;url:string;poster?:string;filename?:string;label?:string;localUri?:string;status?:string};
export const titleOf=(x:Item)=>x.title||x.name||"Untitled";
export const typeOf=(x:Item)=>x.media_type||(x.first_air_date?"tv":"movie");
export const poster=(path?:string|null,size="w342")=>path?IMG+"/"+size+path:undefined;
export async function api(path:string,params:Record<string,string|number>={}){const qs=new URLSearchParams({language:"en-US",...Object.fromEntries(Object.entries(params).map(([k,v])=>[k,String(v)]))});const r=await fetch(API+"/api/tmdb"+path+"?"+qs.toString());if(!r.ok)throw new Error("Catalog request failed ("+r.status+")");return r.json();}
