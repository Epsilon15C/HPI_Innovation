/** Viewport coordinates for the date popover. No document/report values are changed. */
export function calendarPosition(anchor:{left:number;top:number;bottom:number},viewport:{width:number;height:number},height:number){
 const gap=8,width=Math.min(292,Math.max(0,viewport.width-gap*2));
 const below=viewport.height-anchor.bottom-gap*2,above=anchor.top-gap*2;
 const useAbove=height>below&&above>below;
 const maxHeight=Math.max(0,Math.min(height,useAbove?above:below,viewport.height-gap*2));
 return {left:Math.max(gap,Math.min(anchor.left,viewport.width-width-gap)),top:Math.max(gap,Math.min(useAbove?anchor.top-gap-maxHeight:anchor.bottom+gap,viewport.height-maxHeight-gap)),width,maxHeight};
}
export const previewPageWidth=594.96*4/3;
export function wheelPreviewZoom(current:number,delta:number){
 return delta===0?current:Math.min(200,Math.max(25,Math.round(current)+(delta<0?10:-10)));
}
