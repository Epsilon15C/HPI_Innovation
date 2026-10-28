/** Move keyboard navigation with the visual destination, without a second scroll. */
type InspectionFocusTarget=Pick<HTMLElement,'focus'|'scrollIntoView'>;
export function focusInspectionTarget(target:InspectionFocusTarget|null,reducedMotion:boolean){
 if(!target)return;
 target.focus({preventScroll:true});
 target.scrollIntoView({behavior:reducedMotion?'auto':'smooth',block:'start'});
}
