import {NextResponse} from "next/server";
export async function POST(){return NextResponse.json({error:"Ancienne connexion désactivée. Utilise Supabase Auth."},{status:410});}
