import FaydaHome from "../../components/FaydaHome";
import {Suspense} from "react";
import {publicCatalogueSeed,publicMetadata} from "../../lib/public-server";
export const metadata=publicMetadata("Catalogue","Découvrir le patrimoine, ses archives et les publications des condisciples.","/catalogue");
async function Catalogue({searchParams}:{searchParams:Promise<{type?:string|string[]}>}){
 const [{type},seed]=await Promise.all([searchParams,publicCatalogueSeed(60)]);
 return <FaydaHome key={typeof type==="string"?type:"all"} initialPage="discover" seed={seed} initialType={typeof type==="string"?type:undefined}/>;
}
export default function CataloguePage({searchParams}:{searchParams:Promise<{type?:string|string[]}>}){
 return <Suspense fallback={<main aria-busy="true"><h1>Catalogue FaydaReads</h1></main>}><Catalogue searchParams={searchParams}/></Suspense>;
}
