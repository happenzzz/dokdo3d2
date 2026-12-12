"use strict";
/* ===== 02 shaders ===== */
const GLSL_COMMON = `
precision highp float; precision highp int; precision highp sampler2D;
uniform mat4 uVP; uniform vec3 uCam; uniform float uTime;
uniform vec3 uSun; uniform vec3 uSunCol; uniform vec3 uHaze; uniform vec3 uZenith;
uniform float uUnder; uniform float uClarity; uniform vec4 uFocus; uniform float uFocusAmt; uniform float uExposure; uniform float uNight;
uniform vec4 uHInfo; uniform sampler2D uHeight;
`;
const GLSL_VCOMMON = GLSL_COMMON + `
vec4 wobble(vec4 c){
  if(uUnder>0.5){ vec2 n=c.xy/c.w; c.xy += vec2(sin(n.y*7.0+uTime*1.9), cos(n.x*6.0+uTime*1.5))*0.0035*c.w; }
  return c;
}
float groundH(vec2 xz){ return textureLod(uHeight,(xz-uHInfo.xy)/uHInfo.zw,0.).r*90.0-45.0; }
`;
const GLSL_FCOMMON = GLSL_COMMON + `
uniform sampler2D uCaustic; uniform sampler2D uNoise; uniform sampler2D uRockN; uniform sampler2D uCliff;
out vec4 fragColor;
vec3 underCol(float y){ float d=clamp(-y/37.0,0.0,1.0); return mix(vec3(0.009,0.142,0.216), vec3(0.003,0.016,0.054), d)*mix(1.0,0.30,uNight); }
vec3 underFog(vec3 dir){
  float up=dir.y*0.5+0.5;
  vec3 c=mix(underCol(-40.0), underCol(-1.0)*1.2, smoothstep(0.15,1.0,up));
  return mix(c, underCol(uCam.y-dir.y*12.0), 0.55);
}
float caust(vec3 p){
  vec2 uv=(p.xz-0.31*p.y*uSun.xz)*0.115;
  uv+=0.037*(texture(uNoise,uv*.32+uTime*vec2(.012,-.008)).rg-.5);
  float a=texture(uCaustic,uv+uTime*vec2(0.021,0.013)).r;
  float b=texture(uCaustic,uv*1.37+vec2(0.43,0.17)-uTime*vec2(0.017,-0.012)).r;
  return min(a,b)*1.52+.09*(a+b);
}
vec3 hemi(vec3 n){ vec3 g=mix(vec3(0.12,0.11,0.095),vec3(0.018,0.022,0.036),uNight); vec3 s=mix(uZenith*0.75+vec3(0.03,0.035,0.04),vec3(0.045,0.065,0.13),uNight); return mix(g, s, n.y*0.5+0.5); }
vec3 lightAtt(float y){ return y<0.0 ? exp(y*vec3(0.136,0.045,0.028)*mix(1.4,0.7,uClarity)) : vec3(1.0); }
vec3 fogAir(vec3 col, vec3 p){
  vec3 v=p-uCam; float dist=length(v); vec3 dir=v/max(dist,1e-4);
  float f=1.0-exp(-dist*0.000087-max(0.0,dist-2000.0)*0.00026);
  float s=pow(max(dot(dir,uSun),0.0),6.0);
  return mix(col, uHaze+uSunCol*s*0.05, clamp(f,0.0,1.0));
}
vec3 fogIt(vec3 col, vec3 p){
  vec3 v=p-uCam; float dist=length(v); vec3 dir=v/max(dist,1e-4);
  if(uUnder>0.5){
    float dens=mix(0.060,0.024,uClarity);
    col*=exp(-dist*vec3(0.070,0.022,0.016)*mix(1.4,0.6,uClarity));
    vec3 blue=underFog(dir);
    float sunWindow=pow(max(dot(dir,normalize(vec3(uSun.x*.59,1.,uSun.z*.59))),0.),9.);
    blue+=vec3(.012,.11,.115)*sunWindow*(1.-uNight);
    return mix(col,blue,1.0-exp(-dist*dens*1.32));
  }
  if(p.y<-0.02){
    float L=-p.y/max(-dir.y,0.06);
    float inWater=clamp(L,0.,dist);
    vec3 surface=p-dir*inWater;
    float shelf=texture(uNoise,surface.xz*.0032).r-.5;
    vec3 wc=mix(vec3(.012,.185,.217), vec3(.002,.024,.080), smoothstep(2.,18.,-p.y+shelf*6.))*mix(0.8,1.1,uClarity);
    col = col*exp(-L*vec3(0.40,0.120,0.036)*mix(1.35,0.6,uClarity));
    col = mix(col,wc*(0.5+0.5*uSun.y),1.0-exp(-L*mix(0.17,0.075,uClarity)));
    col=mix(col,vec3(.002,.019,.058)*(1.+.6*shelf),smoothstep(16.,36.,-p.y));
    return fogAir(col,surface);
  }
  return fogAir(col,p);
}
vec3 focusIt(vec3 col, vec3 p){
  if(uFocusAmt<0.001) return col;
  float d=length(p-uFocus.xyz)/uFocus.w; float k=smoothstep(1.0,2.6,d)*uFocusAmt;
  float g=dot(col,vec3(0.3,0.59,0.11));
  return mix(col,vec3(g)*.19+col*.14,k*mix(.78,.57,uUnder));
}
vec3 tone(vec3 c){ c*=uExposure; vec3 x=max(vec3(0.0),c-0.004); return (x*(6.2*x+0.5))/(x*(6.2*x+1.7)+0.06); }
vec2 eqUV(vec3 d){ return vec2(atan(d.x,-d.z)/6.2831853+0.5, 0.5-asin(clamp(d.y,-1.0,1.0))/3.14159265); }
vec4 triS(sampler2D t, vec3 p, vec3 w, float s){
#ifdef LOW
  if(w.y>max(w.x,w.z)) return texture(t,p.xz*s);
  return w.x>w.z ? texture(t,p.zy*s) : texture(t,p.xy*s);
#else
  return texture(t,p.zy*s)*w.x + texture(t,p.xz*s)*w.y + texture(t,p.xy*s)*w.z;
#endif
}
/* rock + vegetation material. veg/rtone are baked per vertex on the CPU (cheap). */
vec4 rockN(vec3 p, vec3 w, float s){
#ifdef LOW
  if(w.y>max(w.x,w.z)) return texture(uRockN,p.xz*s);
  return w.x>w.z ? texture(uRockN,vec2(p.z*s,p.y*s*0.45)) : texture(uRockN,vec2(p.x*s,p.y*s*0.45));
#else
  return texture(uRockN,vec2(p.z*s,p.y*s*0.45))*w.x + texture(uRockN,p.xz*s)*w.y + texture(uRockN,vec2(p.x*s,p.y*s*0.45))*w.z;
#endif
}
void rockMat(vec3 p, vec3 ng, float veg, float rtone, out vec3 alb, out vec3 nrm, out float wet, out float vg){
  vec3 w=pow(abs(ng),vec3(4.0));w/=max(dot(w,vec3(1.)),.0001);
  float cd=length(p-uCam),h=p.y,steep=1.-abs(ng.y);
  vec4 nm=texture(uNoise,p.xz*.0105+vec2(p.y*.004,0.));
  // Large mineral domains, irregular subhorizontal beds and two intersecting
  // systems of joints. All coordinates are anchored in world metres.
  vec3 q=vec3(p.x+.22*p.z,p.y+.094*p.x-.063*p.z,p.z-.15*p.x);
  vec4 stone=triS(uNoise,q*vec3(.65,.42,.65),w,.026);
  vec3 bend=vec3(nm.g+stone.b-.95,.52*(stone.r-.52),nm.r+stone.g-1.);
  vec3 pos=q+bend*1.81;
  vec4 field=triS(uCliff,pos*vec3(1.,.65,1.),w,.031);
  vec4 flake=triS(uCliff,pos*vec3(1.08,1.49,1.23)+vec3(1.3,4.5,7.),w,.113);
  vec4 rn=rockN(p,w,.095);
  float small=1.-smoothstep(18.,100.,cd);

  vec4 grit=vec4(.5,.5,.47,0.);
#ifndef LOW
  if(cd<100.)grit=triS(uCliff,p+stone.rgb*.12,w,.586);
#else
  if(cd<25.)grit=triS(uCliff,p,w,.57);
#endif
  vec2 d=(field.xy-.5)*2.10+(flake.xy-.5)*1.17+(rn.xy-.5)*.58+(grit.xy-.5)*.87*small;
  float bedding=pos.y*1.24+stone.g*1.24+nm.b*.92+flake.z*.19;
  float vis=1.-smoothstep(.18,.62,fwidth(bedding));
  float parting=1.-smoothstep(.016,.092,abs(fract(bedding)-.5));
  float breakage=vis*parting*smoothstep(.29,.67,stone.b)*steep;
  float block=field.z*.65+flake.z*.35;
  float joint=clamp(field.w*.73+flake.w*.59+grit.w*.45*small+breakage*.49,0.,1.);
  vec3 pert=vec3(0.,d.y,d.x)*w.x+vec3(d.x,0.,d.y)*w.y+vec3(d.x,d.y,0.)*w.z;
  pert.y+=steep*.065*vis*sin(bedding*6.2831853);
  pert-=ng*dot(ng,pert);
  // Dark, cool unweathered stone grades into exposed pale faces with rust
  // streaks. Crevices stay darker even under indirect illumination.
  float toneKey=clamp(.79*rtone+.61*(stone.r-.5)+.57*(block-.46)+.26*(nm.r-.44)+.07,0.,1.);
  vec3 c=mix(vec3(.022,.026,.031),vec3(.123,.113,.097),smoothstep(.02,.57,toneKey));
  c=mix(c,vec3(.354,.314,.257),smoothstep(.48,1.,toneKey));
  float rust=smoothstep(.51,.78,stone.g*.54+nm.g*.23+field.z*.34);
  c=mix(c,vec3(.192,.084,.035),.58*rust*(.65+flake.z));
  c*=.81+.46*rn.z+.54*(flake.z-.46)+.68*small*(grit.z-.47);
  c*=mix(vec3(.72,.8,.89),vec3(1.19,1.11,.98),smoothstep(.26,.76,field.z));
  float bleached=smoothstep(.60,.82,nm.a*.35+stone.b*.42+flake.z*.42)*smoothstep(3.,12.,h);
  c=mix(c,vec3(.48,.449,.39),.49*bleached);
  c*=1.-.74*joint;
  c*=.89+.22*field.z;
  nrm=normalize(ng+pert*(.88+.27*steep));
  /* vegetation: baked coverage + two cheap planar breakups */
  vg=0.0;
  if(veg>0.01){
    float vb=texture(uNoise,p.xz*0.047).g, vf=texture(uNoise,p.xz*0.27+0.31).b;
    vg=smoothstep(0.16,0.46,veg+(vb-0.5)*0.45+(vf-0.5)*0.3*smoothstep(160.0,40.0,cd));
    vec3 gDark=vec3(.009,.027,.007),gLight=vec3(.056,.128,.017),gDry=vec3(.124,.100,.033);
    vec3 gc=mix(gDark, gLight, smoothstep(0.25,0.8,vf*0.6+vb*0.5+ng.y*0.3-0.2));
    gc=mix(gc, vec3(0.060,0.075,0.025), smoothstep(0.45,0.75,nm.g)*0.5);
    gc=mix(gc, gDry, smoothstep(0.66,0.88,nm.b)*0.5);
    gc*=.48+.48*vf+.44*stone.g+.20*rn.z;
    vg*=.76+.24*smoothstep(.13,.47,stone.r+vf*.25);
    gc*=mix(vec3(.62,.77,.83),vec3(1.26,1.20,.90),smoothstep(.23,.77,stone.b));
    vec3 gn=vec3(vf-0.5,0.0,vb-0.5)*0.6;
#ifndef LOW
    if(cd<42.0){ vec4 gd=texture(uNoise,p.xz*1.15+vec2(p.y*0.35,0.0)); float k=smoothstep(42.0,6.0,cd); gc*=mix(1.0,0.55+0.9*gd.r*gd.g+0.25*gd.b,k); gn+=vec3(gd.g-0.5,0.0,gd.b-0.5)*0.9*k; }
#endif
    vg*=1.-.65*smoothstep(.32,.78,steep);
    vg*=smoothstep(.16,.54,.43+.44*vb-.31*joint-.12*field.z);
    gc*=vec3(.90,.76,.86)*(.87+.25*grit.z);
    c=mix(c, gc, vg);
    nrm=normalize(mix(nrm, normalize(ng+gn), vg));
  }
  /* waterline: wet dark band, barnacles, then seabed */
  float wl=1.04+1.37*nm.r+.81*(flake.z-.43)+.27*sin(.78*uTime+.19*p.x+.27*p.z);
  wet=(1.-smoothstep(-.15,wl,h))*(1.-vg);
  float splash=(1.-smoothstep(.28,wl+.76,h));
  c*=mix(vec3(1.),vec3(.37,.43,.47),wet*.81+.19*splash);
  c=mix(c,vec3(.023,.038,.019),.54*smoothstep(.41,.72,stone.b)*splash);
  float barn=(1.-smoothstep(.76,1.32,h))*smoothstep(-.3,.24,h)
    *smoothstep(.41,.74,nm.g)*smoothstep(.45,.69,mix(flake.z,grit.z,small));
  c=mix(c,vec3(.36,.334,.278),barn*.84);
  if(h<-0.3){
    float u=smoothstep(-0.3,-2.2,h);
    vec3 uc=mix(c*0.8, vec3(0.50,0.27,0.30), smoothstep(0.42,0.68,nm.g)*0.6);
    uc=mix(uc, vec3(0.11,0.095,0.025), smoothstep(0.5,0.78,nm.b)*0.55*smoothstep(-28.0,-3.0,h));
    float sand=smoothstep(0.72,0.93,ng.y)*smoothstep(0.28,0.55,nm.r)*smoothstep(-26.0,-2.0,h);
    float drift=dot(p.xz,vec2(.72,-.46))+1.4*nm.r+.38*stone.g;
    float wave=sin(11.7*drift+.41*sin(drift*5.1)), fleck=texture(uNoise,p.xz*1.4).g;
    float sandbar=max(sand,smoothstep(.61,.94,ng.y)*(.5+.39*nm.g));
    vec3 bed=vec3(.45,.393,.277)*(.78+.33*fleck+.093*wave+.09*stone.b);
    uc=mix(uc,bed,sandbar);
    nrm=normalize(mix(nrm,ng+vec3(.078,.0,-.05)*cos(drift*11.7)+.065*pert,sandbar*.91));
    c=mix(c,uc,u);
  }
  if(cd<18.){
    vec4 chips=triS(uRockN,p,w,1.32);
    vec4 sandgrain=triS(uNoise,p,w,3.68);
    float cover=1.-smoothstep(3.,18.,cd);
    c*=1.+cover*(.58*(sandgrain.g-.5)+.65*(chips.z-.43)-.29*chips.w);
    c*=1.-.34*cover*smoothstep(.73,.94,sandgrain.a);
    vec2 b=chips.xy-.5;
    vec3 micro=vec3(.0,b.y,b.x)*w.x+vec3(b.x,.0,b.y)*w.y+vec3(b.x,b.y,.0)*w.z;
    nrm=normalize(nrm+micro*cover*.38);
  }
  alb=c;
}
`;

