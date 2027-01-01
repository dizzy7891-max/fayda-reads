import {Suspense} from "react";
import MyHeritageReports from "../../components/MyHeritageReports";
export const metadata={title:"Mes signalements",robots:{index:false,follow:false}};
export default function Page(){return <Suspense fallback={<main aria-busy="true"/>}><MyHeritageReports/></Suspense>;}
