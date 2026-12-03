export type LiveTVDirectory={countries:any[];channels:any[];streams:any[];logos:any[]};
const BASE="https://iptv-org.github.io/api/";
async function fetchJson(name:string){const response=await fetch(BASE+name+".json");if(!response.ok)throw new Error("Live TV directory unavailable");return response.json();}
export async function fetchLiveTVDirectory():Promise<LiveTVDirectory>{const [countries,channels,streams,logos]=await Promise.all(["countries","channels","streams","logos"].map(fetchJson));return {countries:countries.slice().sort((a:any,b:any)=>a.name.localeCompare(b.name)),channels,streams,logos:logos||[]};}
