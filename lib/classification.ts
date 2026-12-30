export type ClassificationRow={id:string;source_id:string;title:string;author:string;collection:string;status:string;book_id:string|null;updated_at:string};
export type ClassificationChoice={row:ClassificationRow;position:string;reference:string};
export type ClassificationBook={id:string;author:string;collection:string};
export function compatible(row:ClassificationRow,book:ClassificationBook){return row.status==="draft"&&!row.book_id&&row.author===book.author&&["Non classé",book.collection].includes(row.collection);}
export function validateClassification(choices:ClassificationChoice[],book:ClassificationBook,occupied:Set<number>){
 if(!choices.length||choices.length>20)throw Error("Choisis entre 1 et 20 brouillons.");
 const ids=new Set<string>(),positions=new Set<number>();
 return choices.map(({row,position,reference})=>{
  if(!compatible(row,book))throw Error("Attribution, recueil ou état incompatible : "+row.source_id);
  const pos=Number(position),ref=reference.trim();
  if(ids.has(row.id)||!/^\d+$/.test(position.trim())||!Number.isInteger(pos)||pos<1||pos>1000000||positions.has(pos)||occupied.has(pos))throw Error("Position invalide ou occupée : "+row.source_id);
  if(!ref||ref.length>1000)throw Error("Référence de source obligatoire : "+row.source_id);
  ids.add(row.id);positions.add(pos);
  return {corpus_id:row.id,position:pos,reference:ref,expected_updated_at:row.updated_at};
 });
}
