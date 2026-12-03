/** Presentation-only measurements; no interaction or simulation coordinates change. */
export const lockFace={rise:4,angle:-.035,scaleX:1.02,scaleY:.59,x:-78,y:-11,w:156,h:96,handleSplit:.34,handleProjection:.60,handleShear:-.18} as const
export const marbleTopNativeFraction=76/648
export const marbleDepthReduction=.25
/** Compress only the visible marble top plane, keeping its front seam fixed. */
export function marbleCapGeometry(y:number,h:number){
 const depth=h*marbleTopNativeFraction,trim=depth*marbleDepthReduction
 return {depth,trim,top:y+trim,front:y+depth,visibleDepth:depth-trim}
}
