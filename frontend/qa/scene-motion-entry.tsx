import {mountSyntheticSceneQA} from './scene-motion-synthetic';
import '../src/components/assembly-viewer.css';
import '../src/client/client-portal.css';
const host=document.getElementById('root');if(!host)throw Error('Missing synthetic QA root');
mountSyntheticSceneQA(host);