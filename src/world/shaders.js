// Shared idea: every shader can ask "is this pixel inside one of the lenses?"
export const lensGLSL = `
uniform vec2 uLensC[2];uniform vec4 uLensM[2];
float lensNorm(int i,vec2 ndc){vec2 d=ndc-(i==0?uLensC[0]:uLensC[1]);vec4 m=i==0?uLensM[0]:uLensM[1];vec2 q=vec2(m.x*d.x+m.y*d.y,m.z*d.x+m.w*d.y);q.x/=1.+.05*clamp(q.y,-1.,1.);return pow(pow(abs(q.x),3.4)+pow(abs(q.y),3.4),1./3.4);}
float lensField(vec2 ndc){return min(lensNorm(0,ndc),lensNorm(1,ndc));}
vec2 lensCentre(vec2 ndc){return lensNorm(0,ndc)<lensNorm(1,ndc)?uLensC[0]:uLensC[1];}`;

export const backdrop = {
  vertexShader:`varying vec2 vNdc;void main(){vNdc=position.xy;gl_Position=vec4(position.xy,.9999,1.);}`,
  fragmentShader:`varying vec2 vNdc;uniform vec3 uFrom,uTo,uLamp;uniform float uNight,uP,uAspect,uShadow,uTime;${lensGLSL}
  float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){
    float field=lensField(vNdc);
    // The next world opens inside the lenses, then bursts past the frame.
    float k=uP<.4?smoothstep(0.,.4,uP)*1.0:1.+pow((uP-.4)/.6,2.6)*46.;
    float inside=uP<=0.?0.:(uP>=1.?1.:1.-smoothstep(k-.02,k+.004*k,field));
    vec3 c=mix(uFrom,uTo,inside);
    float light=1.-dot(vNdc*vec2(.55,.75)-vec2(-.16,.26),vNdc*vec2(.55,.75)-vec2(-.16,.26));
    c*=mix(.9,1.045,clamp(light,0.,1.));
    float s=lensField(vNdc+vec2(-.035,.075*uAspect*.6));
    float ring=smoothstep(1.34,1.06,s)*smoothstep(.80,.98,s);float caustic=smoothstep(.95,.2,s);
    c*=1.-ring*.2*uShadow;c+=c*caustic*.12*uShadow;
    // At night the glasses are the lamp: their light pools on the world behind them.
    if(uNight>0.){float far=field*.42;c+=uLamp*uNight*(.5/(1.+far*far*1.9)/(1.+far*far*.5))*(1.-smoothstep(.75,1.,inside)*step(uP,.999)*.6);}
    c+=(hash(gl_FragCoord.xy+fract(uTime))-.5)*mix(.012,.003,uNight);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`
};

const project = `varying vec2 vUv;varying vec2 vNdc;`;
const blurSample = `
float grain(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec4 blurred(sampler2D t,vec2 uv,float b,float ratio){
  if(b<.05)return texture2D(t,uv,-.75);
  float radius=exp2(b)*1.35/2048.*min(1.,b),l=max(0.,b-1.9),turn=grain(gl_FragCoord.xy)*6.2831;vec4 c=vec4(0.);float w=0.;
  for(int i=0;i<30;i++){float f=(float(i)+.5)/30.,a=float(i)*2.39996+turn,k=exp(-2.2*f);vec4 s=textureLod(t,uv+vec2(cos(a),sin(a)/ratio)*sqrt(f)*radius,l);c.rgb+=s.rgb*s.a*k;c.a+=s.a*k;w+=k;}
  return vec4(c.rgb/max(c.a,.0001),c.a/w);}`;

// Type and portrait: soft everywhere except where a lens passes over.
export const focusShader = {
  vertexShader:`${project}varying vec3 vWorld;void main(){vUv=uv;vec3 p=position;vWorld=(modelMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);vNdc=gl_Position.xy/gl_Position.w;}`,
  fragmentShader:`${project}uniform sampler2D uMap;uniform float uBlur,uAlpha,uRatio,uUseColor,uLens,uMagnify;uniform vec3 uColor;uniform vec2 uScreenToUv;uniform sampler2D uBust;uniform mat4 uBustInverse;uniform sampler2D uWorn;uniform float uBehind,uBustBlur,uWear;varying vec3 vWorld;${lensGLSL}${blurSample}
  void main(){
    float f=lensField(vNdc);float inLens=(1.-smoothstep(.93,.99,f))*uLens;
    vec2 uv=vUv;if(uMagnify>0.)uv=mix(uv,uv-(vNdc-lensCentre(vNdc))*uScreenToUv*uMagnify,inLens);
    vec4 t=mix(blurred(uMap,uv,uBlur,uRatio),texture2D(uMap,uv,-.75),inLens);
    if(uWear>0.)t=mix(t,texture2D(uWorn,uv,-.75),uWear);
    vec3 c=mix(t.rgb,uColor,uUseColor);float a=t.a*uAlpha;
    // The part of the name behind him: follow the eye to the portrait and use its own soft edge.
    if(uBehind>.5){vec3 eye=(uBustInverse*vec4(cameraPosition,1.)).xyz,ray=(uBustInverse*vec4(vWorld,1.)).xyz-eye;vec2 b=(eye+ray*((.024-eye.z)/ray.z)).xy+.5;
      if(b.x<0.||b.x>1.||b.y<0.||b.y>1.)discard;a*=mix(blurred(uBust,b,uBustBlur,1.).a,texture2D(uBust,b).a,inLens);}
    if(a<.012)discard;
    gl_FragColor=vec4(c,a);
    #include <colorspace_fragment>
  }`
};

export const projectShader = {
  vertexShader:`varying vec2 vUv;uniform float uBend,uWave,uTime;void main(){vUv=uv;vec3 p=position;p.z-=p.x*p.x*uBend;p.z+=sin(p.x*2.+uTime*1.4)*uWave;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec2 vUv;uniform sampler2D uMap;uniform float uAspect,uPlane,uAlpha,uHover;
  void main(){vec2 q=vUv-.5;vec2 e=abs(q)*vec2(uPlane,1.);vec2 b=vec2(uPlane,1.)*.5-.055;vec2 d=max(e-b,0.);float r=pow(pow(d.x,3.)+pow(d.y,3.),1./3.)-.055;float edge=1.-smoothstep(-.003,.002,r);
    vec2 u=q*(1.-.045*uHover);if(uAspect>uPlane)u.x*=uPlane/uAspect;else u.y*=uAspect/uPlane;
    vec3 c=texture2D(uMap,u+.5,-.5).rgb;float a=edge*uAlpha;if(a<.01)discard;gl_FragColor=vec4(c,a);
    #include <colorspace_fragment>
  }`
};
