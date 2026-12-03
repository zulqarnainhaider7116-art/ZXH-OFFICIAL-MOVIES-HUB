import React,{createContext,useContext} from "react";
import {C} from "../../shared/theme/colors";
type ThemeValue={colors:typeof C;mode:"dark"};
const ThemeContext=createContext<ThemeValue>({colors:C,mode:"dark"});
export function ThemeProvider({children}:{children:React.ReactNode}){return <ThemeContext.Provider value={{colors:C,mode:"dark"}}>{children}</ThemeContext.Provider>}
export function useTheme(){return useContext(ThemeContext)}
