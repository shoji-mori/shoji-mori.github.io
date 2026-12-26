// The magnifier of "how planets form" (story.js): a small round picture beside the disk of what is far too small to see in it, the dust,
// the pebbles, the bodies that grow from them (closeups.js says what is in it at a time). A canvas and a WebGL 2 context of its own, a
// few hundred pixels across: every body is one square with a ball worked out in it (its outline, its bumps and craters, its light), so
// that a picture costs a small part of a millisecond, and the disk's own finished picture rests meanwhile.
//
// The frame: x to the right, y up, z toward the eye; the lens's rim is at the distance 1 from its middle. The light comes from the star.

const EYE = 5, FLOATS = 16, MAX = 1500;   // (the eye's distance, for the perspective; numbers to a body)
export const KIND = { rock: 0, ice: 1, grain: 2, glow: 3, giant: 4, streak: 5, earth: 6, puff: 7, sun: 8, molten: 9, bubble: 10, disk: 11, rings: 12, stone: 13 };

const NOISE = `
uint uh(ivec3 p){uvec3 q=uvec3(p)*uvec3(1597334673u,3812015801u,2798796415u);uint n=(q.x^q.y^q.z)*1597334673u;return n^(n>>15);}
float hs(ivec3 p){return float(uh(p)&0xffffffu)/16777215.;}
vec3 h3(ivec3 p){uint n=uh(p);return vec3(n&1023u,(n>>10)&1023u,(n>>20)&1023u)/1023.;}
// value noise and its slope
vec4 nd(vec3 x){
  vec3 i=floor(x),f=x-i,u=f*f*f*(f*(f*6.-15.)+10.),v=30.*f*f*(f*(f-2.)+1.);ivec3 j=ivec3(i);ivec2 e=ivec2(1,0);
  float a=hs(j),b=hs(j+e.xyy),c=hs(j+e.yxy),d=hs(j+e.yyx),k=hs(j+e.xxy),l=hs(j+e.yxx),m=hs(j+e.xyx),n=hs(j+e.xxx);
  float k1=b-a,k2=c-a,k3=d-a,k4=a-b-c+k,k5=a-c-d+l,k6=a-b-d+m,k7=-a+b+c+d-k-l-m+n;
  return vec4(a+k1*u.x+k2*u.y+k3*u.z+k4*u.x*u.y+k5*u.y*u.z+k6*u.z*u.x+k7*u.x*u.y*u.z,
    v*vec3(k1+k4*u.y+k6*u.z+k7*u.y*u.z,k2+k5*u.z+k4*u.x+k7*u.z*u.x,k3+k6*u.x+k5*u.y+k7*u.x*u.y));
}
// (the same without its slope, each finer part turned: no grid shows)
float soft(vec3 p,int n){const mat3 Q=mat3(0.,.8,.6,-.8,.36,-.48,-.6,-.48,.64);float s=0.,a=.5;for(int i=0;i<n;i++){s+=a*nd(p).x;a*=.5;p=Q*p*2.03+1.7;}return s;}
vec4 fbm(vec3 p,int n){vec4 s=vec4(0.);float a=.5,f=1.;for(int i=0;i<n;i++){vec4 v=nd(p*f+float(i)*7.3);s+=vec4(a*v.x,a*f*v.yzw);a*=.5;f*=2.03;}return s;}`;

