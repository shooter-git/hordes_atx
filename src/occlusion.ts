import { BlendFunction, Effect, EffectAttribute } from 'postprocessing'
import { Uniform, type PerspectiveCamera } from 'three'

// Screen-space contact shading for the floating-point presets. The last
// pass already runs FXAA and the tone curve. Read scene depth in that pass,
// with no normal buffer or second draw of the city. Use the live projection
// to retain a fixed world radius at different FOVs and zoom settings.
export function streetOcclusion(camera: PerspectiveCamera) {
  const source = `
 uniform mat4 viewLens;
 vec3 cameraPoint(vec2 st, float depthSample) {
   float z=-getViewZ(depthSample);
   vec2 slope=(2.0*st-1.0)/vec2(viewLens[0][0],viewLens[1][1]);
   return vec3(slope*z,-z);
 }
 void mainImage(const in vec4 inputColor,const in vec2 uv,const in float depth,out vec4 outputColor) {
   vec3 origin=cameraPoint(uv,depth);
   vec3 dx=dFdx(origin),dy=dFdy(origin);
   float distanceToEye=-origin.z;
   outputColor=inputColor;
   if(distanceToEye>135.0||distanceToEye<.11)return;
   vec3 face=cross(dx,dy);
   face*=inversesqrt(max(1e-18,dot(face,face)));
   float radius=clamp(distanceToEye*.13,.065,1.45);
   float pixel=2.*distanceToEye*texelSize.y/viewLens[1][1];
   float bias=max(.003*radius,.11*pixel);
   float reach=clamp(radius/pixel,2.,34.);
   float weight=0.;
   // Half-turn pairs at six azimuths. Integrate the cosine above the
   // tangent plane and suppress silhouettes beyond the sample radius.
   // Rotate the kernel independently at each pixel. Fixed offsets
   // otherwise cast false parallel shadows in front of narrow chair legs.
   float phaseNoise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
   float turn=3.14159*phaseNoise;
   vec2 axis=vec2(cos(turn),sin(turn));
   for(int i=0;i<6;i++) {
     float phase=(float(i)+.5)/6.;
     float scale=1.+reach*phase*phase*.8;
     vec2 delta=axis*scale*texelSize;
     for(int k=-1;k<=1;k+=2){
       vec2 st=clamp(uv+delta*float(k),.5*texelSize,1.-.5*texelSize);
       vec3 offset=cameraPoint(st,readDepth(st))-origin;
       float rr=dot(offset,offset);
       float visible=max(0.,(dot(face,offset)-bias)*inversesqrt(rr+.000002)-.055);
       weight+=visible*max(0.,1.-rr/(radius*radius));
     }
     axis=mat2(.3623578,.9320391,-.9320391,.3623578)*axis;
   }
   float fade=1.-smoothstep(45.,135.,distanceToEye);
   float edge=1.-smoothstep(5.,22.,max(abs(dx.z),abs(dy.z))/pixel);
   float lights=1.-.85*smoothstep(.5,1.25,max(inputColor.r,max(inputColor.g,inputColor.b)));
   float shade=min(.52,weight*.158)*fade*edge*lights;
   outputColor.rgb*=1.-vec3(1.,.971,.912)*shade;
 }
 `
  return new Effect('StreetOcclusion', source, {
    attributes: EffectAttribute.DEPTH,
    blendFunction: BlendFunction.NORMAL,
    uniforms: new Map([['viewLens', new Uniform(camera.projectionMatrix)]]),
  })
}
