import {useEffect} from 'react';
/** QA-only module alias: product Core and its fallback remain real; no Canvas/Three. */
export default function AssemblySceneFocusQA({onError}:{onError:(message:string)=>void}){
 useEffect(()=>{onError('QA DOM: escena sustituida para activar fallback2D, sin WebGL');},[onError]);
 return null;
}
