import {PermissionsAndroid,Platform} from "react-native";
export async function ensureDownloadNotificationPermission(){if(Platform.OS!=="android"||Number(Platform.Version)<33)return true;try{return await PermissionsAndroid.request("android.permission.POST_NOTIFICATIONS" as any)===PermissionsAndroid.RESULTS.GRANTED;}catch{return false;}}
