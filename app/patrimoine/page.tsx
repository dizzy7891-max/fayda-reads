import PublishedHeritage from "../../components/PublishedHeritage";
import {redirect} from "next/navigation";
import {Suspense} from "react";
async function Heritage({searchParams}:{searchParams:Promise<{oeuvre?:string|string[]}>}){
 const {oeuvre}=await searchParams;
 if(typeof oeuvre!=="string"||!oeuvre)redirect("/catalogue?type=valide");
 return <PublishedHeritage key={oeuvre}/>;
}
export default function PatrimoinePage({searchParams}:{searchParams:Promise<{oeuvre?:string|string[]}>}){
 return <Suspense fallback={<p>Chargement…</p>}><Heritage searchParams={searchParams}/></Suspense>;
}
