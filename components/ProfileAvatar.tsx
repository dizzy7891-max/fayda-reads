"use client";
/* eslint-disable @next/next/no-img-element -- les avatars publics sont convertis en WebP 512px, sans proxy image ni préchargement. */
import {useState,useRef} from "react";
import type {SupabaseClient} from "@supabase/supabase-js";
import styles from "./ProfileAvatar.module.css";
const bucket="fayda-avatars";
const path=(id:string)=>id+"/avatar.webp";
const accepted=["image/jpeg","image/png","image/webp"];
export function ProfileAvatar({db,id,name,version=0,compact=false}:{db:SupabaseClient|null;id:string;name:string;version?:number;compact?:boolean}){
 const url=db?.storage.from(bucket).getPublicUrl(path(id)).data.publicUrl;
 const source=url?url+"?v="+version:"";
 const [failed,setFailed]=useState("");
 return <span className={styles.avatar+(compact?" "+styles.compact:"")}>
  {source&&failed!==source?<><span className={styles.initials} aria-hidden="true">{name.trim().slice(0,2).toUpperCase()||"?"}</span><img src={source} alt={"Photo de "+name} loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(source)}/></>:<span aria-label={"Avatar de "+name}>{name.trim().slice(0,2).toUpperCase()||"?"}</span>}
 </span>;
}
async function imageFile(file:File){
 if(!accepted.includes(file.type)||file.size>5*1024*1024)throw Error("Choisis une image JPEG, PNG ou WebP de 5 Mo maximum.");
 const bitmap=await createImageBitmap(file);
 try{
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=512;
  const context=canvas.getContext("2d");if(!context)throw Error("Conversion de l’image indisponible.");
  const side=Math.min(bitmap.width,bitmap.height);context.drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,512,512);
  const blob=await new Promise<Blob|null>(r=>canvas.toBlob(r,"image/webp",.82));
  if(!blob||blob.type!=="image/webp"||blob.size>512*1024)throw Error("Image non compatible ou trop volumineuse après conversion.");
  return blob;
 }finally{bitmap.close();}
}
export default function AvatarEditor({db,id,name}:{db:SupabaseClient;id:string;name:string}){
 const [version,setVersion]=useState(0),[busy,setBusy]=useState(false),[notice,setNotice]=useState(""),[error,setError]=useState("");
 const input=useRef<HTMLInputElement>(null);
 async function upload(file:File|null){
  if(!file)return;setNotice("");setError("");
  if(!confirm("Cette photo sera publique sur ton profil auteur. Continuer ?")){if(input.current)input.current.value="";return;}
  setBusy(true);
  try{const image=await imageFile(file);const r=await db.storage.from(bucket).upload(path(id),image,{upsert:true,contentType:"image/webp",cacheControl:"60"});if(r.error)throw Error("Photo non enregistrée. Vérifie que le stockage des avatars V3.3 est configuré.");setVersion(Date.now());setNotice("Photo enregistrée.");}
  catch(e){setError(e instanceof Error?e.message:"Photo non enregistrée.");}finally{setBusy(false);if(input.current)input.current.value="";}
 }
 async function remove(){if(!confirm("Retirer ta photo publique ?"))return;setBusy(true);setNotice("");setError("");try{const r=await db.storage.from(bucket).remove([path(id)]);if(r.error)throw Error("Suppression refusée.");setVersion(Date.now());setNotice("Photo retirée.");}catch(e){setError(e instanceof Error?e.message:"Suppression impossible.");}finally{setBusy(false);}}
 return <section className={styles.editor}><ProfileAvatar db={db} id={id} name={name} version={version}/><div className={styles.controls}><h2>Photo publique</h2><label className={styles.pick}>Choisir une photo<input ref={input} type="file" accept={accepted.join(",")} disabled={busy} onChange={e=>void upload(e.target.files?.[0]||null)}/></label><button type="button" disabled={busy} className={styles.remove} onClick={()=>void remove()}>Retirer la photo</button>{notice&&<p role="status">{notice}</p>}{error&&<p role="alert" className={styles.error}>{error}</p>}</div></section>;
}