const SHADERS = {};
SHADERS.terrainV = GLSL_VCOMMON + `
layout(location=0) in vec3 aPos; layout(location=1) in vec4 aNrm; layout(location=2) in vec4 aShade;
out vec3 vP; out vec3 vN; out vec4 vS;
void main(){ vP=aPos; vN=aNrm.xyz; vS=aShade; gl_Position=wobble(uVP*vec4(aPos,1.0)); }`;
SHADERS.terrainF = GLSL_FCOMMON + `
in vec3 vP; in vec3 vN; in vec4 vS; uniform vec4 uBrush;
uniform vec4 uBlob[8],uAxis[8]; uniform int uBlobCount;
void main(){
  vec3 ng=normalize(vN); vec3 alb, n; float wet, vg;
  float roost=0.;
  if(uBlobCount>0 && length(vP-uCam)<15.){
    for(int j=0;j<8;j++){
      if(j>=uBlobCount)break;
      if(uAxis[j].w<0.)roost=max(roost,1.-smoothstep(.57,2.8,length(vP-uBlob[j].xyz)));
    }
    roost*=1.-smoothstep(8.,15.,length(vP-uCam));
  }
  rockMat(vP,ng,vS.z*(1.-roost),vS.w,alb,n,wet,vg);
  float ndl=mix(max(dot(n,uSun),0.0), clamp((dot(n,uSun)+0.35)/1.35,0.0,1.0), vg); float sh=vS.x; vec3 att=lightAtt(vP.y);
  vec3 V=normalize(uCam-vP); vec3 H=normalize(uSun+V);
  float spec=pow(max(dot(n,H),0.0),mix(10.0,70.0,wet))*(.023+wet*.44*smoothstep(-1.55,.05,vP.y))*sh*(1.0-vg*.8);
  vec3 col=alb*(uSunCol*ndl*sh*att + hemi(n)*vS.y*mix(vec3(1.0),vec3(0.35,0.8,0.95),step(vP.y,0.0))*att) + uSunCol*spec*att;
  float glancing=pow(1.-clamp(dot(n,V),0.,1.),4.);
  col+=vec3(.12,.177,.197)*glancing*wet*(1.-uNight)*smoothstep(-.95,.0,vP.y);
  if(vP.y<0.4){ col += alb*uSunCol*caust(vP)*smoothstep(0.4,-1.2,vP.y)*att*ndl*sh*1.3; }
  if(length(vP-uCam)<14.){
    float ao=1.;
    for(int j=0;j<8;j++){
      if(j>=uBlobCount)break;
      vec3 q=(vP-uBlob[j].xyz)/uBlob[j].w;
      vec4 ax=uAxis[j];
      vec2 d=vec2(dot(q.xz,vec2(ax.x,-ax.y)),dot(q.xz,ax.yx)/ax.z);
      ao=min(ao,1.-abs(ax.w)*exp(-dot(d,d)*1.97-q.y*q.y));
    }
    col*=ao;
  }
  if(uBrush.w>0.0){ float d=length(vP.xz-uBrush.xz); float r=smoothstep(uBrush.w-1.2,uBrush.w,d)*smoothstep(uBrush.w+1.2,uBrush.w,d); col=mix(col,vec3(0.7,0.55,1.0),r*0.85); col+=vec3(0.05,0.03,0.09)*step(d,uBrush.w); }
  col=fogIt(col,vP); col=focusIt(col,vP);
  fragColor=vec4(tone(col),1.0);
}`;

