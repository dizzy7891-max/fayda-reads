"use client";
import {useEffect,useRef,useState} from "react";
import {safeHttps} from "../lib/books";
import styles from "./FaydaHome.module.css";
export default function CoverArt({url,enabled}:{url?:string;enabled:boolean}){
 const ref=useRef<HTMLSpanElement>(null);
 const [visible,setVisible]=useState(false);
 const [failed,setFailed]=useState(false);
 const safe=safeHttps(url);
 useEffect(()=>{
  const node=ref.current;if(!node||!enabled||!safe)return;
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){setVisible(true);observer.disconnect();}},{rootMargin:"100px"});
  observer.observe(node);return()=>observer.disconnect();
 },[enabled,safe]);
 return <span className={styles.coverArt} aria-hidden="true" ref={ref}>{enabled&&visible&&safe&&!failed&&<>{/* eslint-disable-next-line @next/next/no-img-element */}
  <img src={safe} alt="" loading="lazy" decoding="async" onError={()=>setFailed(true)}/><span className={styles.coverShade}/></>}</span>
}
