"use client";
import {createContext,useContext,useEffect,useState,useRef,useId,type ReactNode} from "react";
import {Globe,Check,X} from "lucide-react";
import {cleanLanguage,copy,languages,languageKey,type InterfaceLanguage} from "../lib/interface-language";
import css from "./InterfaceLanguage.module.css";
type Translator=(fr:string,en:string,ar:string)=>string;
const C=createContext<{language:InterfaceLanguage;setLanguage:(l:InterfaceLanguage)=>void;t:typeof copy[InterfaceLanguage];tr:Translator}>({language:"fr",setLanguage:()=>{},t:copy.fr,tr:fr=>fr});
export const useInterfaceLanguage=()=>useContext(C);
export function LanguageProvider({children}:{children:ReactNode}){
 const [lang,setLang]=useState<InterfaceLanguage>("fr");
 useEffect(()=>{const timer=setTimeout(()=>{try{const saved=localStorage.getItem(languageKey);const valid=cleanLanguage(saved);setLang(valid);if(saved&&saved!==valid)localStorage.setItem(languageKey,valid);}catch{}},0);return()=>clearTimeout(timer);},[]);
 useEffect(()=>{document.documentElement.lang=lang;document.documentElement.dir=lang==="ar"?"rtl":"ltr";},[lang]);
 function setLanguage(l:InterfaceLanguage){setLang(l);try{localStorage.setItem(languageKey,l);}catch{}}
 const tr:Translator=(fr,en,ar)=>lang==="en"?en:lang==="ar"?ar:fr;
 return <C.Provider value={{language:lang,setLanguage,t:copy[lang],tr}}>{children}</C.Provider>;
}
export function LanguageSelector(){
 const {language,setLanguage,t,tr}=useInterfaceLanguage();
 const dialog=useRef<HTMLDialogElement>(null), trigger=useRef<HTMLButtonElement>(null);
 const id=useId();
 return <>
 <button ref={trigger} type="button" className={css.trigger} aria-label={t.settings+" · "+languages.find(([code])=>code===language)?.[1]} aria-haspopup="dialog" aria-controls={id} onClick={()=>dialog.current?.showModal()}><Globe size={21}/><span>{language.toUpperCase()}</span></button>
 <dialog ref={dialog} id={id} className={css.dialog} aria-labelledby={id+"-title"} lang={language} dir={language==="ar"?"rtl":"ltr"} onClose={()=>trigger.current?.focus()} onClick={e=>{if(e.target===dialog.current)dialog.current?.close();}}>
 <section className={css.panel}><header><h2 id={id+"-title"}>{t.settings}</h2><button type="button" className={css.close} aria-label={tr("Fermer","Close","إغلاق")} onClick={()=>dialog.current?.close()}><X size={22}/></button></header>
 <div className={css.options}>{languages.map(([code,label])=><button key={code} type="button" aria-pressed={language===code} onClick={()=>{setLanguage(code);dialog.current?.close();}}><span lang={code} dir={code==="ar"?"rtl":"ltr"}>{label}</span>{language===code&&<Check size={20} aria-hidden="true"/>}</button>)}</div>
 </section></dialog></>;
}