SHADERS.objV = GLSL_VCOMMON + `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNrm; layout(location=2) in vec4 aCol; layout(location=3) in vec4 aExt;
layout(location=4) in vec4 iPS; layout(location=5) in vec4 iRot; layout(location=6) in vec4 iMisc;
uniform int uBird; uniform int uAnim; uniform vec4 uAnimP; uniform float uSkirt;
out vec3 vW; out vec3 vN; out vec4 vCol; out vec3 vLocal; out vec4 vExt; out float vSel;
vec3 rotAll(vec3 p, vec3 r){
  float c=cos(r.z), s=sin(r.z); p=vec3(p.x, c*p.y-s*p.z, s*p.y+c*p.z);
  c=cos(r.y); s=sin(r.y); p=vec3(c*p.x-s*p.y, s*p.x+c*p.y, p.z);
  c=cos(r.x); s=sin(r.x); p=vec3(c*p.x+s*p.z, p.y, -s*p.x+c*p.z);
  return p;
}
void main(){
  vec3 p=aPos; vec3 n=aNrm; float w=aExt.x;
  float t=mix(uTime, iMisc.z, iMisc.y)+iRot.w;
  vLocal=aPos;
  if(uBird>0){
    // Independent shoulder stroke and delayed wrist. Use rotations to keep the
    // primaries at constant length, carrying the shading normals with them.
    float clk=uTime+iRot.w;
    if(uBird==1||uBird==3){
      bool smallBird=uBird==3;
      float sc=smallBird?.45:1.;
      float cycle=clk*(smallBird?14.7:8.8)+.49*sin(clk*1.21);
      float drive=smoothstep(-.36,.57,sin(clk*(smallBird?1.74:.81)+iRot.w));
      drive=mix(smallBird?.22:.035,1.,drive);
      float shoulder=drive*(.48*sin(cycle)+.045)+.043*sin(1.79*clk);
      float wrist=drive*(.41*sin(cycle-1.19)-.075);
      if(w>.5){
        float side=sign(p.z);
        vec2 root=vec2(.037,.037)*sc;
        vec2 r=vec2(abs(p.z),p.y)-root;
        vec2 joint=vec2(.39,.053)*sc;
        float bend=wrist*smoothstep(.31*sc,.495*sc,r.x);
        float cs=cos(shoulder),ss=sin(shoulder),cb=cos(bend),sb=sin(bend);
        mat2 lift=mat2(cs,ss,-ss,cs),flex=mat2(cb,sb,-sb,cb);
        vec2 x=root+lift*(joint+flex*(r-joint));
        p.zy=vec2(side*x.x,x.y);
        n.zy=vec2(side,1.)*(lift*flex*vec2(side*n.z,n.y));
      }else if(p.x<-.16*sc){
        p.y+=sc*.014*sin(clk*2.2)*smoothstep(.16,.35,-p.x/sc);
      }
    }else{
      // Blend the neck rotation below the skull. Feet stay planted.
      bool tall=uBird==4;
      float r=tall?smoothstep(.489,.723,p.y):smoothstep(.251,.314,p.y);
      float scan=.32*sin(clk*1.04)+.19*tanh(4.*sin(clk*.72))+.06*sin(clk*2.07);
      float nod=(.052*sin(2.37*clk)-.17*pow(max(0.,cos(clk*1.36)),8.))*r;
      vec3 pivot=tall?vec3(.129,.73,0.):vec3(.185,.318,0.);
      vec3 rot=vec3(scan*r,nod,.05*r*sin(clk*.97));
      p=pivot+rotAll(p-pivot,rot);
      n=rotAll(n,rot);
      p.y+=.0028*sin(clk*2.85)*smoothstep(.13,.247,p.y);
      if(tall)p.x+=.015*sin(clk*1.37)*r;
      else{
        float foot=1.-smoothstep(.014,.082,p.y);
        vec3 planted=rotAll(p,vec3(0.,iRot.yz/.71));
        float co=cos(iRot.y),si=sin(iRot.y);
        vec3 q=vec3(co*planted.x+si*planted.y,-si*planted.x+co*planted.y,planted.z);
        co=cos(iRot.z);si=sin(iRot.z);
        p=mix(p,vec3(q.x,co*q.y+si*q.z,-si*q.y+co*q.z),foot);
      }
    }
  }else if(uAnim==1){
    float ph=t*uAnimP.x+p.x*uAnimP.y+.52*sin(t*1.71);
    float tail=clamp(w,0.,1.65);
    float off=sin(ph)*uAnimP.z*tail*.79;
    p.z+=off; p.x+=abs(off)*tail*.072;
    n.x-=cos(ph)*uAnimP.z*uAnimP.y*tail*n.z*.84;
    if(aExt.y< -2.5){
      float stroke=sin(t*uAnimP.x*.65+sign(p.z)*.52);
      p.z+=sign(p.z)*uAnimP.z*.55*stroke*aExt.w;
      p.y+=uAnimP.z*.34*cos(ph)*aExt.w;
    }
  }
  else if(uAnim==2){ float f=sin(t*uAnimP.x-abs(w)*.88)*iMisc.w*(.17+.83*smoothstep(-.4,.39,sin(t*1.05))); p.y+=f*abs(w)*uAnimP.y*(1.0+abs(w)*0.4); if(abs(w)>0.0) n=normalize(n+vec3(0.0,0.0,-sign(w))*f*0.8); }
  else if(uAnim==3){ float hw=w*w; p.x+=sin(t*uAnimP.x+p.y*0.9+iPS.x*0.1)*hw*uAnimP.y; p.z+=cos(t*uAnimP.x*0.8+p.y*0.7+iPS.z*0.1)*hw*uAnimP.y*0.7; }
  else if(uAnim==4){ float ph=p.x*uAnimP.y-t*uAnimP.x; p.z+=sin(ph)*w*uAnimP.z; p.y+=sin(ph*0.7+1.0)*w*uAnimP.z*0.25; n=normalize(vec3(-cos(ph)*uAnimP.y*w*uAnimP.z,0.0,1.0)); }
  else if(uAnim==5&&uAnimP.x<2.5){
    float pulse=.5+.5*sin(t*2.05-.64*cos(t*2.05));
    float flex=(1.-smoothstep(-.14,.23,p.y));
    p.xz*=1.-pulse*.22*flex;
    p.y+=.059*pulse-.085*pulse*flex;
    p.x+=w*.068*sin(2.9*t+5.*p.y);
    p.z+=w*.057*cos(t*2.4+3.6*p.y);
  }
  else if(uAnim==5){ p.y+=sin(t*uAnimP.x-p.x*4.0)*w*uAnimP.y; p.z+=cos(t*uAnimP.x*0.7-p.x*3.0)*w*uAnimP.y; }
  else if(uAnim==6){ float ph=t*uAnimP.x-p.x*uAnimP.y; p.y+=sin(ph)*uAnimP.z*w; }
  if(aExt.y< -5.5&&aExt.y> -6.5){p.y+=sin(t*3.2+p.x*9.)*.026*w;p.z+=cos(2.4*t)*.019*w;}
  vec3 wp=rotAll(p*iPS.w, iRot.xyz)+iPS.xyz;
  vec3 wn=rotAll(n, iRot.xyz);
  if(uSkirt>0.5 && aPos.y<-11.0){ wp.y=min(wp.y, groundH(wp.xz)-3.0); }
  vW=wp; vN=wn; vCol=aCol; vExt=aExt; vSel=iMisc.x;
  gl_Position=wobble(uVP*vec4(wp,1.0));
}`;
SHADERS.objF = GLSL_FCOMMON + `
in vec3 vW; in vec3 vN; in vec4 vCol; in vec3 vLocal; in vec4 vExt; in float vSel;
uniform vec4 uBlob[8],uAxis[8]; uniform int uBlobCount; uniform int uDeck;
uniform int uBird; uniform int uMat; uniform float uTwoSided; uniform sampler2D uTex; uniform float uEmis; uniform float uAlpha; uniform float uGloss;
void main(){
  vec3 N=normalize(vN); if(uTwoSided>0.5 && !gl_FrontFacing) N=-N;
  vec3 alb=vCol.rgb; vec3 n=N; float wet=0.0; float ao=vCol.a;
  if(uMat==1){ float vg; rockMat(vW,N,vCol.g,vCol.r,alb,n,wet,vg); }
  else if(vExt.y>0.5){ alb=texture(uTex,vExt.zw).rgb; }
  float skin=-vExt.y, sheen=0., bellAlpha=1.;
  vec2 st=vExt.zw;
  if(uBird>0){
    if(skin>10.5&&skin<11.5){
      float v=abs(2.*st.y-1.);
      float shaft=(1.-smoothstep(.019,.061+fwidth(v)*.55,v))*(1.-smoothstep(.04,.49,fwidth(v)));
      float vane=(st.x-.134*v)*29.;
      float barbs=sin(vane*6.28318)*(1.-smoothstep(.16,.58,fwidth(vane)));
      alb*=1.+.069*shaft+.051*barbs-.061*smoothstep(.88,.99,v);
      n=normalize(n+vec3(.027,-.032,.017)*barbs);
      if((uBird==1||uBird==3)&&n.y<-.1)alb=mix(alb,vec3(dot(alb,vec3(.36,.53,.11)))*1.51,.48);
    }else if(skin>9.5&&skin<10.5){
      vec2 uv=vec2(st.x*1.06+st.y*.095,st.y*4.);
      vec2 grain=texture(uNoise,uv).bg;
      alb*=.88+.18*grain.x+.06*grain.y;
      float fibres=(st.y+.014*sin(15.*st.x))*114.;
      alb*=1.+.034*sin(fibres*6.28318)*(1.-smoothstep(.15,.55,fwidth(fibres)));
    }
  }else if(skin>.5&&skin<1.5){
    // Analytic, staggered, antialiased arcs in object coordinates.
    vec2 grid=st*vec2(39.,22.);
    float detail=1.-smoothstep(.28,1.1,max(fwidth(grid.x),fwidth(grid.y)));
    grid.x+=.5*mod(floor(grid.y),2.);
    vec2 cell=fract(grid)-.5;
    float edge=cell.x+.53*cell.y*cell.y;
    float rim=smoothstep(.23,.39,edge)*(1.-smoothstep(.39,.5,edge));
    float luster=texture(uNoise,(floor(grid)+.5)/184.).b;
    float mask=detail*smoothstep(.035,.19,st.x)*(1.-smoothstep(.64,.78,st.x));
    alb*=1.+mask*(.22*(luster-.5)-.19*rim+.12*cell.x);
    float glossBand=exp(-pow(abs(st.y-.13-.053*sin(6.9*st.x))*10.,2.));
    float pigment=texture(uNoise,st*vec2(1.93,.71)).g;
    alb*=1.+(.23*(pigment-.54)+.084*glossBand)*(1.-smoothstep(.7,.85,st.x));
    sheen=mask*(.16+.81*rim+.2*luster)+.055+.16*glossBand;
  } else if(skin>1.5&&skin<3.5){
    float ray=pow(.5+.5*cos(st.x*6.283185),7.)*(1.-smoothstep(.25,1.,fwidth(st.x)));
    alb*=.88+.56*ray;sheen=.17+.32*ray;
  } else if(skin>3.5&&skin<4.5){
    vec4 dotMap=texture(uNoise,st*vec2(3.15,2.25));
    alb*=1.-.57*smoothstep(.66,.92,dotMap.a);
    alb*=.91+.21*dotMap.b;sheen=.49;
  } else if(skin>4.5&&skin<5.5){
    bellAlpha=.4+.27*pow(st.x,4.)+.21*pow(.5+.5*cos(st.y*100.531),22.);
    sheen=.46;
  } else if(skin>6.5){
    vec2 coord=skin<7.5?st*vec2(.83,2.9):skin<8.5?st*3.:vLocal.xy*1.9+vLocal.zy*vec2(.7,1.6);
    vec4 grain=texture(uNoise,coord);
    alb*=.84+.36*grain.b;
    if(skin<7.5)alb*=.83+.39*abs(st.y*2.-1.)+.24*(1.-smoothstep(.0,.036,abs(st.y-.5)));
    if(skin>7.5&&skin<8.5)alb*=.76+.43*grain.g+.26*grain.a;
    sheen=.21;
  }
  vec2 huv=(vW.xz-uHInfo.xy)/uHInfo.zw; vec4 hs=texture(uHeight,huv); float gh=hs.r*90.0-45.0;
  float sh=mix(1.0, hs.g, 1.0-smoothstep(gh+2.5,gh+7.0,vW.y));
  vec3 att=lightAtt(vW.y);
  float ndl=max(dot(n,uSun),0.0);
  vec3 V=normalize(uCam-vW); vec3 H=normalize(uSun+V);
  float closeUp=1.-smoothstep(1.,8.,distance(uCam,vW));
  // Near-field fill keeps the markings legible against deep-water extinction.
  float fill=closeUp*(1.-uNight*.72)*(1.-step(0.,vW.y))*(uMat==1?0.:1.);
  att=mix(att,vec3(.85,.92,.98),.72*fill);
  float gl=max(uGloss,wet*0.6);
  float spec=pow(max(dot(n,H),0.0),mix(12.0,90.0,gl))*gl*0.9*sh;
  float wrap=uMat==2?0.45:0.0;
  if(skin>.5 && skin<4.5)spec*=.46;
  vec3 col=alb*(uSunCol*clamp((dot(n,uSun)+wrap)/(1.0+wrap),0.0,1.0)*sh*att + hemi(n)*ao*mix(vec3(1.0),vec3(0.35,0.8,0.95),step(vW.y,0.0))*att) + uSunCol*spec*att;
  if(uBird>0){
    float facing=max(0.,dot(n,V));
    float sun=clamp((dot(n,uSun)+.36)/1.36,0.,1.);
    vec3 ambient=mix(vec3(.25,.234,.22),vec3(.438,.488,.55),.5+.5*n.y);
    ambient=mix(ambient,hemi(n),.22+.76*uNight);
    vec3 soft=ambient*ao+uSunCol*sh*(.765*sun+.065);
    if(uBird==3)soft*=1.18;
    float edge=pow(1.-clamp(facing,0.,1.),3.);
    float gloss=skin>12.5?.28:skin>11.5?.12:.005;
    col=att*(alb*soft+uSunCol*sh*(gloss*pow(max(.0,dot(n,H)),38.)+.023*edge*sun));
  }else if(uMat==1){
    float glancing=pow(1.-clamp(dot(n,V),0.,1.),4.);
    col*=mix(.56,1.,ao);
    col+=vec3(.119,.178,.185)*glancing*wet*(1.-uNight)*smoothstep(-.95,.0,vW.y);
  }
  if(uDeck>0&&n.y>.7&&length(vW-uCam)<24.){
    float ao=1.;
    for(int j=0;j<8;j++){
      if(j>=uBlobCount)break;
      vec3 q=(vW-uBlob[j].xyz)/uBlob[j].w;
      vec4 ax=uAxis[j];
      vec2 d=vec2(dot(q.xz,vec2(ax.x,-ax.y)),dot(q.xz,ax.yx)/ax.z);
      float contact=exp(-170.*(d.x-.055)*(d.x-.055)-74.*pow(abs(abs(d.y)-.21),2.));
      ao=min(ao,1.-(.39*exp(-dot(d,d)*2.5)+.38*contact)*exp(-q.y*q.y*20.));
    }
    vec3 dust=texture(uNoise,vW.xz*.41).rgb;
    col*=mix(1.,ao*(.755+.143*dust.b+.14*dust.g),1.-smoothstep(12.,24.,length(vW-uCam)));
  }
  if(vW.y<0.3) col+=alb*uSunCol*caust(vW)*smoothstep(0.3,-1.0,vW.y)*att*ndl*1.1;
  if(uMat!=1){
    float nv=max(.0,dot(N,V)), grazing=pow(1.-clamp(nv,.0,1.),3.);
    vec3 silver=mix(vec3(.062,.107,.145),vec3(.157,.129,.097),clamp(N.y+.27,.0,1.));
    col+=att*(alb*(.125+.334*nv)*fill+sheen*(silver*(.18+.53*grazing)+vec3(.56,.78,.91)*pow(max(dot(N,H),.0),44.))*(1.-uNight*.86));
    if(skin>1.5&&skin<3.5)col+=att*alb*(.14+.24*max(-dot(N,uSun),.0));
  }
  float a=1.0;
  if(uMat==2){ float fr=pow(1.0-max(dot(N,V),0.0),2.0); a=clamp(uAlpha*bellAlpha+fr*0.37,0.0,1.0); col+=alb*(.18+.16*fr); }
  if(uMat==3){ col+=alb*uEmis*(0.75+0.25*sin(uTime*2.0+vW.x)); }
  if(vSel>0.5){ float rim=pow(1.0-max(dot(N,V),0.0),2.2); col+=vec3(0.80,0.62,1.4)*rim*1.3+vec3(0.05,0.03,0.10); }
  col=fogIt(col,vW); col=focusIt(col,vW);
  fragColor=vec4(tone(col),a);
}`;

