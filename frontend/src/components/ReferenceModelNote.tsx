import type {CylinderReference} from '../../../shared/cylinder-reference';
export function ReferenceModelNote({model}:{model:CylinderReference|null}){
 return model?<details className="reference-model-note"><summary>{model.label} · modelo referencial</summary><p>Forma basada en fotografías del informe. Proporciones aproximadas; no es un plano de fabricación.</p><a href={model.sourceUrl} target="_blank" rel="noopener noreferrer">Referencia de Caterpillar ↗</a><a href={model.guideUrl} target="_blank" rel="noopener noreferrer">Guía de partes D8T ↗</a></details>:<span className="journey-schematic">Esquema genérico sin escala · gira para inspeccionar</span>;
}
