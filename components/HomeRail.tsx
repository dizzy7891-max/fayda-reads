"use client";
import {useEffect,useRef,useState,type ReactNode} from "react";
import {ChevronLeft,ChevronRight} from "lucide-react";
import styles from "./FaydaHome.module.css";

export default function HomeRail({label,children}:{label:string;children:ReactNode}){
 const ref=useRef<HTMLDivElement>(null);
 const [edges,setEdges]=useState({left:false,right:false});
 useEffect(()=>{
  const node=ref.current;if(!node)return;
  const sync=()=>{const pos=Math.abs(node.scrollLeft);setEdges({left:pos>2,right:pos+node.clientWidth<node.scrollWidth-2});};
  const observer=new ResizeObserver(sync);observer.observe(node);
  for(const child of Array.from(node.children))observer.observe(child);
  node.addEventListener("scroll",sync,{passive:true});sync();
  return()=>{observer.disconnect();node.removeEventListener("scroll",sync)};
 },[children]);
 function move(direction:number){const node=ref.current;if(!node)return;node.scrollBy({left:direction*(getComputedStyle(node).direction==="rtl"?-1:1)*node.clientWidth*.85,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});}
 return <div className={styles.railWrap}>
  <div className={styles.rail} ref={ref} role="region" aria-label={label} tabIndex={0}>{children}</div>
  {(edges.left||edges.right)&&<div className={styles.railArrows}>
   <button type="button" onClick={()=>move(-1)} disabled={!edges.left} aria-label={label+" : précédent"}><ChevronLeft size={18}/></button>
   <button type="button" onClick={()=>move(1)} disabled={!edges.right} aria-label={label+" : suivant"}><ChevronRight size={18}/></button>
  </div>}
 </div>
}
