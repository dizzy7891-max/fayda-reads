"use client";
/* eslint-disable @next/next/no-img-element -- les avatars publics sont convertis en WebP 512px, sans proxy image ni préchargement. */
import {useState,useRef} from "react";
import type {SupabaseClient} from "@supabase/supabase-js";
import styles from "./ProfileAvatar.module.css";
const bucket="fayda-avatars";
const path=(id:string)=>id+"/avatar.webp";
const accepted=["image/jpeg","image/png","image/webp","image/heic","image/heif"];
export function ProfileAvatar({db,id,name,version=0,compact=false}:{db:SupabaseClient|null;id:string;name:string;version?:number;compact?:boolean}){
 const url=db?.storage.from(bucket).getPublicUrl(path(id)).data.publicUrl;
 const source=url?url+"?v="+version:"";
 const [failed,setFailed]=useState("");
 return <span className={styles.avatar+(compact?" "+styles.compact:"")}>
  {source&&failed!==source?<><span className={styles.initials} aria-hidden="true">{name.trim().slice(0,2).toUpperCase()||"?"}</span><img src={source} alt={"Photo de "+name} loading="lazy" referrerPolicy="no-referrer" onError={()=>setFailed(source)}/></>:<span aria-label={"Avatar de "+name}>{name.trim().slice(0,2).toUpperCase()||"?"}</span>}
 </span>;
}
async function imageFile(file:File){
 const heic=/\.hei[cf]$/i.test(file.name)||/image\/hei[cf]/i.test(file.type);
 if(!accepted.includes(file.type)&&!heic&&!/\.(jpe?g|png|webp)$/i.test(file.name))throw Error("Choisis une photo JPEG, PNG, WebP ou HEIC.");
 if(file.size>20*1024*1024)throw Error("Photo trop volumineuse : 20 Mo maximum.");
 let bitmap:ImageBitmap|null=null;let source:CanvasImageSource;let width:number,height:number;let url="";
 try{
  try{bitmap=await createImageBitmap(file);source=bitmap;width=bitmap.width;height=bitmap.height;}
  catch{url=URL.createObjectURL(file);const img=new Image();img.src=url;try{await img.decode();}catch{throw Error(heic?"Ce navigateur ne peut pas lire cette photo HEIC. Exporte-la en JPEG depuis Photos ou choisis un JPEG.":"Impossible de décoder cette image. Essaie une autre photo.");}source=img;width=img.naturalWidth;height=img.naturalHeight;}
  if(!width||!height||width*height>100_000_000)throw Error("Dimensions de la photo trop importantes.");
  const canvas=document.createElement("canvas");canvas.width=512;canvas.height=512;
  const context=canvas.getContext("2d");if(!context)throw Error("Conversion de l’image indisponible.");
  const side=Math.min(width,height);context.fillStyle="#F7F5EE";context.fillRect(0,0,512,512);context.drawImage(source,(width-side)/2,(height-side)/2,side,side,0,0,512,512);
  for(const type of ["image/webp","image/jpeg"]){for(const quality of [.82,.65,.45]){const blob=await new Promise<Blob|null>(r=>canvas.toBlob(r,type,quality));if(blob&&blob.type===type&&blob.size<=512*1024)return blob;}}
  throw Error("Compression impossible à 512 Ko. Essaie une autre photo.");
 }finally{bitmap?.close();if(url)URL.revokeObjectURL(url);}
}
export default function AvatarEditor({db,id,name}:{db:SupabaseClient;id:string;name:string}){
 const [version,setVersion]=useState(0),[busy,setBusy]=useState(false),[notice,setNotice]=useState(""),[error,setError]=useState("");
 const input=useRef<HTMLInputElement>(null);
 async function upload(file:File|null){
  if(!file)return;setNotice("");setError("");
  if(!confirm("Cette photo sera publique sur ton profil auteur. Continuer ?")){if(input.current)input.current.value="";return;}
  setBusy(true);
  try{const image=await imageFile(file);const r=await db.storage.from(bucket).upload(path(id),image,{upsert:true,contentType:image.type,cacheControl:"60"});if(r.error)throw Error(image.type==="image/jpeg"?"Photo JPEG non enregistrée. Vérifie la migration avatars V9.8 et tes autorisations.":"Photo non enregistrée. Vérifie le stockage des avatars V3.3 et tes autorisations.");setVersion(Date.now());setNotice("Photo enregistrée.");}
  catch(e){setError(e instanceof Error?e.message:"Photo non enregistrée.");}finally{setBusy(false);if(input.current)input.current.value="";}
 }
 async function remove(){if(!confirm("Retirer ta photo publique ?"))return;setBusy(true);setNotice("");setError("");try{const r=await db.storage.from(bucket).remove([path(id)]);if(r.error)throw Error("Suppression refusée.");setVersion(Date.now());setNotice("Photo retirée.");}catch(e){setError(e instanceof Error?e.message:"Suppression impossible.");}finally{setBusy(false);}}
 return <section className={styles.editor}><ProfileAvatar db={db} id={id} name={name} version={version}/><div className={styles.controls}><h2>Photo publique</h2><button type="button" className={styles.choose} disabled={busy} onClick={()=>input.current?.click()}>{busy?"Traitement de la photo…":"Changer la photo"}</button><input ref={input} hidden type="file" aria-label="Choisir une photo" accept={accepted.join(",")+",.heic,.heif"} disabled={busy} onChange={e=>void upload(e.target.files?.[0]||null)}/><small>JPEG, PNG, WebP ou HEIC compatible · 20 Mo max.</small><button type="button" disabled={busy} className={styles.remove} onClick={()=>void remove()}>Retirer la photo</button>{notice&&<p role="status">{notice}</p>}{error&&<p role="alert" className={styles.error}>{error}</p>}</div></section>;
}