const BACK = `#version 300 es
precision highp float;precision highp int;
in vec2 p;out vec4 o;
uniform vec3 A,B,L;uniform vec4 K;uniform vec2 F;   // (the two colours, the star's side; K: haze, stars, the star's glow, time; F: which way the gas goes)
${NOISE}
void main(){
  float r=length(p),s=dot(p,L.xy);
  vec3 c=mix(A,B,smoothstep(-1.1,1.1,s));
  if(K.x>0.){
    vec3 q=vec3(p*1.25-F*K.w,K.w*.045);
    float n=soft(q+.9*vec3(soft(q*.8+4.,3),soft(q*.8+9.,3),0.),5);
    c*=max(0.,1.+K.x*(n-.45)*4.2);c+=K.x*.22*B*smoothstep(.45,.8,n);
  }
  if(K.y>0.)for(int k=0;k<2;k++){
    vec2 g=p*(k==0?11.:19.),i=floor(g);vec3 h=h3(ivec3(i,k+3));vec2 d=g-i-(.2+.6*h.xy);
    c+=K.y*vec3(.85,.92,1.)*(h.z>.72?1.:0.)*(h.z-.6)*1.7*exp(-dot(d,d)*(k==0?210.:150.));
  }
  c+=K.z*vec3(1.,.66,.34)*exp(-2.6*length(p-1.12*normalize(L.xy+1e-4)));
  c*=1.-.42*smoothstep(.45,1.05,r);
  o=vec4(c,1.);
}`;

const VERT = `#version 300 es
layout(location=0) in vec2 q;layout(location=1) in vec4 P;layout(location=2) in vec4 K;layout(location=3) in vec4 C;layout(location=4) in vec4 S;
uniform float px;
out vec2 p;flat out vec4 vK,vC,vS;flat out float w;flat out vec2 cap;
void main(){
  int k=int(K.x+.5);vK=K;vC=C;vS=S;cap=vec2(0.);
  float f=${EYE}./(${EYE}.-P.z),r=P.w*f;
  if(k==${KIND.streak}){
    vec2 a=P.xy*f,b=S.xy*${EYE}./(${EYE}.-S.z),d=a-b;float l=length(d);vec2 t=l>1e-5?d/l:vec2(1.,0.),n=vec2(-t.y,t.x);
    float h=r+1.5*px;w=px/max(r,1e-4);cap=vec2(l/max(r,1e-4),0.);
    p=vec2(q.x*(l*.5+h)+l*.5,q.y*h)/max(r,1e-4);
    gl_Position=vec4(b+t*(q.x*(l*.5+h)+l*.5)+n*q.y*h,0.,1.);return;
  }
  float pad=(k==${KIND.rock}||k==${KIND.ice}?1.+.6*S.z:k==${KIND.sun}||k==${KIND.giant}||k==${KIND.earth}||k==${KIND.molten}?1.35:1.)+1.5*px/max(r,1e-4);
  w=px/max(r,1e-4);p=q*pad;gl_Position=vec4(P.xy*f+q*r*pad,0.,1.);
}`;

