import {Suspense} from "react";
import PublicBook from "../../../components/PublicBook";
import {publicBookSeed,publicMetadata,unavailableMetadata} from "../../../lib/public-server";
type Props={params:Promise<{id:string}>;searchParams:Promise<{rubrique?:string|string[]}>};
async function Content({params,searchParams}:Props){
 const [{id},{rubrique}]=await Promise.all([params,searchParams]);
 const section=typeof rubrique==="string"?rubrique:"";
 return <PublicBook key={id+":"+section} id={id} initialSection={section} initialData={await publicBookSeed(id)}/>;
}
export default function Page(props:Props){return <Suspense fallback={<p>Chargement…</p>}><Content {...props}/></Suspense>;}

export async function generateMetadata({params}:Props){const {id}=await params;const r=await publicBookSeed(id);const b=r?.rows[0];return b?publicMetadata(b.edition.book_title||b.collection,[b.author,b.collection,"Patrimoine de la Fayḍa"].join(" · "),"/ouvrage/"+encodeURIComponent(id)):unavailableMetadata;}
