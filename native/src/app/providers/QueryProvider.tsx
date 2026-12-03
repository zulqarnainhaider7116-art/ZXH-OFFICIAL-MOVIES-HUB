import React,{createContext,useContext,useMemo} from "react";
type QueryCache={get:(key:string)=>unknown;set:(key:string,value:unknown)=>void;clear:()=>void};
const QueryContext=createContext<QueryCache>({get:()=>undefined,set:()=>{},clear:()=>{}});
export function QueryProvider({children}:{children:React.ReactNode}){const cache=useMemo(()=>{const values=new Map<string,unknown>();return {get:(key:string)=>values.get(key),set:(key:string,value:unknown)=>{values.set(key,value)},clear:()=>values.clear()};},[]);return <QueryContext.Provider value={cache}>{children}</QueryContext.Provider>}
export function useQueryCache(){return useContext(QueryContext)}
