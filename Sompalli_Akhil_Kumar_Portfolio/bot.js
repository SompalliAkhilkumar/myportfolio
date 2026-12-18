/* Pocket desktop companion. Rounded solids with vertex normals, a z-buffer,
   animated joints and a spring-mounted antenna. No models or dependencies. */
(function(root){
'use strict';
const {PI,abs,pow,sin,cos,max,min,sqrt,floor}=Math;
function robotEngine(W){
 const depth=new Float32Array(W*W),rgba=new Uint32Array(W*W), S=7;
 const mesh=new Float32Array(3100*S),parts=new Map();
 function surface(w,h,d,e){
   let name=[w,h,d,e].join(',');
   if(parts.has(name))return parts.get(name);
   let m=max(w,h,d)>.49?44:20,n=m/2;
   const v=new Float32Array((m+1)*(n+1)*6);
   const sp=(v,p)=>abs(v)<1e-7?0:Math.sign(v)*pow(abs(v),p);
   let k=0;
   for(let j=0;j<=n;j++)for(let i=0;i<=m;i++){
     let a=PI*(j/n-.5),b=2*PI*i/m,ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b);
     v[k++]=sp(ca*cb,e)*w;v[k++]=sp(sa,e)*h;v[k++]=sp(ca*sb,e)*d;
     let x=sp(ca*cb,2-e)/w,y=sp(sa,2-e)/h,z=sp(ca*sb,2-e)/d;
     const length=sqrt(x*x+y*y+z*z);
     v[k++]=x/length;v[k++]=y/length;v[k++]=z/length;
   }
   const res={m,n,v};parts.set(name,res);return res;
 }
 function triangle(a,b,c){
    const v=mesh;
    let x=v[a],y=v[a+1],bx=v[b],by=v[b+1],cx=v[c],cy=v[c+1],dx=bx-x,dy=by-y,ex=cx-x,ey=cy-y,det=dx*ey-dy*ex;
    if(abs(det)<.0001)return;
    let top=max(0,Math.ceil(min(y,by,cy))),bottom=min(W-1,floor(max(y,by,cy)));
    let l=max(0,Math.ceil(min(x,bx,cx))),r=min(W-1,floor(max(x,bx,cx)));
    let iz=v[a+2],dz=v[b+2]-iz,ez=v[c+2]-iz;
    let ir=v[a+3],ig=v[a+4],ib=v[a+5];
    let du=ey/det,dv=-dy/det;
    for(let yy=top;yy<=bottom;yy++){
      let u=((l-x)*ey-(yy-y)*ex)/det,w=((yy-y)*dx-(l-x)*dy)/det;
      let ofs=yy*W+l;
      for(let xx=l;xx<=r;xx++,u+=du,w+=dv,ofs++){
        if(u<-.00001||w<-.00001||u+w>1.00001) continue;
        let z=iz+u*dz+w*ez;if(z<=depth[ofs])continue;
        depth[ofs]=z;
        const red=min(255,ir+u*(v[b+3]-ir)+w*(v[c+3]-ir)),green=min(255,ig+u*(v[b+4]-ig)+w*(v[c+4]-ig)),blue=min(255,ib+u*(v[b+5]-ib)+w*(v[c+5]-ib));
        rgba[ofs]=0xff000000 | blue<<16 | green<<8 | (red|0);
      }
    }
 }
 
 function rot(x,y,z){
   const a=sin(x),b=cos(x),c=sin(y),d=cos(y),f=sin(z),g=cos(z);
   return [g*d,g*c*a-f*b,g*c*b+f*a,f*d,f*c*a+g*b,f*c*b-g*a,-c,d*a,d*b];
 }
 const dot=(r,i,x,y,z)=>r[i]*x+r[i+1]*y+r[i+2]*z;
 const origin=rot(0,0,0);
 let R=origin,ox=0,oy=0,oz=0;
 function part(x,y,z,w,h,d,e,col,xr=0,yr=0,zr=0){
   const {m,n,v}=surface(w,h,d,e);
   const B=rot(xr,yr,zr),A=[];
   for(let k=0;k<9;k++){
     const i=k%3;
     A[k]=dot(R,k-i,B[i],B[i+3],B[i+6]);
   }
   let X=ox+dot(R,0,x,y,z),Y=oy+dot(R,3,x,y,z),Z=oz+dot(R,6,x,y,z);
   let idx=0;
   for(let k=0;k<v.length;k+=6){
     const tx=v[k],ty=v[k+1],tz=v[k+2],nx=v[k+3],ny=v[k+4],nz=v[k+5];
     const a=dot(A,0,nx,ny,nz),b=dot(A,3,nx,ny,nz),c=dot(A,6,nx,ny,nz);
     const zz=Z+dot(A,6,tx,ty,tz),mag=W*.209/(1-.034*zz);
     mesh[idx++]=W/2+(X+dot(A,0,tx,ty,tz))*mag;
     mesh[idx++]=W*.501-(Y+dot(A,3,tx,ty,tz))*mag;mesh[idx++]=zz;
     const key=max(0,-a*.53+b*.71+c*.47),rim=pow(max(0,1-abs(c)),3);
     const light=col[3]===2?1.1:.47+.55*key+.14*b+.10*c+.15*rim;
     const gloss=pow(max(0,-a*.38+b*.58+c*.72),21)*135+pow(max(0,a*.85+b*.45+c*.28),14)*98+rim*42;
     const g=col[3]===2?0:gloss*(col[3]||.8);
     mesh[idx++]=min(255,col[0]*light+g+max(0,-b)*17);
     mesh[idx++]=min(255,col[1]*light+.95*g);
     mesh[idx++]=min(255,col[2]*light+.78*g+max(0,a)*11);
     mesh[idx++]=c;
   }
   let step=(m+1)*S;
   for(let j=0;j<n;j++)for(let i=0;i<m;i++){
     const a=step*j+i*S,b=a+step;
     if(mesh[a+6]<-.24&&mesh[b+6]<-.24)continue;
     triangle(a,b,a+S);triangle(b,b+S,a+S);
   }
 }
 const cream=[255,246,210],dark=[9,28,24,.36],green=[18,83,57],hot=[255,80,17],lime=[183,253,48,2],white=[255,254,229,2],gold=[255,189,7];
 return function draw(t,mx=0,my=0,wave=0){
   depth.fill(-20);rgba.fill(0);
   const nod=.045*sin(t*2.2), turn=-.23+mx*.4+.11*sin(t*1.36), tilt=-.12+sin(t*1.82)*.045;
   R=rot(0,-.17,0);ox=oy=oz=0;
   part(0,-1.01,-.02,.96,.75,.68,.78,hot);
   for(let side of [-1,1]){
     part(side*.99,-1.15,.54,.44,.41,.73,.8,cream,0,side*.4,0);
     part(side*.86,-1.73,.37,.65,.25,.78,.61,dark);
   }
   R=rot(.07+nod-my*.22-wave*.3,turn,tilt+.18*wave);ox=.02;oy=.45+nod+wave*.13;oz=.06;
   part(0,.18,-.05,1.5,1.06,.52,.56,dark);
   part(0,0,0,1.405,1.09,.9,.68,cream);
   part(0,-.03,.558,1.205,.83,.472,.68,[10,32,29,.54]);
   const blink=1-.92*pow(max(0,cos(t*1.8)),200);
   for(let s of [-1,1]){
     part(1.412*s,.04,0,.24,.626,.569,.65,dark);
     part(1.595*s,.025,0,.273,.575,.54,.72,hot);
     part(1.83*s,.025,0,.079,.311,.285,.82,gold);
     part(1.898*s,.025,0,.038,.174,.161,.68,dark);
     if(blink<.99){
       for(let j=0;j<3;j++)part(s*.476,.092+(j-1)*blink*.11,1.013,.121,.088,.055,.8,lime);
     }else part(s*.476,.092,1.013,.121,.235,.055,.8,lime);
     part(s*.725,-.262,.976,.123,.046,.043,.76,hot);
   }
   for(let i=-6;i<=6;i++)part(i*.034,-.32+i*i*.003,1.015,.036,.038,.035,1,lime);
   const bend=.19+.12*sin(3.6*t)+.14*mx;
   part(.18,1.05,0,.075,.52,.075,.7,gold,0,0,-bend);
   part(.18+.49*sin(bend),1.47,0,.222,.222,.222,1,hot);
   part(.114+.49*sin(bend),1.53,.182,.056,.056,.056,1,white);
   R=rot(.12,-.235,0);ox=-.365;oy=-1.24;oz=1.41;
   part(0,-.51,-.39,1.36,.085,.62,.38,[13,39,26]);
   part(0,0,0,1.234,.577,.103,.29,[11,38,24]);
   part(0,.029,.052,1.177,.52,.095,.28,green);
   for(let side of [-1,1])for(let j of [-1,1])part(side*.27,j*.076,.159,.115,.041,.02,.58,white,0,0,-side*j*.73);
   part(0,0,.16,.038,.213,.02,.55,lime,0,0,-.31);
   return rgba;
 };
}
root.robotEngine=robotEngine;
})(globalThis);
