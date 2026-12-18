/* A parametric trefoil, shaded and rasterized in 3-D without third-party libraries.
   The same depth buffer resolves the surface, fine strands and drifting light. */
(function(root){
'use strict';
const TAU=Math.PI*2,{sin,cos,sqrt,abs,min,max,floor,pow}=Math;
function createSculpture(size){
 const W=size, count=W*W, depth=new Float32Array(count), rgba=new Uint32Array(count);
 const N=184, M=144, S=7, mesh=new Float32Array(S*(N+1)*(M+1)),ca=[],sa=[],glint=[];
 let seed=71;
 function rand(){seed=seed*16807%2147483647;return seed/2147483647}
 for(let j=0;j<=M;j++){
   let u=(j%M)/M*TAU;ca.push(cos(u));sa.push(sin(u));
   glint.push(.35*sin(11*u)+.18*sin(19*u)+.25*sin(24*u)+.22*sin(41*u));
 }
 const orbits=Array.from({length:33},()=>[TAU*rand(),1.02+pow(rand(),1.45)*.57,.11+rand()*.29,rand()*TAU]);
 const stars=Array.from({length:940},()=>[TAU*rand(),TAU*rand(),1+rand()*rand()*2.1,rand(),rand()*TAU]);
 let ttime=0,cx=0,sx=0,cy=0,sy=0,cz=0,sz=0,zoom=1;
 const frame=new Float64Array(15);
 function coords(t){
   const s1=sin(t),c1=cos(t),s2=sin(t*2),c2=cos(t*2),s3=sin(3*t),c3=cos(3*t);
   // Frenet-like frame with a controlled rolling cross section.
   const x=s1+2*s2,y=c1-2*c2,z=-1.22*s3,dx=c1+4*c2,dy=-s1+4*s2,dz=-3.66*c3;
   const l=sqrt(dx*dx+dy*dy),k=sqrt(l*l+dz*dz);
   const ax=-dy/l,ay=dx/l,bx=-ay*dz/k,by=ax*dz/k,bz=l/k;
   const tw=t*2+.56*sin(t*3+ttime*.56)+ttime*.24,a=cos(tw),b=sin(tw);
   const r=.839+.085*cos(t*3-ttime*.67)+.045*sin(t*5+ttime*.45),q=r*(.62+.13*sin(t*3-ttime*.5));
   for(let m=0;m<3;m++){
     const xx=m===0?x:m===1?(a*ax+b*bx):(a*bx-b*ax);
     const yy=m===0?y:m===1?(a*ay+b*by):(a*by-b*ay);
     const zz=m===0?z:m===1?b*bz:a*bz;
     const y1=yy*cx-zz*sx,z1=zz*cx+yy*sx,x2=xx*cy+z1*sy;
     frame[3*m]=x2*cz-y1*sz;frame[3*m+1]=x2*sz+y1*cz;frame[3*m+2]=z1*cy-xx*sy;
   }
   frame[9]=r;frame[10]=q;
 }
 function makeMesh(){
   let idx=0;
   for(let i=0;i<=N;i++){
     let t=TAU*i/N;coords(t);
     const r=frame[9],q=frame[10];
     let band=.5+.5*cos(t*3-ttime*.48),move=.5+.5*cos(t*6-ttime*1.1);
     for(let j=0;j<=M;j++){
       let u=ca[j],v=sa[j],a=r*u,b=q*v,x=frame[0]+a*frame[3]+b*frame[6],
       y=frame[1]+a*frame[4]+b*frame[7],z=frame[2]+a*frame[5]+b*frame[8];
       let factor=zoom/(1-z*.038);
       mesh[idx++]=W/2+x*factor;mesh[idx++]=W/2+y*factor;mesh[idx++]=z;
       let nf=1/sqrt(q*q*u*u+r*r*v*v),p=q*u*nf,s=r*v*nf,
         nx=p*frame[3]+s*frame[6],ny=p*frame[4]+s*frame[7],nz=p*frame[5]+s*frame[8];
       let ridge=glint[j],h=nx*-.33+ny*-.75+nz*.56+.028*ridge;
       let fres=1-abs(nz),edge=fres*fres,illum=max(0,h),d=min(1,.68+z*.19),
         ref=nx*.86+ny*.35+nz*.36,bl=pow(max(0,ref),7),
         gleam=pow(max(0,1-abs(h-.68)*4.3),3)*.6+pow(max(0,1-abs(ref+.53)*4.5),3)*.6,
         mix=.5+.5*sin(2*t+u*.62+ny*1.46+ttime*.24),
         cr=pow(max(0,1-abs(ref-.53)*3),2)*.75+bl*.5,
         lift=.05+.29*illum+.4*edge+.16*band+.25*mix+.07*ridge,
         spec=(gleam*.8+pow(illum,10)*.72+edge*edge*.85+cr*.53)*(.85+.15*move);
       let cold=pow(1-mix,3);
       const red=6+ d*((42+138*mix)*lift+spec*(201-110*cold)+48*bl);
       const green=5+d*((43+60*mix+157*cold)*lift+spec*179+cr*35+40*bl);
       const blue=18+d*(70+lift*(155+24*cold)+spec*125+cr*33);
       mesh[idx++]=red;mesh[idx++]=green;mesh[idx++]=blue;mesh[idx++]=nz;
     }
   }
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
 function light(i,z,s,c,trans){
   if(depth[i]>z+.04)return;
   const old=rgba[i],alpha=old>>>24;
   if(alpha<255 && trans<=0)return;
   if(!alpha){rgba[i]=min(255,trans*s*250)<<24 | c;return}
   if(alpha<255){rgba[i]=min(255,alpha+trans*s*128)<<24 | c;return}
   if(trans<0){
     const b=1+s*trans;
     rgba[i]=0xff000000|(((old>>16)&255)*b)<<16|(((old>>8)&255)*b)<<8|(((old&255)*b)|0);
   }else{
     const m=s*trans;
     rgba[i]=0xff000000|min(255,((old>>16)&255)+m*(c>>16))<<16|min(255,((old>>8)&255)+m*((c>>8)&255))<<8|min(255,(old&255)+m*(c&255));
   }
 }
 function line(x,y,z,X,Y,Z,c,s){
   let dx=X-x,dy=Y-y,steps=max(1,Math.ceil(max(abs(dx),abs(dy)))),incr=1/steps;
   dx*=incr;dy*=incr;let dz=(Z-z)*incr;
   for(let k=0;k<steps;k++,x+=dx,y+=dy,z+=dz){
     if(x<0||x>=W-1||y<0||y>=W-1)continue;
     let a=x|0,b=y|0,i=b*W+a,u=x-a,v=y-b;
     light(i,z,(1-u)*(1-v),c,s);light(i+1,z,u*(1-v),c,s);light(i+W,z,(1-u)*v,c,s);light(i+W+1,z,u*v,c,s);
   }
 }
 function draw(time,rx,ry,rz,scale=1){
    ttime=time;cx=cos(rx);sx=sin(rx);cy=cos(ry);sy=sin(ry);cz=cos(rz);sz=sin(rz);zoom=W*.116*scale;
    depth.fill(-10);rgba.fill(0);makeMesh();
    const step=S*(M+1),v=mesh;
    for(let j=0;j<M;j++){
      for(let i=0,a=j*S;i<N;i++,a+=step){
        let b=a+step;
        if(v[a+6]<-.28&&v[b+6]<-.28)continue;
        triangle(a,b,a+S);triangle(b,a+S,b+S);
      }
    }
    for(let j=0;j<M;j++){
      let strand=j%2===0?.48+.25*glint[j]:-.44;
      let col=0xffd9c8;
      for(let i=0,a=j*S;i<N;i++,a+=step){
        let b=a+step;
        if(v[a+6]<-.13)continue;
        let glimmer=.5+.5*sin(i*.066-ttime*1.3+j*.177);
        let f=strand*(.69+.48*glimmer)*(.79+.11*v[a+2]);
        line(v[a],v[a+1],v[a+2],v[b],v[b+1],v[b+2],col,f);
      }
    }
    const old=new Float32Array(3*orbits.length);
    for(let i=0;i<=N;i++){
      let t=i/N*TAU;coords(t);
      for(let j=0;j<orbits.length;j++){
        let o=orbits[j],a=o[0]+.1*sin(t*2+ttime*.34+o[3]),r=o[1]+.09*sin(t*3+o[3]+ttime*.36);
        let u=r*frame[9]*cos(a),v1=r*frame[10]*sin(a),
        z=frame[2]+u*frame[5]+v1*frame[8],mult=zoom/(1-.038*z),
        x=W/2+(frame[0]+u*frame[3]+v1*frame[6])*mult,y=W/2+(frame[1]+u*frame[4]+v1*frame[7])*mult;
        if(i)line(old[j*3],old[j*3+1],old[j*3+2],x,y,z,j%3?0xff8c85:0xffd078,o[2]*(1+.58*cos(t*5+o[3]-ttime)));
        old[j*3]=x;old[j*3+1]=y;old[j*3+2]=z;
      }
    }
    for(let star of stars){
      coords(star[0]+time*.095);
      let a=star[1],r=star[2],u=frame[9]*r*cos(a),w=frame[10]*r*sin(a);
      let z=frame[2]+u*frame[5]+w*frame[8],mult=zoom/(1-.038*z),
      x=W/2+(frame[0]+u*frame[3]+w*frame[6])*mult,y=W/2+(frame[1]+u*frame[4]+w*frame[7])*mult;
      let rad=(.002+.0013*sin(star[4]+ttime*1.7))*W*(.22+star[3]*.62);
      for(let j=max(0,floor(y-rad));j<=min(W-1,y+rad);j++)for(let k=max(0,floor(x-rad));k<=min(W-1,x+rad);k++){
          let lum=1-((k-x)*(k-x)+(j-y)*(j-y))/(rad*rad);
          if(lum>0)light(j*W+k,z,lum,star[3]>.7?0xffe5d4:0xff9c9b,.96);
      }
    }
    return rgba;
 }
 return draw;
}
root.createSculpture=createSculpture;
})(globalThis);
