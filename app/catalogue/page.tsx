import FaydaHome from "../../components/FaydaHome";
import {Suspense} from "react";
async function Catalogue({searchParams}:{searchParams:Promise<{type?:string|string[]}>}){
 const {type}=await searchParams;
 return <FaydaHome key={typeof type==="string"?type:"all"} initialPage="discover"/>;
}
export default function CataloguePage({searchParams}:{searchParams:Promise<{type?:string|string[]}>}){
 return <Suspense fallback={<p>Chargement du catalogue…</p>}><Catalogue searchParams={searchParams}/></Suspense>;
}
