import {Suspense} from "react";
import PublicBook from "../../../components/PublicBook";
async function Content({params}:{params:Promise<{id:string}>}){const {id}=await params;return <PublicBook key={id} id={id}/>;}
export default function Page({params}:{params:Promise<{id:string}>}){return <Suspense fallback={<p>Chargement…</p>}><Content params={params}/></Suspense>;}