const FRAG = `#version 300 es
precision highp float;precision highp int;
in vec2 p;flat in vec4 vK,vC,vS;flat in float w;flat in vec2 cap;out vec4 o;
uniform vec3 L,T;uniform float time;   // (the light's way; T: the tint of the light that comes from all sides)
${NOISE}
mat3 turn(float tilt,float a){float c=cos(a),s=sin(a),d=cos(tilt),e=sin(tilt);return mat3(c,0.,s,0.,1.,0.,-s,0.,c)*mat3(d,-e,0.,e,d,0.,0.,0.,1.);}
// craters: a bowl with a raised rim, one to a cell; the height and its slope
vec4 pits(vec3 m,float f,float many){
  vec3 g=m*f-.5,i=floor(g);vec4 s=vec4(0.);
  for(int k=0;k<8;k++){
    ivec3 c=ivec3(i)+ivec3(k&1,(k>>1)&1,k>>2);vec3 h=h3(c);
    float z=hs(c+91);if(z>many)continue;
    float R=.16+.28*z/many;vec3 d=m*f-(vec3(c)+.5+(h-.5)*.6);float l=length(d)/R;
    if(l>1.7)continue;
    float in1=l<1.?l*l-1.:0.,e=exp(-14.*(l-1.02)*(l-1.02)),H=R*(.42*in1+.2*e),D=R*(l<1.?.84*l:0.)-R*.2*28.*(l-1.02)*e;
    s+=vec4(H/f,D*d/max(l*R*R,1e-4));
  }
  return s;
}
vec3 film(vec3 c){c=pow(1.-exp(-1.02*max(c,0.)),vec3(1./2.2));return mix(c,c*c*(3.-2.*c),.55);}
vec3 heat(float t){return vec3(1.,.2+.42*t,.03+.24*t*t)*t*(.5+2.6*t);}
void main(){
  int k=int(vK.x+.5);float a=vK.z,rr=dot(p,p),r=sqrt(rr);vec3 c=vC.rgb;
  if(k==${KIND.glow}){float g=exp(-4.6*rr)*smoothstep(1.,.55,r)*a;o=vec4(c*g,g*vK.w);return;}
  if(k==${KIND.streak}){
    float x=clamp(p.x/max(cap.x,1e-3),0.,1.),W=mix(vC.w,1.,x),d=length(vec2(p.x-clamp(p.x,0.,cap.x),p.y));
    float g=smoothstep(W+w,max(W-w,0.),d)*a*mix(1.,x*x,vK.w);o=vec4(c*g,g);return;
  }
  if(k==${KIND.puff}){
    if(r>1.)discard;
    float n=fbm(vec3(p*1.7+vK.y,vK.y*3.1+time*.08),3).x,g=pow(1.-rr,1.6)*smoothstep(.22,.72,n)*a,lit=.55+.45*dot(p,L.xy);
    o=vec4(c*lit*g,g*(1.-vK.w));return;
  }
  if(k==${KIND.disk}){   // (a small disk: S.x how it is turned, S.y how far it is seen from above, S.z the hole in it, S.w: 1, its near half only)
    vec2 q=mat2(cos(vS.x),-sin(vS.x),sin(vS.x),cos(vS.x))*p;if(vS.w>.5&&q.y>0.)discard;q.y/=max(vS.y,.08);float R=length(q),t=atan(q.y,q.x);
    if(R>1.)discard;
    float g=smoothstep(1.,.55,R)*smoothstep(vS.z,vS.z+.12,R)*(.62+.38*sin(vK.y*7.+R*(17.+5.*sin(vK.y*3.))))*(.3+.7*(1.-R))*(.82+.36*soft(vec3(R*9.,2.*cos(t-time*.5/(R+.15)),2.*sin(t-time*.5/(R+.15))+vK.y),2));
    vec3 e=mix(c,vec3(1.,.86,.62),exp(-5.*R));o=vec4(e*g*a*1.5,g*a*.75);return;
  }
  if(k==${KIND.rings}){   // (a disk as a radio telescope sees it: bright and dark rings, softened by its beam; S.x turned, S.y from above, S.z ring)
    vec2 q=mat2(cos(vS.x),-sin(vS.x),sin(vS.x),cos(vS.x))*p;float I=0.;
    for(int i=-2;i<=2;i++)for(int j=-2;j<=2;j++){vec2 b=vec2(i,j)*.022,s=q+b;s.y/=vS.y;float R=length(s),g=exp(-dot(b,b)/.0016);
      float d=(.95*exp(-R*7.)+.42*exp(-R*2.6)*(1.-.9*exp(-pow((R-vS.z*.72)/(.17*vS.z+.02),2.))))*step(R,1.2);
      d+=.62*exp(-pow((R-vS.z)/.052,2.))+.10*exp(-pow((R-vS.z*1.42)/.07,2.));I+=g*d*smoothstep(1.,.8,R);}
    I/=11.6;I+=(fbm(vec3(p*9.,time*.0),2).x-.4)*.035;I=clamp(I*1.25,0.,1.);
    vec3 e=clamp(vec3(1.9*I-.02,1.75*I*I+.12*I*(1.-I)*0.,.9*I*(1.-I)*(1.-I)*2.2+1.3*pow(I,5.)),0.,1.);
    vec2 bm=(p-vec2(-.6,-.62))*vec2(1.,1.35);e=mix(e,vec3(.86),smoothstep(.046+w,.046-w,length(bm)));   // (its beam, at the corner as such images give it)
    o=vec4(pow(e,vec3(.86)),1.)*a*smoothstep(1.,1.-2.*w,r);return;
  }
  if(k==${KIND.stone}){   // (the broken face of a stony meteorite, over the whole lens: round chondrules, white inclusions, flecks of metal in a dark matrix. S.x, S.y: how far the inclusions and the chondrules stand out from the rest)
    vec2 x=p*1.55+vK.y;float n=soft(vec3(x*6.,1.),5),g=soft(vec3(x*21.,3.),3),dim=1.-.62*max(vS.x,vS.y);
    vec3 al=mix(vec3(.028,.027,.031),vec3(.13,.115,.105),smoothstep(.25,.75,n))*(.45+1.1*g)*dim;vec3 N=normalize(vec3((nd(vec3(x*13.,5.)).yz)*.12,1.)),add=vec3(0.);float gl=.05;
    float me=smoothstep(.655,.7,soft(vec3(x*9.,7.),4));al=mix(al,vec3(.5,.45,.36)*dim,me);gl=mix(gl,1.5,me);
    for(int j=0;j<4;j++){   // (four sizes of round grains, the largest last; in each cell at most one)
      float F=j==0?9.:j==1?5.6:j==2?3.5:2.1;vec2 c=x*F+float(j)*7.3,i=floor(c);
      for(int e=-1;e<=1;e++)for(int f=-1;f<=1;f++){
        vec2 u=i+vec2(f,e);vec3 h=h3(ivec3(u,j+20)),h2=h3(ivec3(u,j+40));if(h.z>.5+.04*float(j==0?4:0))continue;
        vec2 d=c-u-.25-.5*h.xy;float R=.27+.2*h2.x,l=length(d*mat2(1.,.18*(h2.y-.5),0.,1.+.22*(h2.z-.5)))/R*(1.+.2*(n-.5));
        if(l>1.12)continue;
        float a1=6.283*h2.y,q=dot(d/R,vec2(cos(a1),sin(a1))),t=h2.z,m1=soft(vec3(d*9.5/R+u,float(j)),4);
        vec3 b=mix(mix(vec3(.36,.31,.24),vec3(.46,.30,.19),smoothstep(.2,.5,h2.x)),mix(vec3(.30,.32,.27),vec3(.52,.47,.40),h.x),h.y);
        b*=t<.3?.72+.42*smoothstep(-.5,.6,sin(q*25.+7.*n+2.*m1)):t<.82?.42+1.05*smoothstep(.3,.68,m1):.7+.6*soft(vec3(dot(d,vec2(cos(a1*3.),sin(a1*3.)))*26./R*.4,q*2.,h.x*9.),3);b*=.82+.4*g;
        float in1=smoothstep(1.,1.-3.*w*F/R,l),rim=smoothstep(1.12,1.,l);
        al=mix(al,vec3(.018),rim*.75);al=mix(al,b*(dim+(1.15-dim)*vS.y)*(1.+.25*vS.y),in1);N=normalize(mix(N,vec3(d/R*(.1+.3*l*l)+.1*(m1-.47),1.),in1));gl=mix(gl,.16,in1);add*=1.-in1;
        add+=vS.y*vec3(1.,.58,.26)*.8*smoothstep(1.12,1.,l)*(1.-in1);
      }
    }
    vec2 c=x*1.25+3.1,i=floor(c);   // (the white inclusions, ragged)
    for(int e=-1;e<=1;e++)for(int f=-1;f<=1;f++){
      vec2 u=i+vec2(f,e);vec3 h=h3(ivec3(u,77));if(h.z>.62)continue;
      vec2 d=c-u-.25-.5*h.xy;float R=.22+.2*h.z,l=length(d*mat2(1.,.5*(h.x-.5),0.,1.3))/R+1.5*(soft(vec3(x*5.5,h.x*9.),4)-.47);
      if(l>1.25)continue;
      float in1=smoothstep(1.,.96,l),v=soft(vec3(x*17.,h.y*9.),4);vec3 b=mix(vec3(.30,.29,.30),vec3(.80,.77,.74),smoothstep(.3,.62,v));b=mix(b,vec3(.55,.36,.35),.6*smoothstep(.6,.3,l+.9*(v-.5)));
      al=mix(al,b*(dim+(1.2-dim)*vS.x),in1);N=normalize(mix(N,vec3(nd(vec3(x*22.,8.)).yz*.16,1.),in1));gl=mix(gl,.1,in1);add*=1.-in1;
      add+=vS.x*vec3(.55,.8,1.)*.85*smoothstep(1.25,1.,l)*(1.-in1);
    }
    float df=max(dot(N,L),0.),sp=pow(max(dot(N,normalize(L+vec3(-.6*p,1.))),0.),22.);
    vec3 c1=al*(1.55*df+T*.4)+gl*vec3(1.,.93,.8)*sp*.55*dim+add*.5;
    o=vec4(film(c1*(1.12-.45*rr)),1.)*a;return;
  }
  if(k==${KIND.bubble}){   // (a ball of gas: clear, its rim bright)
    float z=sqrt(max(0.,1.-rr)),e=smoothstep(1.,1.-2.*w,r);vec3 n=vec3(p,z),H=normalize(L+vec3(0.,0.,1.));
    float fr=pow(1.-z,2.2),d=max(dot(n,L),0.),s=pow(max(dot(n,H),0.),60.);
    float g=(.24+.62*fr+.18*d)*a*e;o=vec4((c*(.55+.7*d+.8*fr))*g+vec3(1.)*s*.8*a*e,g);return;
  }
  if(k==${KIND.sun}){
    float z=sqrt(max(0.,1.-rr)),e=smoothstep(1.+w,1.-w,r);vec3 n=vec3(p,z);
    float g=fbm(n*7.+vec3(time*.12,0.,time*.05),4).x,m=.45+.55*pow(z,.55);
    vec3 b=pow(c,vec3(1.35))*(1.05*m+1.5*(g-.47));float cor=exp(-9.*max(r-1.,0.))*.75*smoothstep(1.35,1.05,r);
    o=vec4(film(b*1.5)*e+(1.-e)*cor*c,e+(1.-e)*cor*.4)*a;return;
  }
  mat3 M=turn(vS.x,vS.y);float lump=k==${KIND.rock}||k==${KIND.ice}?vS.z:0.,R=1.,z=sqrt(max(0.,1.-rr));vec3 n=vec3(p,z),m;vec4 lo=vec4(0.);
  if(lump>0.)for(int i=0;i<6;i++){n=normalize(vec3(p,z+1e-3));lo=nd(M*n*1.35+vK.y*3.7);R=1.+lump*(lo.x-.5);z=.5*(z+sqrt(max(0.,R*R-rr)));}
  float e=smoothstep(R+w,R-w,r);
  bool air=k==${KIND.earth}||k==${KIND.giant}||k==${KIND.molten};
  if(e<=0.&&!air)discard;
  n=normalize(vec3(p,z+1e-4));if(r>1.&&air)n=vec3(p/r,0.);m=M*n;
  vec3 N=n;float mu=max(n.z,0.),ao=1.;vec3 al=c,add=vec3(0.);float gloss=0.;
  if(k==${KIND.grain}){
    float d=max(dot(n,L),0.),b=.5+.5*dot(n,L);
    o=vec4(film(c*(1.25*d+.16*b*T*3.)+c*.25*pow(1.-mu,3.)*T)*e*a,e*a);return;
  }
  vec3 q=m*1.0+vK.y*5.1;
  if(k==${KIND.rock}||k==${KIND.ice}||k==${KIND.molten}){
    float ro=vC.w;vec4 f=fbm(q*3.1,5),h=vec4(0.);
    h+=ro*.34*vec4(f.x,f.yzw*3.1);
    if(k!=${KIND.molten}&&ro>.35){vec4 A=pits(m+vK.y,2.1,.62),B=pits(m*1.01+3.+vK.y,4.6,.6);h+=(ro-.2)*1.05*(A+B);if(w<.02)h+=(ro-.2)*pits(m+9.,10.,.55);}
    vec3 g=lump*1.35*lo.yzw+h.yzw;g=g*M;   // (back to the eye's frame: M's transpose)
    N=normalize(n-(g-n*dot(g,n)));ao=clamp(.72+2.2*(h.x-.17*ro)+.5*(f.x-.45),.35,1.15);
    al=c*(.62+.8*f.x);
    if(k==${KIND.ice}){al=mix(al,vec3(.93,.98,1.),.35*smoothstep(.4,.62,f.x));gloss=.5;}
    if(k==${KIND.molten}){
      float cr=fbm(q*2.3+.7*f.yzw*.22,4).x,x=vK.w,s=1.-smoothstep(.0,.008+.085*x*x+.02*x,abs(cr-.47)),b=smoothstep(.62-.5*x,.78-.3*x,fbm(q*1.6+9.,4).x+.18*x);
      float t=clamp(max(s*(.45+.55*x),b*x),0.,1.);al=mix(c*(.3+.75*f.x),vec3(.05,.03,.025),.3+.4*x);add=heat(t*(.35+.65*x)*(.72+.45*f.x));
    }else if(vK.w>0.){add=heat(vK.w*(.35+.65*smoothstep(.42,.5,f.x)));}
  }
  if(k==${KIND.giant}){   // (c: its light bands; S.z: how strong they are; S.w: another colour, 0 warm, 1 blue)
    float y=m.y,s=vK.y;vec3 g=vec3(m.x*2.2,m.y*6.5,m.z*2.2)+s*3.+vec3(time*.01,0.,0.);vec4 f=fbm(g+.55*fbm(g*1.9,3).yzx*.35,5);
    float b=sin(y*16.+4.2*(f.x-.47)+s)+.6*sin(y*33.+s*2.+6.*(f.x-.47)),t=smoothstep(-.9,.9,b);
    vec3 dk=mix(vec3(.50,.27,.15),vec3(.12,.30,.62),vS.w);al=mix(c,mix(c,dk,.85),vS.z*(1.-t));al*=.62+.8*f.x;
    vec2 sp=vec2(atan(m.x,m.z)-.4,(y+.36)*1.9);float sd=length(sp*vec2(1.,1.35));al=mix(al,mix(vec3(.72,.30,.17),vec3(.08,.16,.4),vS.w),vS.z*smoothstep(.27,.17,sd)*(.75+.25*sin(sd*40.)));
    al*=.72+.28*smoothstep(1.,.55,abs(y));add=heat(vK.w)*(.5+.6*f.x)*(.4+.6*mu);
  }
  if(k==${KIND.earth}){
    vec4 f=fbm(q*1.55,6);float land=smoothstep(.485,.505,f.x),ice=smoothstep(.78,.86,abs(m.y)+.22*(f.x-.5));
    vec3 g=fbm(q*6.,3).yzw*.06*land;g=g*M;N=normalize(n-(g-n*dot(g,n)));
    vec3 ld=mix(vec3(.10,.26,.07),vec3(.46,.34,.17),smoothstep(.5,.62,f.x+.25*(.5-abs(m.y))));
    al=mix(vec3(.012,.055,.16),ld,land);al=mix(al,vec3(.85,.9,.95),ice);
    vec3 cq=m*2.3+vec3(time*.02,0.,0.)+vK.y;float cl=smoothstep(.5,.74,fbm(cq+.9*fbm(cq*1.4,3).yzx*.3,5).x+.02);
    al=mix(al,vec3(.95),cl*.92);gloss=(1.-land)*(1.-cl)*.9;
  }
  float nl=dot(N,L),d=max(nl,0.),ls=d/(d+max(dot(N,vec3(0.,0.,1.)),0.)+.12)*1.45;
  bool soft=k==${KIND.giant}||k==${KIND.earth};
  vec3 c1=al*(soft?1.55*max(nl*.92+.08,0.):1.7*mix(d,ls,.55)*ao)*vec3(1.06,1.,.93)+al*T*(.35+.65*(.5+.5*n.y))*ao*.36;
  if(k==${KIND.ice})c1+=al*vec3(.5,.75,1.)*.22*pow(1.-mu,1.6)+al*.12*max(dot(n,L)*.5+.5,0.);
  if(gloss>0.)c1+=gloss*pow(max(dot(N,normalize(L+vec3(0.,0.,1.))),0.),k==${KIND.ice}?26.:70.)*(k==${KIND.ice}?.5:1.1);
  c1+=al*T*.5*pow(1.-mu,4.);
  vec4 body=vec4(film(c1+add),1.)*e;
  if(air){   // (its air, over its edge and past it)
    vec3 ac=k==${KIND.earth}?vec3(.32,.6,1.):k==${KIND.molten}?vec3(1.,.42,.12)*(.25+vK.w):mix(c,vec3(.5,.7,1.),vS.w)*(.3+.7*vK.w*2.);
    float day=clamp(dot(n,L)*1.3+.35,0.,1.);if(k==${KIND.molten})day=1.;
    float th=k==${KIND.earth}?.055:k==${KIND.molten}?.12:.03,out1=exp(-max(r-1.,0.)/th)*smoothstep(1.35,1.1,r)*(k==${KIND.earth}?.85:.55);
    body.rgb+=e*ac*day*.6*pow(1.-mu,3.2);body+=(1.-e)*vec4(ac*day*out1,day*out1*.35);
  }
  o=body*a;
}`;

