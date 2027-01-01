import type {SupabaseClient} from "@supabase/supabase-js";
export const evidenceBucket="fayda-report-evidence-v133";
export async function compressEvidence(file:File):Promise<Blob>{
 if(!["image/jpeg","image/png","image/webp"].includes(file.type)||file.size>10_000_000)throw new Error("Choisis une image JPEG, PNG ou WebP de 10 Mo maximum.");
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;try{await img.decode();}catch{throw new Error("Photo illisible.");}
  if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>60_000_000)throw new Error("Image trop grande.");
  const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
  if(!ctx)throw new Error("Compression indisponible.");
  let scale=Math.min(1,1800/Math.max(img.naturalWidth,img.naturalHeight));
  for(let i=0;i<5;i++){
   canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
   ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
   const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,"image/jpeg",.85-i*.05));
   if(blob?.type==="image/jpeg"&&blob.size<=800000)return blob;
   scale*=.85;
  }
  throw new Error("Impossible de compresser cette photo. Recadre la page et réessaie.");
 }finally{URL.revokeObjectURL(url);}
}
export async function uploadEvidence(db:SupabaseClient,id:string,photo:Blob){
 return db.storage.from(evidenceBucket).upload(id+".jpg",photo,{contentType:"image/jpeg",upsert:false,cacheControl:"0"});
}
