import {createRoot} from 'react-dom/client';
import Core from '../src/components/AssemblyViewerCore';
import type {Evaluation} from '../src/types/hpi';
import '../src/client/client-portal.css';
import './assembly-session.css';

const report:Evaluation={
 id:'qa-focus-fixture',ev:'QA',ot:'QA-FOCO',documentCode:'QA-FOCO',cliente:'Fixture DOM',fecha:'2026-10-28',
 atencion:'',referencia:'',guia:'',descripcion:'',modelo:'',marca:'',aplicacion:'',serie:'',parte:'',horas:'',
 tipoCilindro:'Cilindro hidráulico simple',numeroEtapas:1,maquinaDescripcion:'',maquinaModelo:'',maquinaMarca:'',maquinaSerie:'',horometro:'',
 estado:'Borrador',revision:1,recepcionFoto:null,repuestos:[],trabajos:[],conclusiones:[],
 componentesEvaluados:[{id:'qa-camisa',tipo:'Camisa',categoria:'Principales',fotos:[],comentario:'Texto sintético para verificar navegación de foco.',recomendacion:'Sin diagnóstico; fixture de interfaz.'}],
};
const host=document.getElementById('root');if(!host)throw Error('Falta raíz de QA');
createRoot(host).render(<main className="qa-session"><header className="qa-controls"><h1>QA DOM · navegación de foco</h1><p>Componente y estilos reales. Datos sintéticos. Escena 3D sustituida sólo en este bundle para activar el fallback 2D; no se prueba WebGL, informes guardados o producción.</p></header><div className="client-assembly assembly-embedded"><Core current={report} embedded presentation="client" assetBase="/original-assets/" onClose={()=>{}} renderDetail={()=>null}/></div></main>);
