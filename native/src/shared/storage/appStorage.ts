import AsyncStorage from "@react-native-async-storage/async-storage";
export const STORAGE_KEYS={watchlist:"zxh-watchlist",history:"zxh-history",downloads:"xurvyna-downloads",firstLaunchPermissions:"xurvyna-first-launch-permissions-v1"} as const;
export async function readStoredJSON<T>(key:string,fallback:T):Promise<T>{try{const raw=await AsyncStorage.getItem(key);return raw?JSON.parse(raw) as T:fallback;}catch{return fallback;}}
export async function writeStoredJSON(key:string,value:unknown):Promise<void>{await AsyncStorage.setItem(key,JSON.stringify(value));}
export async function removeStoredValue(key:string):Promise<void>{await AsyncStorage.removeItem(key);}
