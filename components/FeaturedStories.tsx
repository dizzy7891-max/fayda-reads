"use client";
import {useEffect,useState} from "react";
import type {SupabaseClient} from "@supabase/supabase-js";
import {BookOpen} from "lucide-react";
import styles from "./CommunityHub.module.css";
type Row={story_id:string;story:{id:string;title:string;synopsis:string;status:string}|null};
export default function FeaturedStories({db,open}:{db:SupabaseClient|null;open:(id:string)=>void}){
 const [rows,setRows]=useState<Row[]>([]);
 useEffect(()=>{if(!db)return;let live=true;const load=()=>{const now=new Date().toISOString();void db.from("fayda_featured").select("story_id,story:fayda_stories(id,title,synopsis,status)").lte("starts_at",now).or("ends_at.is.null,ends_at.gt."+now).order("priority").limit(6).then(r=>{if(live)setRows(r.error?[]:(r.data as unknown as Row[]).filter(x=>x.story?.status==="published"));});};load();window.addEventListener("focus",load);return()=>{live=false;window.removeEventListener("focus",load);};},[db]);
 if(!rows.length)return null;
 return <section className={styles.socialSection}><h2><BookOpen size={19}/> Sélection de l’équipe</h2><div className={styles.recommendGrid}>{rows.map(r=><article className={styles.recommend} key={r.story_id}><button className={styles.recommendOpen} onClick={()=>open(r.story_id)}><h3 dir="auto">{r.story?.title}</h3><p className={styles.excerpt} dir="auto">{r.story?.synopsis}</p></button></article>)}</div></section>;
}
