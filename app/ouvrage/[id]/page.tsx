import {Suspense} from "react";
import PublicBook from "../../../components/PublicBook";
type Props={params:Promise<{id:string}>;searchParams:Promise<{rubrique?:string|string[]}>};
async function Content({params,searchParams}:Props){
 const [{id},{rubrique}]=await Promise.all([params,searchParams]);
 const section=typeof rubrique==="string"?rubrique:"";
 return <PublicBook key={id+":"+section} id={id} initialSection={section}/>;
}
export default function Page(props:Props){return <Suspense fallback={<p>Chargement…</p>}><Content {...props}/></Suspense>;}