const compile = (gl, vs, fs) => {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); p[t === gl.VERTEX_SHADER ? 'v' : 'f'] = h; }
  gl.linkProgram(p);
  return p;
};

// What is in the lens at a time: closeups.js fills it. The bodies are painted from the farthest to the nearest
export class Shot {
  constructor() { this.raw = new Float32Array(FLOATS * MAX); this.buf = new Float32Array(FLOATS * MAX); this.kept = new Map(); this.clear(); }
  clear() { this.n = 0; this.light = [-0.62, 0.42, 0.66]; this.back = { a: [0.05, 0.07, 0.13], b: [0.2, 0.17, 0.17], haze: 0.8, stars: 0, glow: 0.35, flow: [0.05, 0] }; this.tint = [0.32, 0.36, 0.46]; }
  memo(k, make) { let v = this.kept.get(k); if (v === undefined) this.kept.set(k, v = make()); return v; }
  // kind, its place and radius; c colour (linear light), a how much of it is seen, seed its own shape, heat, rough its bumps and craters,
  // tilt and spin its axis, lump how far from round, hue (closeups.js: each kind's use of them stands in the shader)
  add(kind, x, y, z, r, { c = [0.6, 0.6, 0.6], a = 1, seed = 0, heat = 0, rough = 0.5, tilt = 0.3, spin = 0, lump = 0, hue = 0 } = {}) {
    if (this.n >= MAX || !(a > 0.004) || !(r > 1e-4) || z > EYE - 1) return;
    this.raw.set([x, y, z, r, KIND[kind], seed, a, heat, c[0], c[1], c[2], rough, tilt, spin, lump, hue], FLOATS * this.n++);
  }
  // a line from its head to its tail, thinner there (thin) and fading (fade)
  streak(A, B, w, c, a, { fade = 1, thin = 0.2 } = {}) {
    if (this.n >= MAX || !(a > 0.004)) return;
    this.raw.set([A[0], A[1], A[2], w, KIND.streak, 0, a, fade, c[0], c[1], c[2], thin, B[0], B[1], B[2], 0], FLOATS * this.n++);
  }
  sorted() {
    const { raw, buf, n } = this, at = (this.order ||= new Uint16Array(MAX)).subarray(0, n);
    for (let i = 0; i < n; i++) at[i] = i;
    at.sort((i, j) => raw[FLOATS * i + 2] - raw[FLOATS * j + 2]);
    for (let i = 0; i < n; i++) buf.set(raw.subarray(FLOATS * at[i], FLOATS * at[i] + FLOATS), FLOATS * i);
    return buf;
  }
}

