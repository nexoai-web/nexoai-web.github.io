const common = `
uniform float clock;
uniform vec3 zenith,horizon,sunDir,lightTint;
uniform float night,aurora,storm,space;
float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float noise2(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);}
float fbm(vec2 p){float a=.5,r=0.;for(int i=0;i<5;i++){r+=noise2(p)*a;p=mat2(1.7,-1.2,1.2,1.7)*p;a*=.5;}return r;}
vec3 sky(vec3 d){
 float y=clamp(d.y,0.,1.),mu=max(dot(d,sunDir),0.);
 vec3 extinction=exp(-vec3(.11,.23,.49)/(y+.08));
 vec3 col=mix(zenith,horizon,exp(-4.*y))+.16*(1.-night)*(1.-extinction)*(1.+mu*mu);
 float mie=.09/pow(max(.01,1.82-1.8*mu),1.5);
 vec2 p=d.xz/(abs(d.y)+.18);
 if(night>.1){
 float band=exp(-abs(d.x+.34*d.y-.25)*6.);
 col+=vec3(.21,.115,.39)*band*pow(fbm(p*2.7),2.)*(1.+space);
 vec2 grid=vec2(atan(d.x,d.z)*123.505,d.y*123.505);
 float lum=hash(floor(grid));
 vec2 diff=fract(grid)-.5;
 col+=smoothstep(.979,1.,lum)*exp(-19.*dot(diff,diff))*1.9;
 }
 if(aurora>.5){
 float u=d.x+.44*d.z;
 for(int i=0;i<3;i++){
  float h=float(i);
  float q=u*3.1+h*4.05+clock*.065;
  float edge=.13+.072*h+.055*sin(q*2.2)+.034*sin(q*4.3)+.014*sin(q*7.+d.z*3.);
  float a=d.y-edge;
  float strands=noise2(vec2(u*211.+a*13.,h+clock*.14))*.52+noise2(vec2(q*15.,h))*.48;
  float intensity=smoothstep(-.012,.013,a)*exp(-max(0.,a)*13.)*(.065+.73*strands*strands);
  col+=mix(vec3(.012,.98,.59),vec3(.43,.11,.99),smoothstep(.01,.16,a))*intensity;
 }
 }
 float rad=length(d-sunDir);
 col+=lightTint*(.011*mie+.11*exp(-16.*rad));
 if(rad<.059){
   float sea=fbm((d.xy-sunDir.xy)*69.);
   float level=night>.5?mix(.46,1.58,smoothstep(.22,.67,sea)):5.;
   col=mix(col,lightTint*level,1.-smoothstep(.054,.059,rad));
 }
 if(space<.5){
 float cloud=fbm(p*1.6+clock*.009);col=mix(col,horizon*.7,smoothstep(.55,.88,cloud)*(.42+storm*.5)*smoothstep(.0,.15,y));
 float ray=0.;for(int i=0;i<7;i++)ray+=smoothstep(.48,.75,noise2(mix(p,sunDir.xz/(sunDir.y+.18),float(i)*.115)*6.));
 col+=lightTint*ray*.014*pow(mu,7.);
 }
 return col;
}
`;
const skyVS =
  "varying vec3 pos;void main(){pos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
const skyFS =
  common +
  `varying vec3 pos;void main(){gl_FragColor=vec4(sky(normalize(pos)),1.);}`;
