import type {Metadata} from "next";
export const metadata:Metadata={robots:{index:false,follow:false}};
import AdminConsole from "../../components/AdminConsole";
export default function AdminPage(){return <AdminConsole/>;}
