import {NextResponse} from "next/server";
export async function POST(){return NextResponse.json({error:"Génération automatique désactivée. La validation éditoriale exige une relecture humaine."},{status:410});}