SHADERS.waterV = GLSL_VCOMMON + `
layout(location=0) in vec3 aPos;
uniform vec4 uWA[4]; uniform vec4 uWB[4]; uniform float uWaveAmp; uniform float uWaveSpeed; uniform float uWScale; uniform vec4 uRip[4];
out vec3 vW; out vec3 vN; out float vCrest;
void main(){
  vec2 xz=uCam.xz+aPos.xz*uWScale;
  float depth=-groundH(xz);
  float dist=length(xz-uCam.xz);
  float amp=uWaveAmp*smoothstep(-0.8,5.0,depth)/(1.0+pow(dist/170.0,2.0));
  vec3 disp=vec3(0.0); vec3 nrm=vec3(0.0,1.0,0.0); float crest=0.0; float t=uTime*uWaveSpeed;
  for(int i=0;i<4;i++){
    vec4 a=uWA[i]; vec4 b=uWB[i];
    float f=a.z*(dot(a.xy,xz)-b.y*t)+b.z; float A=a.w*amp; float Q=b.x;
    float cf=cos(f), sf=sin(f);
    disp.x+=Q*A*a.x*cf; disp.z+=Q*A*a.y*cf; disp.y+=A*sf;
    nrm.x-=a.x*a.z*A*cf; nrm.z-=a.y*a.z*A*cf; nrm.y-=Q*a.z*A*sf; crest+=Q*a.z*A*sf;
  }
  for(int i=0;i<4;i++){
    vec4 r=uRip[i]; if(r.w<=0.0) continue;
    float age=uTime-r.z; if(age<0.0||age>9.0) continue;
    vec2 dv=xz-r.xy; float rr=length(dv); float front=age*3.4; float x=rr-front;
    float env=exp(-x*x*0.28)*exp(-age*0.55)*r.w*smoothstep(0.0,0.25,age)*(1.0/(1.0+front*0.15));
    float ph=x*2.4;
    disp.y+=sin(ph)*env*0.45;
    vec2 g=(rr>0.001?dv/rr:vec2(0.0))*cos(ph)*env*1.3; nrm.x-=g.x; nrm.z-=g.y; crest+=env*max(0.0,sin(ph))*0.9;
    float core=exp(-rr*rr*0.9)*exp(-age*2.0)*r.w; crest+=core*1.2;
  }
  vec3 wp=vec3(xz.x,0.0,xz.y)+disp;
  vW=wp; vN=normalize(nrm); vCrest=crest;
  gl_Position=wobble(uVP*vec4(wp,1.0));
}`;
SHADERS.waterF = GLSL_FCOMMON + `
in vec3 vW; in vec3 vN; in float vCrest;
uniform sampler2D uWaterTex; uniform sampler2D uSky; uniform vec3 uWaterTint;
void main(){
  vec3 tc=uCam-vW; float dist=length(tc); vec3 V=tc/dist;
  vec2 uv=vW.xz;
  vec2 n1=texture(uWaterTex,uv*0.055+uTime*vec2(0.013,0.009)).xy*2.0-1.0;
  vec2 n2=texture(uWaterTex,uv*0.14+vec2(0.37,0.11)-uTime*vec2(0.022,-0.013)).xy*2.0-1.0;
  vec2 n3=texture(uWaterTex,uv*0.019+uTime*vec2(-0.004,0.007)).xy*2.0-1.0;
  vec2 current=vec2(uv.x*.71+uv.y*.33,uv.y*.84-uv.x*.46);
  vec2 swell=texture(uWaterTex,current*.0059+uTime*vec2(.0018,.0021)).xy*2.-1.;
  vec2 capillary=texture(uWaterTex,current*.56+uTime*vec2(-.027,.036)).xy*2.-1.;
  float ds=1.0/(1.0+dist*0.010);
  vec2 dn=n1*.46+n2*.36*ds+n3*.44+swell*.22+capillary*.29*ds;
  vec3 N=normalize(vN+vec3(dn.x,0.0,dn.y)*mix(0.22,0.5,ds));
  float gh=texture(uHeight,(vW.xz-uHInfo.xy)/uHInfo.zw).r*90.0-45.0; float depth=max(0.0,vW.y-gh);
  float fn=texture(uWaterTex,uv*0.085+uTime*vec2(0.011,0.004)).b;
  float fn2=texture(uWaterTex,uv*0.21-uTime*vec2(0.006,0.012)).b;
  float wash=sin(depth*2.85-uTime*1.81+fn*4.1+swell.x*.87);
  float shore=1.-smoothstep(.04,3.32,depth+(fn-.5)*1.9-.57*wash);
  float band=0.5+0.5*sin(depth*4.2-uTime*1.7+fn*6.0);
  float foam=clamp(shore*band*1.3+smoothstep(0.42,0.95,vCrest)*0.9,0.0,1.0)*smoothstep(0.30,0.62,fn*0.65+fn2*0.55);
  foam=max(foam, smoothstep(0.7,0.0,depth)*0.8*smoothstep(0.2,0.6,fn2));
  float lace=texture(uWaterTex,uv*.38+.045*n1-uTime*.019).b;
  float froth=(.62*fn+.52*fn2+.28*lace);
  foam=max(foam,shore*smoothstep(.24,.67,froth)*(.42+.35*wash));
  foam=clamp(foam*(.71+.58*lace),0.,1.);
  if(uUnder<0.5){
    float NdV=max(dot(N,V),0.0);
    float fres=0.02+0.98*pow(1.0-NdV,5.0);
    vec3 R=reflect(-V,N); R.y=abs(R.y);
    vec3 sky=textureLod(uSky,eqUV(R),1.2).rgb;
#ifndef LOW
    // Approximate small-scale cliff reflections by tracing the coast height field.
    float cover=0.;
    if(dist<430.&&R.y<.92){
      for(int j=0;j<6;j++){
        float stepLen=1.55*exp2(float(j)*1.18);
        vec2 st=(uv+R.xz*stepLen-uHInfo.xy)/uHInfo.zw;
        float h=textureLod(uHeight,clamp(st,0.,1.),0.).r*90.-45.;
        float delta=h-(vW.y+R.y*stepLen);
        cover=max(cover,smoothstep(-.6,1.8,delta)*(1.-float(j)*.085));
      }
      sky=mix(sky,vec3(.049,.056,.048)*(1.-uNight*.78),cover*(1.-smoothstep(240.,430.,dist))*.85);
    }
#else
    float cover=0.;
#endif
    float sd=max(dot(R,uSun),0.0);
    float sp=(pow(sd,1150.)*55.+pow(sd,132.)*.88)*(1.-cover);
    float sparkle=pow(max(dot(normalize(N+vec3(capillary.x,0.,capillary.y)*.128),normalize(uSun+V)),0.),560.);
    sp+=sparkle*1.62*(1.-cover);
    vec3 flatS=normalize(vec3(uSun.x,0.0,uSun.z));
    float back=pow(clamp(dot(-V,flatS)*0.5+0.5,0.0,1.0),3.0);
    vec3 sss=vec3(0.02,0.30,0.26)*uWaterTint*(max(vCrest,0.0)*0.9+0.15)*back*uSunCol*0.35;
    float shallows=1.-smoothstep(1.,18.,depth+1.65*swell.x);
    float flow=texture(uNoise,current*.0023+dn*.019).r;
    vec3 scatter=mix(vec3(.002,.034,.098),vec3(.014,.239,.229),shallows)*uWaterTint;
    scatter*=mix(.74,1.19,flow)*mix(1.,.18,uNight);
    scatter*=1.-cover*.32;
    float body=.12+.14*(1.-shallows)+.08*flow; float a=clamp(fres+body+length(sss)*.4,0.,1.);
    vec3 col=(sky*fres+scatter*body+sss)/max(a,.001)+uSunCol*sp;
    vec3 fc=vec3(0.86,0.92,0.92)*(0.55+0.55*max(uSun.y,0.0))*mix(1.0,0.28,uNight);
    col=mix(col,fc*(.72+.5*fn),foam); a=clamp(a+foam*0.95+sp,0.0,1.0);
    col=fogAir(col,vW); col=focusIt(col,vW);
    fragColor=vec4(tone(col),a);
  } else {
    vec3 D=-V; vec3 Nd=-N; if(dot(D,Nd)>0.0) Nd=-Nd;
    vec3 T=refract(D,Nd,1.333);
    vec3 col;
    if(dot(T,T)<0.001){ col=underCol(-3.0)*1.1+vec3(0.0,0.02,0.02)*fn; }
    else {
      vec3 sky=textureLod(uSky,eqUV(T),1.5).rgb;
      float sp=pow(max(dot(T,uSun),0.0),160.0)*9.0;
      float edge=pow(1.0-abs(dot(D,Nd)),4.0);
      col=sky*1.15*(1.0-edge*0.6)+uSunCol*sp+vec3(0.02,0.1,0.1)*edge;
    }
    col=mix(col, vec3(0.75,0.85,0.85)*0.8, foam*0.5);
    col=focusIt(fogIt(col,vW),vW);
    fragColor=vec4(tone(col),1.0);
  }
}`;

