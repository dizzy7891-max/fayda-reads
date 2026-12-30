"use client";
import {createContext,useContext,useState,useRef,useCallback,useEffect,type ReactNode} from "react";
import {SkipBack,SkipForward,Repeat,X} from "lucide-react";
import {getSupabase} from "../lib/supabase";
import {configured} from "../lib/supabase-config";
import {audioBucket,audioPath,type Track} from "../lib/audio";
import css from "./AudioLibrary.module.css";
type PlayerContext={active:Track|null;loadingTrack:boolean;playTrack:(t:Track,queue?:Track[],resume?:number)=>Promise<void>};
const Context=createContext<PlayerContext>({active:null,loadingTrack:false,playTrack:async()=>{}});
export const useAudioPlayer=()=>useContext(Context);
export default function AudioProvider({children}:{children:ReactNode}){
 const [active,setActive]=useState<Track|null>(null),[queue,setQueue]=useState<Track[]>([]),[loadingTrack,setLoadingTrack]=useState(false),[trackError,setTrackError]=useState(""),[loop,setLoop]=useState(false);
 const player=useRef<HTMLAudioElement>(null),request=useRef(0),queueRef=useRef<Track[]>([]),current=useRef<Track|null>(null),playingSrc=useRef("");
 const playTrack=useCallback(async(t:Track,newQueue?:Track[],resume=0)=>{if(!configured)return;const db=getSupabase();const token=++request.current;setLoadingTrack(true);setTrackError("");setActive(t);current.current=t;if(newQueue){queueRef.current=newQueue;setQueue(newQueue);}const el=player.current;if(el){el.pause();el.removeAttribute("src");el.load();}playingSrc.current="";
  try{const r=await db.storage.from(audioBucket).createSignedUrl(audioPath(t.id),3600);if(token!==request.current)return;if(r.error||!r.data?.signedUrl)throw Error("Enregistrement indisponible ou retiré du catalogue.");const audio=player.current;if(!audio)throw Error("Lecteur indisponible.");playingSrc.current=r.data.signedUrl;audio.src=r.data.signedUrl;if(resume>0)audio.addEventListener("loadedmetadata",()=>{if(token===request.current)audio.currentTime=Math.min(resume,audio.duration||resume);},{once:true});try{await audio.play();}catch{if(token===request.current)setTrackError("Appuie sur Lecture dans le lecteur pour démarrer.");}
  }catch(e){if(token===request.current)setTrackError(e instanceof Error?e.message:"Impossible de charger le MP3.");}finally{if(token===request.current)setLoadingTrack(false);}
 },[]);
 const step=useCallback((direction:number)=>{const i=queueRef.current.findIndex(t=>t.id===current.current?.id);const next=queueRef.current[i+direction];if(next)void playTrack(next);},[playTrack]);
 function closePlayer(){request.current++;const a=player.current;if(a){a.pause();a.removeAttribute("src");a.load();}playingSrc.current="";setActive(null);current.current=null;setLoadingTrack(false);setTrackError("");}
 useEffect(()=>{if(!active||!("mediaSession" in navigator))return;try{navigator.mediaSession.metadata=new MediaMetadata({title:active.title,artist:active.reciter,album:"FaydaReads · Zikr & Récitations"});navigator.mediaSession.setActionHandler("play",()=>{void player.current?.play().catch(()=>{});});navigator.mediaSession.setActionHandler("pause",()=>player.current?.pause());navigator.mediaSession.setActionHandler("previoustrack",()=>step(-1));navigator.mediaSession.setActionHandler("nexttrack",()=>step(1));}catch{}return()=>{try{navigator.mediaSession.metadata=null;for(const a of ["play","pause","previoustrack","nexttrack"] as const)navigator.mediaSession.setActionHandler(a,null);}catch{}};},[active,step]);
 useEffect(()=>()=>{request.current++;},[]);

 const position=queue.findIndex(t=>t.id===active?.id);
 useEffect(()=>{document.documentElement.dataset.audioPlaying=active?"true":"false";return()=>{delete document.documentElement.dataset.audioPlaying;};},[active]);
 return <Context.Provider value={{active,loadingTrack,playTrack}}>{children} <section className={css.player} hidden={!active} aria-label="Lecteur audio"><div className={css.playerHeading}><div>{active&&<><strong dir="auto">{active.title}</strong><small>{active.reciter}</small></>}</div><button aria-label="Fermer le lecteur" onClick={closePlayer}><X size={21}/></button></div><audio ref={player} controls loop={loop} controlsList={active?.download_allowed?undefined:"nodownload"} preload="none" onEnded={()=>{if(!loop)step(1);}} onError={()=>{if(playingSrc.current)setTrackError("Lecture interrompue. Réessaie pour renouveler le lien audio.");}}/><div className={css.playerActions}><button aria-label="Piste précédente" disabled={position<=0||loadingTrack} onClick={()=>step(-1)}><SkipBack size={20}/></button><button aria-pressed={loop} onClick={()=>setLoop(!loop)}><Repeat size={18}/> Boucle</button><button aria-label="Piste suivante" disabled={position<0||position>=queue.length-1||loadingTrack} onClick={()=>step(1)}><SkipForward size={20}/></button></div>{loadingTrack&&<p role="status">Chargement de l’audio…</p>}{trackError&&<p role="status">{trackError} {active&&<button onClick={()=>void playTrack(active,undefined,player.current?.currentTime||0)}>Réessayer</button>}</p>}</section></Context.Provider>;
}
