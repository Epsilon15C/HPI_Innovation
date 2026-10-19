import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateContent, renderReport, snapshotHash } from '../src/local/domain.js';

export const content = () => ({title:'Evaluación', reportType:'evaluacion', chart:'ninguno', header:{client:'Prueba',model:'X'}, components:[{id:'a',name:'Vástago',observation:'No presenta corrosión ni rayaduras',recommendation:'Revisar',plannedWork:'',completedWork:'',measurements:[{label:'Diámetro',value:null,unit:null,criterion:null}],photos:[]}], conclusions:'Pendiente',notes:''});
test('R05 conserva negación y null; cero explícito es distinto',()=>{ const c=content(); assert.equal(validateContent(c).components[0].measurements[0].value,null); c.components[0].measurements[0].value=0 as any; assert.equal(validateContent(c).components[0].measurements[0].value,0); assert.match(renderReport(c,[],1),/No presenta corrosión ni rayaduras/); });
test('R05 rechaza contenido incompleto y componentes repetidos',()=>{assert.throws(()=>validateContent({}));const c=content();c.components.push(c.components[0]);assert.throws(()=>validateContent(c));});
test('R07 gráfico requiere unidad cuando hay lecturas',()=>{const c=content();c.chart='lecturas';c.components[0].measurements[0].value=12 as any;assert.throws(()=>validateContent(c));});
test('R08 HTML escapa texto y rechaza URLs de imagen no incrustadas',()=>{const c=content();c.notes='<script>alert(1)</script>';const html=renderReport(c,[],2);assert.ok(!html.includes('<script>'));assert.match(html,/&lt;script&gt;/);assert.throws(()=>renderReport(c,[{id:'x',dataUrl:'javascript:alert(1)'}],2));});
test('R08 hash estable ante orden de claves y sensible al contenido',()=>{assert.equal(snapshotHash({a:1,b:2}),snapshotHash({b:2,a:1}));assert.notEqual(snapshotHash({a:1}),snapshotHash({a:2}));});
test('R05 rechaza NaN y nombres de cabecera no textuales',()=>{const c=content();c.components[0].measurements[0].value=NaN as any;assert.throws(()=>validateContent(c));assert.throws(()=>validateContent({...content(),header:{model:{x:1}}}));});
test('Marca HPI: logo incrustado y evidencia ordenada sin alterar borrador',()=>{
 const c=content();c.components[0].photos=[{evidenceId:'x',page:9,caption:'Ultima foto'},{evidenceId:'y',page:1,caption:'Primera foto'}] as any;
 const html=renderReport(c,[{id:'x',dataUrl:'data:image/png;base64,YQ=='},{id:'y',dataUrl:'data:image/png;base64,Yg=='}],1,[],'data:image/png;base64,Yw==');
 assert.match(html,/alt="HPI Manufacturing"/);assert.ok(html.indexOf('Primera foto')<html.indexOf('Ultima foto'));assert.equal(c.components[0].photos[0].page,9);
});