SHADERS.skyV = `layout(location=0) in vec2 aPos; out vec2 vNdc; void main(){ vNdc=aPos; gl_Position=vec4(aPos,0.99999,1.0); }`;
SHADERS.skyF = GLSL_FCOMMON + `
in vec2 vNdc; uniform vec3 uFwd; uniform vec3 uRight; uniform vec3 uUp; uniform vec2 uTan; uniform sampler2D uSky;
void main(){
  vec3 d=normalize(uFwd+uRight*vNdc.x*uTan.x+uUp*vNdc.y*uTan.y);
  vec3 col;
  if(uUnder>0.5){
    col=focusIt(underFog(d),uCam+d*350.);
    float s=pow(max(dot(d,normalize(vec3(uSun.x*0.5,1.0,uSun.z*0.5))),0.0),10.0);
    col+=vec3(0.03,0.12,0.13)*s*0.45;
  } else {
    col=textureLod(uSky,eqUV(d),0.0).rgb;
    float s=max(dot(d,uSun),0.0);
    col+=uSunCol*smoothstep(mix(0.99955,0.99925,uNight),mix(0.99975,0.99945,uNight),s)*mix(14.0,2.2,uNight);
    col=mix(col,uHaze,(1.0-smoothstep(0.0,0.16,abs(d.y)))*0.5);
  }
  fragColor=vec4(tone(col),1.0);
}`;

