import {useEffect} from 'react';import {useFrame,useThree} from '@react-three/fiber';
import {advancePreview} from '../../../shared/inspection-mechanics';
import type {SceneStudy} from './MechanicsControls';
export function StudyClock({study,active,reduced}:{study:SceneStudy;active:boolean;reduced:boolean}){
 const {invalidate}=useThree();
 useEffect(()=>{if(!active||reduced||document.hidden){study.onStop();}invalidate();},[study.revision,active,reduced,invalidate,study.onStop]);
 useEffect(()=>()=>study.onStop(),[study.onStop]);
 useFrame((_,delta)=>{const current=study.playback.current;if(!current.playing)return;const next=advancePreview(current,Math.min(delta,.05),active&&!reduced&&!document.hidden);Object.assign(current,next);study.onProgress(next.progress);if(!next.playing)study.onStop();invalidate();},-4);return null;
}
