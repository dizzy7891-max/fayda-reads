"use client";
import {useRef} from "react";
import {richParts,surroundText} from "../lib/upgrade";
import styles from "./CommunityHub.module.css";
export function RichChapter({text}:{text:string}){return <>{text.split("\n").map((line,i,lines)=><span key={i}>{richParts(line).map((p,j)=>p.kind==="bold"?<strong key={j}>{p.text}</strong>:p.kind==="italic"?<em key={j}>{p.text}</em>:<span key={j}>{p.text}</span>)}{i<lines.length-1?"\n":""}</span>)}</>;}
export default function ChapterEditor({index,text,language,onChange}:{index:number;text:string;language:string;onChange:(s:string)=>void}){
 const ref=useRef<HTMLTextAreaElement>(null);
 function format(a:string,b:string){const el=ref.current;if(!el)return;const m=surroundText(text,el.selectionStart,el.selectionEnd,a,b);if(m.text.length>30000)return;onChange(m.text);requestAnimationFrame(()=>{el.focus();el.setSelectionRange(m.start,m.end);});}
 return <><div className={styles.filters}><button type="button" onClick={()=>format("**","**")}>Gras</button><button type="button" onClick={()=>format("*","*")}>Italique</button><button type="button" onClick={()=>format("\n\n","")}>Paragraphe</button></div><label>Texte du chapitre {index+1}<textarea ref={ref} rows={7} dir={language==="ar"?"rtl":"auto"} maxLength={30000} value={text} onChange={e=>onChange(e.target.value)}/></label><details className={styles.livePreview}><summary>Aperçu de la mise en forme</summary><div lang={language} dir={language==="ar"?"rtl":"auto"} style={{whiteSpace:"pre-wrap",overflowWrap:"anywhere"}}><RichChapter text={text}/></div></details></>;
}
