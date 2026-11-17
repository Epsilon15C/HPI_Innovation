import './photo-focus.css';
export function InspectionNotes({observation,recommendation,level=3}:{observation:string;recommendation:string;level?:3|4}){
 const Heading=level===4?'h4':'h3';
 return <section className={'inspection-notes'+(recommendation.trim()?' has-recommendation':'')} aria-label="Observación y recomendación"><div><Heading>Observación</Heading><p>{observation||'Sin observación registrada.'}</p></div>{recommendation.trim()&&<div><Heading>Recomendación</Heading><p>{recommendation}</p></div>}</section>;
}
