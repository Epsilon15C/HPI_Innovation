import Core,{type AssemblyViewerProps} from './AssemblyViewerCore';
import {PhotoInspection} from './PhotoInspection';
export default function AssemblyViewer(props:AssemblyViewerProps){return <Core {...props} renderDetail={detail=><PhotoInspection key={detail.detailKey} photo={detail.photo} initialRecipe={detail.initialRecipe} onRemember={detail.onRemember} onClose={detail.onClose}/>}/>;}