export class Lens {
  // ok: whether it can draw (another WebGL 2 context is there and its programs link)
  constructor(canvas) {
    this.canvas = canvas; this.shot = new Shot(); this.ok = false;
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'default' });
    if (!gl) return;
    canvas.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); this.ok = false; });
    canvas.addEventListener('webglcontextrestored', () => this.make());
    this.make();
  }
  make() {
    const gl = this.gl;
    this.bodies = compile(gl, VERT, FRAG);
    this.back = compile(gl, '#version 300 es\nlayout(location=0) in vec2 q;out vec2 p;void main(){p=q;gl_Position=vec4(q,0.,1.);}', BACK);
    this.ok = [this.bodies, this.back].every((p) => gl.getProgramParameter(p, gl.LINK_STATUS));
    if (!this.ok) { if (!gl.isContextLost()) console.warn('lens', [this.bodies, this.back].map((p) => gl.getShaderInfoLog(p.v) + gl.getShaderInfoLog(p.f) + gl.getProgramInfoLog(p)).join('\n')); return; }
    const at = (p, names) => Object.fromEntries(names.map((k) => [k, gl.getUniformLocation(p, k)]));
    this.uB = at(this.bodies, ['px', 'L', 'T', 'time']); this.uK = at(this.back, ['A', 'B', 'L', 'K', 'F']);
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.data = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.data);
    gl.bufferData(gl.ARRAY_BUFFER, 4 * FLOATS * MAX, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 4; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 4 * FLOATS, 16 * i); gl.vertexAttribDivisor(1 + i, 1); }
    gl.disable(gl.DEPTH_TEST);
  }
  // fill(shot): what is in it; px its width in pixels; clear: no background (a body alone, sprite)
  draw(fill, time, px, { clear = false } = {}) {
    const { gl, shot, canvas } = this;
    if (!this.ok || gl.isContextLost() || !(px > 0)) return false;
    if (canvas.width !== px) canvas.width = canvas.height = px;
    shot.clear(); fill(shot);
    gl.viewport(0, 0, px, px); gl.bindVertexArray(this.vao);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.BLEND);
    const l = Math.hypot(...shot.light), L = shot.light.map((v) => v / l), { a, b, haze, stars, glow, flow } = shot.back;
    if (!clear) {
      gl.useProgram(this.back);
      gl.uniform3fv(this.uK.A, a); gl.uniform3fv(this.uK.B, b); gl.uniform3fv(this.uK.L, L); gl.uniform4f(this.uK.K, haze, stars, glow, time); gl.uniform2fv(this.uK.F, flow);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (shot.n) {
      gl.useProgram(this.bodies); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform1f(this.uB.px, 2 / px); gl.uniform3fv(this.uB.L, L); gl.uniform3fv(this.uB.T, shot.tint); gl.uniform1f(this.uB.time, time);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.data); gl.bufferSubData(gl.ARRAY_BUFFER, 0, shot.sorted(), 0, FLOATS * shot.n);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, shot.n);
    }
    return true;
  }
  // a body alone, for the disk's picture and the ladder of sizes (clear: false, a close-up with its background): a small canvas of `px`
  // pixels
  sprite(fill, px, clear = true) {
    if (!this.draw(fill, 0, px, { clear })) return null;
    const c = document.createElement('canvas');
    c.width = c.height = px; c.getContext('2d').drawImage(this.canvas, 0, 0);
    return c;
  }
}
