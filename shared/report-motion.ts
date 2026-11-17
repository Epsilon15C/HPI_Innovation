export function motionEase(elapsed:number,duration:number,reduced=false){
 if(reduced||!Number.isFinite(elapsed)||!Number.isFinite(duration)||duration<=0)return 1;
 const progress=Math.max(0,Math.min(1,elapsed/duration));return 1-Math.pow(1-progress,3);
}
export function motionBlend(delta:number,reduced=false){
 if(reduced||!Number.isFinite(delta))return 1;
 return 1-Math.exp(-12*Math.max(0,delta));
}

/** Short navigation flight, shared by worker and client; explicit intro is separate. */
export function sceneTransitionPolicy({first,reduced,active,hidden}:{first:boolean;reduced:boolean;active:boolean;hidden:boolean}){
 return {animate:!first&&!reduced&&active&&!hidden,duration:260};
}
