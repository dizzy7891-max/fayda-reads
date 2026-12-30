import type {Metadata} from "next";
export const metadata:Metadata={robots:{index:false,follow:false}};
import AccountSecurity from "../../components/AccountSecurity";
export default function SecurityPage(){return <AccountSecurity/>;}
