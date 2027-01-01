import {Suspense} from "react";
import {notFound} from "next/navigation";
import PublishedHeritage from "../../../components/PublishedHeritage";
import {publicTextSeed,textMetadata} from "../../../lib/public-server";
type Props={params:Promise<{id:string}>};
async function Text({params}:Props){
 const {id}=await params;const r=await publicTextSeed(id);
 if(r.status==="missing")notFound();
 return <PublishedHeritage key={id} routeId={id} initialEntry={r.status==="ok"?r.entry:undefined}/>;
}
export default function Page(props:Props){return <Suspense fallback={<main aria-busy="true"><h1>FaydaReads</h1></main>}><Text {...props}/></Suspense>;}
export async function generateMetadata({params}:Props){return textMetadata((await params).id);}
