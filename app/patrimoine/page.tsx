import PublishedHeritage from "../../components/PublishedHeritage";
import {redirect} from "next/navigation";
import {Suspense} from "react";
import {publicTextSeed,textMetadata,unavailableMetadata} from "../../lib/public-server";
async function Heritage({searchParams}:{searchParams:Promise<{oeuvre?:string|string[]}>}){
 const {oeuvre}=await searchParams;
 if(typeof oeuvre!=="string"||!oeuvre)redirect("/catalogue?type=valide");
 const r=await publicTextSeed(oeuvre);return <PublishedHeritage key={oeuvre} initialEntry={r.status==="ok"?r.entry:undefined}/>;
}
export default function PatrimoinePage({searchParams}:{searchParams:Promise<{oeuvre?:string|string[]}>}){
 return <Suspense fallback={<p>Chargement…</p>}><Heritage searchParams={searchParams}/></Suspense>;
}

export async function generateMetadata({searchParams}:{searchParams:Promise<{oeuvre?:string|string[]}>}){const {oeuvre}=await searchParams;return typeof oeuvre==="string"?textMetadata(oeuvre):unavailableMetadata;}
