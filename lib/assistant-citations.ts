export type CitationRef={workId:string;passageId:string};
export function validRefs(v:unknown):v is CitationRef[]{
 return Array.isArray(v)&&v.length>0&&v.length<=5&&v.every(x=>x&&typeof x==="object"&&typeof x.workId==="string"&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x.workId)&&typeof x.passageId==="string"&&x.passageId.length>0&&x.passageId.length<=150);
}
export function validateAnswer(raw:string,n:number):{summary:string;citations:number[]}|null{
 try{const r=JSON.parse(raw);if(!r||typeof r.summary!=="string"||!r.summary.trim()||r.summary.length>1600||!Array.isArray(r.citations)||!r.citations.length||r.citations.length>n||r.citations.some((x:unknown)=>typeof x!=="number"||!Number.isInteger(x)||x<1||x>n))return null;
 return {summary:r.summary.trim(),citations:[...new Set<number>(r.citations)]};}catch{return null;}
}
