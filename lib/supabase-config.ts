// NEXT_PUBLIC variables are embedded by Next.js. Never put a secret key here.
export function validateSupabaseConfig(rawUrl?:string,rawKey?:string){
 const url=rawUrl?.trim(),key=rawKey?.trim();
 if(!url||!key)return null;
 try{
  const parsed=new URL(url);
  if(!["http:","https:"].includes(parsed.protocol)||!parsed.hostname||parsed.username||parsed.password||parsed.search||parsed.hash||/ton-projet|votre-projet|your-project/i.test(parsed.hostname))return null;
  if(/^(ta_cle|votre_cle|your_key|sb_secret_)/i.test(key))return null;
  // Reject a legacy service-role JWT if accidentally supplied.
  const pieces=key.split(".");
  if(pieces.length===3){const claims=JSON.parse(atob(pieces[1].replace(/-/g,"+").replace(/_/g,"/")));if(claims.role==="service_role")return null;}
  return {url,key};
 }catch{return null;}
}
export const supabaseConfig=validateSupabaseConfig(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
export const configured=Boolean(supabaseConfig);
export const configurationMessage="Supabase non configuré. Renseigne NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY dans .env.local, puis redémarre Next.js.";