const oceanVS = `uniform float clock,ice,storm;varying vec3 pos;varying float bank;
attribute float shore;
void main(){pos=position;bank=shore;pos.y+=(1.-ice)*(.046+.13*storm)*(sin(pos.x*2.+clock)+cos(pos.z*3.+clock*1.3));gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);}`;
const oceanFS =
  common +
  `
uniform float ice;varying vec3 pos;varying float bank;
float wave(vec2 p){return fbm(p*3.+clock*.26)+.22*sin(4.*p.x+clock)+.21*cos(6.*p.y+clock);}
void main(){
 vec2 p=pos.xz;vec3 v=normalize(cameraPosition-pos);
 float a=wave(p);
 vec3 n=normalize(vec3(a-wave(p+vec2(.045,0.)),.49+ice,a-wave(p+vec2(0.,.045))));
 vec3 r=reflect(-v,n);
 float fres=.04+.96*pow(1.-clamp(dot(n,v),0.,1.),5.);
 vec3 base=mix(vec3(.008,.095,.15),vec3(.015,.33,.32),smoothstep(-2.,0.,bank))*(1.-night*.68);
 vec3 col=mix(base,sky(r),fres)+lightTint*pow(max(dot(r,sunDir),0.),128.)*3.;
 col+=smoothstep(-.44,-.06,bank)*smoothstep(.29,.92,a)*.72;
 if(ice>.5){
 float crack=1.-smoothstep(.0,.023,abs(fbm(p*1.5)-.49));
 col=mix(col,vec3(.34,.72,.92),.54)+vec3(.42,.63,.88)*(crack+.44*pow(max(dot(-v,sunDir),0.),3.));
 }
 gl_FragColor=vec4(col,1.-ice*.18);
}`;
const postFS = `uniform sampler2D frame,depthBuffer;
uniform float lens,focus;
float depthAt(vec2 uv){return 18./(180.-texture2D(depthBuffer,uv).r*179.9);}
uniform vec2 px;uniform int style;varying vec2 coord;
vec3 bright(vec2 p){vec3 c=texture2D(frame,p).rgb;return c*smoothstep(.74,1.8,max(max(c.r,c.g),c.b));}
void main(){
 vec2 u=coord;if(style==1)u=floor(u*vec2(225.,225.*px.x/px.y))/vec2(225.,225.*px.x/px.y);
 vec3 c=texture2D(frame,u).rgb,b=vec3(0.),blur=vec3(0.);
 float z=depthAt(u);
 float coc=lens*smoothstep(.15,.83,1.-focus/max(z,0.1));
 float radius=min(px.x,px.y)*max(1.,.0043/min(px.x,px.y))*coc;
 vec3 accum=c;float weight=1.;
 for(int i=0;i<12;i++){
 float a=float(i)*2.39996;vec2 d=vec2(cos(a),sin(a));
 b+=bright(u+d*(.002+.0017*float(i))*vec2(1.,px.y/px.x));
 if(style==2)blur+=texture2D(frame,u+d*px*3.).rgb;
 if(coc>.01){
   vec2 offset=d*radius*sqrt((float(i)+.5)/12.)*px/min(px.x,px.y);
   float w=smoothstep(focus*1.04,focus*1.35,depthAt(u+offset));
   accum+=texture2D(frame,u+offset).rgb*w;weight+=w;
 }
 }
 if(style!=1 && style!=4 && style!=5){
   vec3 l=texture2D(frame,u-vec2(px.x,0.)).rgb,r=texture2D(frame,u+vec2(px.x,0.)).rgb;
   vec3 up=texture2D(frame,u-vec2(0.,px.y)).rgb,down=texture2D(frame,u+vec2(0.,px.y)).rgb;
   vec3 h=(l+r)*.5,v=(up+down)*.5;
   float x=length(l-r),y=length(up-down);
   c=mix(c,mix(h,v,x/(x+y+.0001)),.37*smoothstep(.09,.42,max(x,y)));
 }
 c=mix(c,accum/weight,smoothstep(.01,.25,coc));
 c+=b*(style==3?.089:.036);
 if(style==2)c=mix(c,blur/12.,.65)+.035*fract(sin(dot(gl_FragCoord.xy,vec2(12.,74.)))*4321.);
 if(style==3)c*=vec3(1.35,.8,1.48);
 c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
 if(style==4)c=floor(c*6.+.5)/6.*(1.-smoothstep(.12,.48,length(fwidth(c))));
 if(style==5)c=vec3(dot(c,vec3(.25,.65,.1)))*(1.-smoothstep(.07,.45,length(fwidth(c))));
 if(style==6)c=vec3(dot(c,vec3(.2126,.7152,.0722)));
 c*=1.-.52*dot(coord-.5,coord-.5);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`;
