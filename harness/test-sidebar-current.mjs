// Scoped SSR/React-element tests; no browser, app bundle, DB or model.
import ts from 'typescript';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {readFile,writeFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';

const src=await readFile('/qa-in/Sidebar.tsx','utf8');
const compiled=ts.transpileModule(src,{fileName:'Sidebar.tsx',reportDiagnostics:true,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.React,strict:true}});
const errors=(compiled.diagnostics||[]).filter(d=>d.category===ts.DiagnosticCategory.Error);
if(errors.length)throw Error('Sidebar JSX has syntax diagnostics');
const target='/app/.hpi-sidebar-current-qa.mjs';await writeFile(target,compiled.outputText);
const {Sidebar,navigationItems}=await import(pathToFileURL(target).href);
function props(active,onNavigate=()=>{},open=true){return {active,onNavigate,open};}
function buttons(p){const html=renderToStaticMarkup(React.createElement(Sidebar,p));return [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)].map(([,attributes,content])=>({current:/\baria-current="page"/.test(attributes),label:content.replace(/<[^>]*>/g,'').trim()}));}
function current(p){return buttons(p).filter(button=>button.current).map(button=>button.label);}

test('R183 cada página del menú comunica una única página actual con su etiqueta',()=>{
 for(const item of navigationItems){const rendered=buttons(props(item.id));assert.equal(rendered.length,navigationItems.length);assert.deepEqual(rendered.filter(button=>button.current).map(button=>button.label),[item.label]);}
});

test('R183 formulario no marca una página del menú por suposición',()=>{
 assert.deepEqual(current(props('formulario')),[]);
});

test('R183 la solicitud de navegar conserva el indicador hasta que cambia active',()=>{
 const requested=[];const initial=props('inicio',id=>requested.push(id));
 const tree=Sidebar(initial);const nav=React.Children.toArray(tree.props.children).find(child=>React.isValidElement(child)&&child.type==='nav');
 const choice=React.Children.toArray(nav.props.children).find(child=>child.key.includes('documentos'));
 choice.props.onClick();assert.deepEqual(requested,['documentos']);
 assert.deepEqual(current(initial),['Resumen']); // pending or cancelled by parent
 assert.deepEqual(current(props('documentos')),['Informes guardados']);
 assert.deepEqual(current(props('inicio',()=>{},false)),['Resumen']); // props, not visibility, own identity
});