SHADERS.ptV = GLSL_VCOMMON + `
layout(location=0) in vec4 aP; layout(location=1) in vec4 aD;
uniform float uPx; uniform int uWrap; uniform float uWrapSize;
out float vA; out float vT; out vec3 vW;
void main(){
  vec3 p=aP.xyz; vA=aD.x; vT=aD.y;
  if(uWrap==1){
    p=uCam+mod(p-uCam+uWrapSize*0.5,uWrapSize)-uWrapSize*0.5;
    p+=vec3(sin(uTime*0.21+aP.y),sin(uTime*0.33+aP.x)*0.6,cos(uTime*0.17+aP.z))*0.35;
    float gh=groundH(p.xz); if(p.y>-0.25||p.y<gh) vA=0.0;
  }
  vW=p; float dist=max(length(p-uCam),0.05);
  gl_PointSize=clamp(aP.w*uPx/dist,1.0,72.0);
  gl_Position=wobble(uVP*vec4(p,1.0));
}`;
SHADERS.ptF = GLSL_FCOMMON + `
in float vA; in float vT; in vec3 vW;
void main(){
  vec2 c=gl_PointCoord*2.0-1.0; float r=dot(c,c); if(r>1.0||vA<=0.001) discard;
  vec3 col; float a;
  if(vT<0.5){ a=(1.0-r)*vA; col=vec3(0.25,0.42,0.42); }
  else if(vT<1.5){ float ring=smoothstep(0.45,0.92,r)*(1.0-smoothstep(0.92,1.0,r)); float hl=smoothstep(0.35,0.0,length(c-vec2(-0.35,0.35))); a=(ring*0.85+hl*0.9+0.06)*vA; col=vec3(0.75,0.95,1.0); }
  else if(vT<2.5){ a=(1.0-r*r)*vA; col=vec3(0.92,0.97,1.0)*(0.7+0.5*max(uSun.y,0.0)); }
  else { a=(1.0-r)*vA; col=vec3(0.8,0.95,1.0)*1.4; }
  if(uUnder>0.5) col=fogIt(col,vW); else col=fogAir(col,vW);
  fragColor=vec4(tone(col),a);
}`;

