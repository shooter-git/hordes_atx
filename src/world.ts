import type { Zilker } from './zilker'
import type { Meet } from './seamStreets'
import type { StreetPaint } from './streetPaint'
export type Point=[number,number]
export type Building={id:string,p:Point[],h:number,landmark?:string}
export type Road={p:Point[],w:number,name?:string,bridge?:number,foot?:boolean,meet?:Meet,paint?:StreetPaint,measured?:{was:Point[],before:number,p:Point[],w:number},cut?:number}
export type World={buildings:Building[],roads:Road[],water:Point[][],boundary?:Point[],creeks?:Point[][],parks?:Point[][],trees?:Point[],sidewalks?:Road[],terrain:{x:number,z:number,step:number,cols:number,rows:number,heights:number[]},zilker?:Zilker}
export const heroes=['capitol','ut','bullock','jail','garage','block185','frost','waterline','sixth','independent','austonian'] as const
