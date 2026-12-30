// Display-only metadata. Never writes to the corpus or modifies the Arabic verses.
// A numeric range in a title is treated as a partial selection, not proof of completeness.
export function editorialDisplay(rawTitle:string,author?:string|null){
 const original=rawTitle.trim();
 const range=original.match(/\s*\(\s*(\d+)\s*[-–—]\s*(\d+)\s*\)\s*$/u);
 const base=range?original.slice(0,range.index).trim():original;
 const normalized=base.normalize("NFD").replace(/\p{M}/gu,"").replace(/ـ/g,"").trim();
 const ruh=normalized==="روح الادب";
 const start=range?Number(range[1]):null,end=range?Number(range[2]):null;
 const excerpt=start!==null&&end!==null&&start>0&&end>=start;
 return {
  title:ruh?"Rûḥ al-Adab":excerpt?base:original,
  arabic:ruh||/\p{Script=Arabic}/u.test(base)?(excerpt||ruh?base:original):undefined,
  latin:ruh?"Rûḥ al-Adab":undefined,
  excerpt:excerpt?{start,end}:undefined,
  author:author?.trim().replace(/^Cheikh Ibrahima Niass \(RTA$/u,"Cheikh Ibrahima Niass (RTA)")||undefined
 };
}