SHADERS.rayV = GLSL_VCOMMON + `
layout(location=0) in vec2 aQ; layout(location=1) in vec4 iR;
uniform vec3 uRight2; uniform vec3 uSlant;
out vec2 vQ; out vec3 vW; out float vPh;
void main(){
  vec3 base=vec3(uCam.x+iR.x,-0.3,uCam.z+iR.y);
  vec3 p=base+uRight2*aQ.x*iR.z+uSlant*aQ.y*34.0;
  vQ=aQ; vW=p; vPh=iR.w;
  gl_Position=wobble(uVP*vec4(p,1.0));
}`;
SHADERS.rayF = GLSL_FCOMMON + `
in vec2 vQ; in vec3 vW; in float vPh;
void main(){
  float x=abs(vQ.x)*1.72; float side=pow(max(1.0-x,0.0),1.6);
  float fall=pow(1.0-vQ.y,1.8)*smoothstep(0.0,0.06,vQ.y);
  float fl=0.55+0.45*sin(uTime*0.8+vPh*6.0+vQ.y*3.0);
  float dist=length(vW-uCam);
  float a=side*fall*fl*.094*(1.-uNight*.93)*smoothstep(1.5,6.0,dist)*exp(-dist*0.022)*mix(0.6,1.0,uClarity);
  fragColor=vec4(vec3(.52,.88,.97)*a,a);
}`;


