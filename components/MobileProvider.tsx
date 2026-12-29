"use client";
import {createContext,useContext,useEffect,useState,type ReactNode} from "react";
import {dataSaverKey,defaultDataSaver} from "../lib/mobile";
type InstallPrompt=Event&{prompt:()=>Promise<void>;userChoice:Promise<{outcome:"accepted"|"dismissed"}>};
type Mobile={ready:boolean;dataSaver:boolean;setDataSaver:(v:boolean)=>void;online:boolean;installed:boolean;canInstall:boolean;install:()=>Promise<boolean>;workerReady:boolean};
const MobileContext=createContext<Mobile>({ready:false,dataSaver:false,setDataSaver:()=>{},online:true,installed:false,canInstall:false,install:async()=>false,workerReady:false});
export function useMobile(){return useContext(MobileContext);}
export default function MobileProvider({children}:{children:ReactNode}){
 const [ready,setReady]=useState(false),[dataSaver,setSaver]=useState(false),[online,setOnline]=useState(true),[installed,setInstalled]=useState(false),[prompt,setPrompt]=useState<InstallPrompt|null>(null),[workerReady,setWorkerReady]=useState(false);
 useEffect(()=>{
  let active=true;
  const display=window.matchMedia("(display-mode: standalone)");
  const detect=()=>setInstalled(display.matches||Boolean((navigator as Navigator&{standalone?:boolean}).standalone));
  const network=()=>setOnline(navigator.onLine);
  const installEvent=(event:Event)=>{event.preventDefault();setPrompt(event as InstallPrompt);};
  const appInstalled=()=>{setPrompt(null);setInstalled(true);};
  window.addEventListener("beforeinstallprompt",installEvent);window.addEventListener("appinstalled",appInstalled);window.addEventListener("online",network);window.addEventListener("offline",network);if(display.addEventListener)display.addEventListener("change",detect);else display.addListener(detect);
  const timer=setTimeout(()=>{let stored:null|string=null;try{stored=localStorage.getItem(dataSaverKey);}catch{}setSaver(defaultDataSaver(stored,Boolean((navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData)));network();detect();setReady(true);
   if("serviceWorker" in navigator&&window.isSecureContext){
    void navigator.serviceWorker.register("/sw.js",{scope:"/"}).then(async reg=>{for(let i=0;i<60&&active;i++){if(reg.active?.state==="activated"){setWorkerReady(true);break;}await new Promise(r=>setTimeout(r,200));}}).catch(()=>{});
    // Update the existing narrower offline service worker without touching its IndexedDB books.
    void navigator.serviceWorker.register("/hors-connexion/sw.js",{scope:"/hors-connexion/"}).catch(()=>{});
   }
  },0);
  return()=>{active=false;clearTimeout(timer);window.removeEventListener("beforeinstallprompt",installEvent);window.removeEventListener("appinstalled",appInstalled);window.removeEventListener("online",network);window.removeEventListener("offline",network);if(display.removeEventListener)display.removeEventListener("change",detect);else display.removeListener(detect);};
 },[]);
 function setDataSaver(v:boolean){setSaver(v);try{localStorage.setItem(dataSaverKey,v?"on":"off");}catch{}}
 async function install(){if(!prompt)return false;const p=prompt;setPrompt(null);try{await p.prompt();return (await p.userChoice).outcome==="accepted";}catch{return false;}}
 return <MobileContext.Provider value={{ready,dataSaver,setDataSaver,online,installed,canInstall:!!prompt,install,workerReady}}>{children}</MobileContext.Provider>;
}