// Build a seamless material once. Red/green are tangent slopes, blue is
// weathering and aggregate, alpha is open joint / cavity coverage.
// Keep a private seed so no terrain, sea or wildlife random sequence changes.
function makeCliffTexture(quality){
  const N=quality==='low'?384:quality==='mid'?640:896;
  const total=N*N, random=makeRand(783811);
  const height=new Float32Array(total),data=new Uint8Array(total*4);
  const shear=fbmTile(N,5,6,random,.47), rubble=fbmTile(N,18,5,random,.57);
  const stone=fbmTile(N,6,6,random,.53), chips=worleyTile(N,43,random);
  const cavity=worleyTile(N,119,random);
  // Staggered fracture planes, with tilted faces and broken corners.
  function joints(nx,ny) {
    const pts=[];
    for(let k=0;k<nx*ny;k++){
      pts.push([.12+.76*random(),.09+.82*random(),random(),random()-.5,random()-.5]);
    }
    const out=[0,0,0,0];
    return (x,y)=>{
      const X=x*nx,Y=y*ny,bx=Math.floor(X),by=Math.floor(Y),fx=X-bx,fy=Y-by;
      let best=10,second=10,slope=0,h=0;
      for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
        const seed=pts[((by+j+ny)%ny)*nx+((bx+i+nx)%nx)];
        const dx=fx-i-seed[0],dy=fy-j-seed[1];
        const metric=dx*dx+dy*dy+.28*Math.abs(dx*dy);
        if(metric<best){
          second=best;best=metric;slope=dx*seed[3]+dy*seed[4];h=seed[2];
        }else if(metric<second)second=metric;
      }
      out[0]=Math.sqrt(second)-Math.sqrt(best);out[1]=h;out[2]=slope;out[3]=best;return out;
    };
  }
  const coarse=joints(8,5),small=joints(15,17);
  for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){
    const s=x/N,t=y/N,f=stone[i]-.5,g=rubble[i]-.5,w=shear[i]-.5;
    const warp=.027*w+.009*g+.0018*(random()-.5);
    const block=coarse(s+warp+.017*Math.sin(t*TAU),t+.017*f+.008*g);
    const flake=small(s+.023*f+.011*g,t+warp*.84);
    const split=(1-smooth(.003,.061,block[0]))*(.26+.71*smooth(-.26,.105,w+.36*g));
    const notch=(1-smooth(.001,.047,flake[0]))*smooth(-.09,.23,f+.44*g);
    const ledge=smooth(0,.18,block[0]), plane=block[1]+.44*block[2];
    const vein=t*16+.28*w+.16*f+.086*g;
    const phase=vein-Math.floor(vein);
    const line=(1-smooth(.006,.072,Math.abs(phase-.5)))*smooth(-.14,.24,g-.34*w);
    const clast=smooth(.36,.07,chips.F1[i])*smooth(-.08,.31,w+g);
    const pit=smooth(.29,.036,cavity.F1[i])*smooth(-.18,.2,g+f*.65);
    const grain=random()-.5;
    height[i]=.21*f+.125*g+.19*plane*ledge+.105*ledge-.148*split-.082*notch-.05*line
      +.081*flake[1]*smooth(0,.125,flake[0])+.065*clast-.051*pit+.012*grain;
    const dye=.47+.28*f+.26*g+.22*(plane-.45)+.11*flake[2]+.082*grain+.16*clast-.092*pit;
    data[i*4+2]=Math.round(255*clamp(dye,.02,1));
    data[i*4+3]=Math.round(255*clamp(.91*split+.57*notch+.49*line+.7*pit+.135*(1-ledge),0,1));
  }
  for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){
    const dx=height[y*N+(x+N-1)%N]-height[y*N+(x+1)%N];
    const dy=height[((y+N-1)%N)*N+x]-height[((y+1)%N)*N+x];
    const slope=6.4*(N/640)**.55,k=slope/Math.hypot(dx*slope,dy*slope,1);
    data[i*4]=Math.round(127.5+127.5*dx*k);data[i*4+1]=Math.round(127.5+127.5*dy*k);
  }
  return GLX.tex(N,N,data);
}
