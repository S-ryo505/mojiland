/* からくりそうち: five physics machines (cannon-es) and their 3D view (three.js).
   The physics part runs without a browser too, so each machine can be tested headless:
     const m = Karakuri.create(i, CANNON); while(!m.done) Karakuri.step(m);
   Units: about 1 unit = 10 cm on the toy table. x right, y up, z toward the camera. */
(function(root){
const COL=['#ff4b5c','#ff9a3c','#ffcf2e','#4fc35a','#3f8cff','#a06bff','#ff6fb5'];
const H=1/120;                 // fixed physics step: same result on every tablet
const MACHINES=[];

function kit(C){
  const world=new C.World({gravity:new C.Vec3(0,-9.82,0)});
  world.broadphase=new C.NaiveBroadphase();
  world.solver.iterations=25;
  world.allowSleep=false;
  const mWood=new C.Material('wood'),mBall=new C.Material('ball'),mDom=new C.Material('domino'),mBlk=new C.Material('block'),mPlank=new C.Material('plank');
  world.defaultContactMaterial.friction=0.35;
  world.defaultContactMaterial.restitution=0.1;
  world.addContactMaterial(new C.ContactMaterial(mWood,mBall,{friction:0.2,restitution:0.3}));
  world.addContactMaterial(new C.ContactMaterial(mBall,mBall,{friction:0.1,restitution:0.7}));
  // dominoes: no friction between them (with friction this engine lets them come to rest leaning), grip on the table
  world.addContactMaterial(new C.ContactMaterial(mDom,mDom,{friction:0,restitution:0}));
  world.addContactMaterial(new C.ContactMaterial(mDom,mWood,{friction:0.6,restitution:0}));
  world.addContactMaterial(new C.ContactMaterial(mDom,mBall,{friction:0.05,restitution:0.2}));
  // tower blocks: slippery everywhere, or the engine stops a heavy ball dead on a light block
  world.addContactMaterial(new C.ContactMaterial(mBlk,mBlk,{friction:0,restitution:0.1}));
  world.addContactMaterial(new C.ContactMaterial(mBlk,mWood,{friction:0,restitution:0.1}));
  world.addContactMaterial(new C.ContactMaterial(mBlk,mBall,{friction:0.05,restitution:0.2}));
  // seesaw plank: dead (non-bouncy) contacts, so every throw is the same
  world.addContactMaterial(new C.ContactMaterial(mPlank,mBall,{friction:0,restitution:0}));
  world.addContactMaterial(new C.ContactMaterial(mPlank,mWood,{friction:0.3,restitution:0}));
  const V=(x,y,z)=>new C.Vec3(x,y,z||0);
  const euler=(x,y,z)=>{const q=new C.Quaternion();q.setFromEuler(x||0,y||0,z||0,'XYZ');return q};
  function body(mass,pos,q,look,mat,type){
    const b=new C.Body({mass,material:mat||mWood,type});
    b.position.copy(pos);if(q)b.quaternion.copy(q);
    b.look=look||{};b.linearDamping=0.02;b.angularDamping=0.02;world.addBody(b);return b;
  }
  const box=(pos,h,o={})=>{const b=body(o.mass||0,pos,o.q,{color:o.color||'#f0b46a',kind:o.kind||'wood'},o.mat,o.type);b.addShape(new C.Box(V(h[0],h[1],h[2])));return b};
  function ball(pos,r,o={}){
    const b=body(o.mass||1,pos,null,{color:o.color||'#3f8cff',kind:'ball'},mBall);
    b.addShape(new C.Sphere(r));b.r=r;b.linearDamping=0.01;b.angularDamping=0.05;return b;
  }
  // a board whose top surface runs from a to b, with side rails; the width axis stays level
  function ramp(a,b,o={}){
    const w=o.w||0.9,t=0.15,rail=o.rail===undefined?0.28:o.rail;
    const d=V(b[0]-a[0],b[1]-a[1],(b[2]||0)-(a[2]||0)),L=d.length(),hz=Math.hypot(d.x,d.z);
    const qy=new C.Quaternion();qy.setFromAxisAngle(V(0,1,0),Math.atan2(-d.z,d.x));
    const qz=new C.Quaternion();qz.setFromAxisAngle(V(0,0,1),Math.atan2(d.y,hz));
    const q=qy.mult(qz),n=q.vmult(V(0,1,0));
    const mid=V((a[0]+b[0])/2,(a[1]+b[1])/2,((a[2]||0)+(b[2]||0))/2).vsub(n.scale(t/2));
    const r=body(0,mid,q,{color:o.color||'#f0b46a',kind:'wood',railColor:o.railColor||'#ff6f91'});
    r.addShape(new C.Box(V(L/2,t/2,w/2)));
    if(rail)[-1,1].forEach(s=>r.addShape(new C.Box(V(L/2,rail/2,0.05)),V(0,t/2+rail/2,s*(w/2+0.05))));
    return r;
  }
  const table=(x0,x1,top,o={})=>box(V((x0+x1)/2,top-0.15,o.z||0),[(x1-x0)/2,0.15,(o.d||2.6)/2],{color:o.color||'#ffe1a8',kind:'table'});
  const domino=(x,z,y0,i)=>box(V(x,y0+0.5,z),[0.08,0.5,0.3],{mass:0.25,color:COL[i%COL.length],kind:'block',mat:mDom});
  function basket(cx,top,cz,o={}){
    const w=o.w||2.2,d=o.d||1.8,h=o.h||1.1,back=o.back||0,y0=top-h,c='#ff9a3c';
    box(V(cx,y0-0.1,cz),[w/2,0.1,d/2],{color:c});
    box(V(cx-w/2,y0+h/2,cz),[0.08,h/2,d/2],{color:c});
    box(V(cx+w/2,y0+(h+back)/2,cz),[0.08,(h+back)/2,d/2],{color:c});
    box(V(cx,y0+h/2,cz-d/2),[w/2,h/2,0.08],{color:c});
    box(V(cx,y0+h/2,cz+d/2),[w/2,h/2,0.08],{color:'#ffd7a8',kind:'glass'});
    return {cx,top,cz,y0,inside:p=>Math.abs(p.x-cx)<w/2&&Math.abs(p.z-cz)<d/2&&p.y<top&&p.y>y0-0.3};
  }
  const tilt=b=>{const u=b.quaternion.vmult(V(0,1,0));return u.y};   // 1 = standing, 0 = lying
  return {C,world,V,euler,body,box,ball,ramp,table,domino,basket,tilt,mBall,mWood,mDom,mBlk,mPlank};
}

/* ---------- 1. ドミノ: a ramp launches the ball into ten dominoes; the last one knocks a ball into the basket ---------- */
MACHINES.push({name:'ドミノ',build(k){
  const {V,box,ball,ramp,table,domino,basket,tilt}=k;
  table(-1.6,11.7,0);
  const S=k.S||[3.2,1.2];
  ramp([-0.9,S[0]],[2.6,S[1]]);ramp([2.6,S[1]],[4.25,0.62],{rail:0.2});
  box(V(1.0,S[1]/2+0.4,0),[0.12,S[1]/2+0.4,0.12],{color:'#c9874a'});box(V(3.3,0.4,0),[0.12,0.4,0.12],{color:'#c9874a'});
  const b1=ball(V(-0.5,S[0]+0.33,0),0.28,{mass:k.B1||0.6,color:'#ff4b5c'});
  const D=[];for(let i=0;i<10;i++)D.push(domino(5.0+i*0.55,0,0,i));
  // the target ball waits on a raised platform, out of reach of fallen dominoes; the last domino's top knocks it down the chute
  box(V(11.0,0.25,0),[0.3,0.25,0.45],{color:'#a06bff'});
  [-1,1].forEach(z=>box(V(11.0,0.6,z*0.5),[0.3,0.1,0.05],{color:'#ff6f91'}));
  const b2=ball(V(11.02,0.76,0),0.25,{mass:0.3,color:'#3f8cff'});
  ramp([11.3,0.5],[13.85,-0.35],{rail:0.3,color:'#b5f0a0'});box(V(12.6,-0.6,-0.6),[0.12,0.6,0.08],{color:'#c9874a'});
  const goal=basket(14.6,-0.6,0,{w:2.6,back:0.8});
  let fallen=0,lastFall=0;
  return {goal,target:b2,focus:b1,
    update(m){
      while(fallen<D.length&&tilt(D[fallen])<0.75){fallen++;lastFall=m.t;m.cue('num',fallen);m.focus=D[fallen-1];if(fallen===1)m.cue('go');}
      if(fallen===D.length&&m.focus!==b2&&m.t-lastFall>0.25)m.focus=b2;
    },
    nudge(m){
      if(fallen>0&&fallen<D.length){D[fallen].applyImpulse(V(0.35,0,0),V(0,0.45,0));return true}
      return false;
    }};
}});

/* ---------- 2. ジグザグ: four zigzag ramps down, bounce down the stairs, crash through a block tower ---------- */
MACHINES.push({name:'ジグザグ',build(k){
  const {V,box,ball,ramp,table,basket}=k;
  table(-1.6,6.7,0);
  box(V(-1.0,5.25,0),[0.1,5.25,0.75],{color:'#bfe9ff',kind:'glass'});
  box(V(6.05,5.75,0),[0.1,4.75,0.75],{color:'#bfe9ff',kind:'glass'});
  ramp([-0.5,9.6],[5.0,8.3],{color:'#ffd27a'});
  ramp([5.6,7.4],[0.1,6.1],{color:'#ffb3c7'});
  ramp([-0.5,5.2],[5.0,3.9],{color:'#b5f0a0'});
  ramp([5.6,3.0],[0.1,1.7],{color:'#b9dcff'});
  ramp([-0.75,0.75],[5.0,0.0],{color:'#e3d0ff'});
  const b=ball(V(-0.1,10.0,0),0.28,{mass:2,color:'#ff4b5c'});
  const yF=-1.75,T=[];
  for(let s=1;s<=5;s++){const x0=6.7+0.75*(s-1),x1=s===5?15.5:x0+0.75,top=-0.35*s,bot=yF-0.3;
    box(V((x0+x1)/2,(top+bot)/2,0),[(x1-x0)/2,(top-bot)/2,1.3],{color:s%2?'#ffe1a8':'#ffd08a',kind:'table'});}
  [[-0.5,0],[0,0],[0.5,0],[-0.25,1],[0.25,1],[0,2]].forEach(([z,row],i)=>T.push(box(V(12.0,yF+0.245+row*0.49,z),[0.24,0.24,0.24],{mass:0.15,color:COL[i],kind:'block',mat:k.mBlk})));
  const goal=basket(16.7,-2.3,0,{w:2.6,back:0.8});
  let phase=0;
  return {goal,target:b,focus:b,
    update(m){
      if(phase===0&&b.position.y<9.3){phase=1;m.cue('go');}
      if(phase===1&&b.position.x>6.8){phase=2;m.cue('down');}
      if(phase===2&&b.position.x>11.4){phase=3;m.cue('boom');}
    }};
}});

/* ---------- 3. エレベーター: roll into the lift, ride up, roll out and zigzag down ---------- */
MACHINES.push({name:'エレベーター',build(k){
  const {C,V,box,ball,ramp,table,basket,euler,body}=k;
  table(-1.6,3.95,0);
  ramp([-0.9,2.3],[3.4,0.02]);box(V(1.0,0.6,0),[0.12,0.6,0.12],{color:'#c9874a'});
  const b=ball(V(-0.5,2.65,0),0.28,{mass:1,color:'#ff4b5c'});
  const q=euler(0,0,-0.07),KIN=C.Body.KINEMATIC;
  const car=body(0,V(4.75,0,0),q,{color:'#3f8cff',kind:'wood',railColor:'#8fd0ff'},null,KIN);
  car.addShape(new C.Box(V(0.75,0.06,0.62)));
  [-1,1].forEach(s=>car.addShape(new C.Box(V(0.75,0.35,0.05)),V(0,0.41,s*0.67)));
  // floor top at the entry edge sits just under the table top
  const entry=car.position.vadd(q.vmult(V(-0.75,0.06,0)));car.position.y-=entry.y+0.02;
  const gate=body(0,car.position.vadd(q.vmult(V(0.81,0.45,0))),q,{color:'#ffcf2e',kind:'wood'},k.mPlank,KIN);   // dead stop: the ball does not bounce back out
  gate.addShape(new C.Box(V(0.06,0.45,0.62)));
  const RISE=5.0,topY=car.position.y+RISE;
  box(V(4.75,-0.9,0),[0.8,0.1,0.8],{color:'#8a8a9a'});   // shaft floor
  const endTop=topY+q.vmult(V(0.75,0.06,0)).y;
  box(V(3.85,3.0,-0.9),[0.1,3.2,0.1],{color:'#8a8a9a'});box(V(5.65,3.0,-0.9),[0.1,3.2,0.1],{color:'#8a8a9a'});
  ramp([5.62,endTop-0.03],[9.7,endTop-0.8],{color:'#ffd27a'});
  box(V(10.45,4.2,0),[0.1,2.0,0.75],{color:'#bfe9ff',kind:'glass'});
  ramp([10.2,3.35],[6.95,2.45],{color:'#ffb3c7'});
  box(V(5.9,1.9,0),[0.1,1.9,0.75],{color:'#bfe9ff',kind:'glass'});
  ramp([6.2,1.35],[10.6,0.45],{color:'#b5f0a0'});
  box(V(8.2,0.45,0),[0.12,0.45,0.12],{color:'#c9874a'});
  const goal=basket(11.0,0.0,0,{w:2.4,back:0.6});
  let phase=0,inside=0,tOpen=0;
  return {goal,target:b,focus:b,
    update(m,h){
      if(phase===0){
        const local=b.position.x>4.6&&b.position.x<5.6&&Math.abs(b.position.y-car.position.y)<0.8;
        inside=local&&b.velocity.length()<1.2?inside+h:0;
        if(inside>0.6){phase=1;car.velocity.set(0,1.3,0);gate.velocity.set(0,1.3,0);m.cue('up');}
      }else if(phase===1&&car.position.y>=topY){
        car.velocity.set(0,0,0);gate.velocity.set(0,3,0);phase=2;tOpen=m.t;
      }else if(phase===2&&m.t-tOpen>0.45){gate.velocity.set(0,0,0);phase=3;}
      else if(phase===3&&b.position.x>9.9){phase=4;m.cue('down');}
    },
    nudge(m){return phase===1||phase===2}};
}});

/* ---------- 4. ふりこ: the ball releases a pendulum, which strikes a second ball over a hill ---------- */
MACHINES.push({name:'ふりこ',build(k){
  const {C,V,box,ball,ramp,table,basket,body}=k;
  table(-1.6,15.0,0);
  ramp([-0.9,3.3],[3.6,0.02]);box(V(1.2,1.0,0),[0.12,1.0,0.12],{color:'#c9874a'});
  box(V(5.9,0.22,0),[0.1,0.22,0.75],{color:'#ff6f91'});
  const b1=ball(V(-0.5,3.65,0),0.28,{mass:1,color:'#ff4b5c'});
  const P=V(8.0,4.3,0),L=3.75,phi=0.95;
  const anchor=body(0,P,null,{color:'#8a8a9a',kind:'wood'});anchor.addShape(new C.Sphere(0.15));
  box(V(8.0,4.75,-0.6),[0.12,0.45,0.12],{color:'#8a8a9a'});box(V(8.0,2.2,-1.0),[0.12,2.2,0.12],{color:'#8a8a9a'});
  const bob=body(0,V(P.x-L*Math.sin(phi),P.y-L*Math.cos(phi),0),null,{color:'#ffcf2e',kind:'ball'},k.mBall);
  bob.addShape(new C.Sphere(0.45));bob.r=0.45;bob.pivot=P;
  const b2=ball(V(8.0+0.45+0.3+0.03,0.3,0),0.3,{mass:1,color:'#3f8cff'});
  ramp([10.0,0.0],[12.0,0.62],{rail:0.22});ramp([12.0,0.62],[14.0,0.0],{rail:0.22});
  const goal=basket(16.3,-0.6,0,{w:2.8,back:1.6});
  let phase=0;
  return {goal,target:b2,focus:b1,bob,
    update(m){
      if(phase===0&&b1.position.x>4.6){
        phase=1;bob.type=C.Body.DYNAMIC;bob.mass=2;bob.updateMassProperties();bob.wakeUp();
        const pivotLocal=P.vsub(bob.position);
        k.world.addConstraint(new C.PointToPointConstraint(bob,pivotLocal,anchor,V(0,0,0)));
        m.focus=bob;m.cue('go');
      }
      if(phase===1&&b2.velocity.x>0.5){phase=2;m.focus=b2;m.cue('boom');}
      if(phase===2&&b2.position.x>11.4){phase=3;m.cue('up');}
      if(phase===3&&b2.position.x>12.3){phase=4;m.cue('down');}
    },
    nudge(m){return phase<2}};
}});

/* ---------- 5. シーソー: a heavy ball drops on one end of a catapult and flings a light ball into a catch box ----------
   The plank is wide: the heavy ball comes down a funnel and tube on its front half (z>0),
   the light ball flies from its back half (z<0), so the flight never meets the tube. */
MACHINES.push({name:'シーソー',build(k){
  const {C,V,box,ball,ramp,table,basket,body,euler}=k;
  const CX=k.CX||14.1,CY=k.CY||2.4,STOP=k.STOP||0.75,DX=k.DX||6.6,TOPY=k.TOPY||5.8,ZF=0.55,ZB=-0.55;
  table(-1.6,21.2,0,{d:3.2});
  const P=V(5.0,1.85,0),half=2.3,ang=0.33;
  // a red ball rolls down into a cup; that trips the trapdoor, and the heavy ball falls straight onto the seesaw
  ramp([-0.9,TOPY+2.0,ZF],[4.9,TOPY+0.75,ZF],{color:'#ffd27a',w:0.9});
  box(V(1.0,(TOPY+1.4)/2,ZF+0.6),[0.1,(TOPY+1.4)/2,0.1],{color:'#c9874a'});
  const cupX=5.45,cupY=TOPY+0.1;
  box(V(cupX,cupY,ZF),[0.45,0.06,0.5],{color:'#ff6f91'});box(V(cupX+0.5,cupY+0.35,ZF),[0.05,0.4,0.5],{color:'#ff6f91'});
  [-1,1].forEach(sd=>box(V(cupX,cupY+0.25,ZF+sd*0.5),[0.45,0.25,0.04],{color:'#bfe9ff',kind:'glass'}));
  box(V(cupX,(cupY+1.0)/2-0.5,ZF+0.6),[0.1,(cupY-0.05)/2,0.1],{color:'#c9874a'});
  const starter=ball(V(-0.5,TOPY+2.35,ZF),0.26,{mass:0.6,color:'#ff4b5c'});
  const trap=body(0,V(DX,TOPY-0.06,ZF),null,{color:'#4fc35a',kind:'wood'},k.mPlank,C.Body.KINEMATIC);
  trap.addShape(new C.Box(V(0.45,0.06,0.45)));
  box(V(DX+0.5,TOPY+0.4,ZF),[0.05,0.45,0.5],{color:'#4fc35a'});box(V(DX,TOPY+0.4,ZF+0.5),[0.45,0.45,0.04],{color:'#bfe9ff',kind:'glass'});
  box(V(DX+0.55,(TOPY+0.85)/2,ZF+0.6),[0.1,(TOPY+0.85)/2,0.1],{color:'#c9874a'});
  const heavy=ball(V(DX,TOPY+0.35,ZF),0.34,{mass:k.HM||5,color:'#5b2f1d'});
  const post=body(0,P,null,{color:'#8a8a9a',kind:'wood'});post.addShape(new C.Box(V(0.12,0.12,1.12)));post.collisionResponse=false;
  [-1,1].forEach(sd=>box(V(5.0,0.7,sd*1.2),[0.12,1.15,0.08],{color:'#8a8a9a'}));
  const plank=body(1.4,P,euler(0,0,ang),{color:'#ffcf2e',kind:'wood',railColor:'#ff9a3c'},k.mPlank);
  plank.addShape(new C.Box(V(half,0.08,1.0)));
  plank.addShape(new C.Box(V(0.05,0.2,1.0)),V(-half+0.02,0.26,0));          // lip at the launching end
  plank.addShape(new C.Box(V(0.5,0.12,0.04)),V(-half+0.5,0.2,0));           // keeps the light ball on the back half
  k.world.addConstraint(new C.HingeConstraint(post,plank,{pivotA:V(0,0,0),axisA:V(0,0,1),pivotB:V(0,0,0),axisB:V(0,0,1),collideConnected:false}));
  const qa=euler(0,0,ang),lowEnd=P.vadd(qa.vmult(V(-half,0,0)));
  box(V(lowEnd.x,(lowEnd.y-0.1)/2,0),[0.25,(lowEnd.y-0.1)/2,1.0],{color:'#c9874a'});
  const qs=euler(0,0,-STOP),stopC=P.vadd(qs.vmult(V(-0.9,0.08+0.14,0)));
  box(stopC,[0.18,0.14,1.05],{q:qs,color:'#ff4b5c'});
  const light=ball(P.vadd(qa.vmult(V(-half+0.32,0.32,0))).vadd(V(0,0,ZB)),0.24,{mass:k.LM||0.15,color:'#3f8cff'});
  // catch box
  const CZ=ZB;
  box(V(CX,CY,CZ),[1.9,0.1,1.1],{q:euler(0,0,-0.08),color:'#b5f0a0'});
  box(V(CX+2.0,CY+2.1,CZ),[0.1,1.4,1.1],{color:'#bfe9ff',kind:'glass'});
  box(V(CX,CY+0.55,CZ-1.15),[1.9,0.55,0.05],{color:'#bfe9ff',kind:'glass'});box(V(CX,CY+0.55,CZ+1.15),[1.9,0.55,0.05],{color:'#bfe9ff',kind:'glass'});
  box(V(CX-1.95,CY+0.3,CZ),[0.06,0.3,1.1],{color:'#b5f0a0'});
  box(V(CX,CY/2,CZ),[0.12,CY/2,0.12],{color:'#c9874a'});
  const exitY=CY-0.08*1.9-0.05;
  ramp([CX+1.85,exitY,CZ],[CX+4.4,exitY-0.7,CZ],{color:'#ffd27a'});
  const goal=basket(CX+5.4,exitY-1.0,CZ,{w:2.2,back:0.6,h:0.9});
  let phase=0;
  let opened=-1;
  return {goal,target:light,focus:starter,
    update(m){
      if(phase===0&&starter.position.x>cupX-0.4&&starter.position.y<cupY+0.6){phase=1;opened=m.t;trap.velocity.set(0,0,-6);m.focus=heavy;m.cue('go');}
      if(phase===1&&opened>=0&&m.t-opened>0.25){trap.velocity.set(0,0,0);opened=-1;}
      if(phase===1&&light.velocity.y>1.5){phase=2;m.focus=light;m.cue('jump');}
      if(phase===2&&light.position.x>CX+1.7&&light.position.y<CY+0.6){phase=3;m.cue('down');}
    },
    nudge(m){return false}};
}});

/* ---------- running a machine ---------- */
function create(i,C,opt){
  const k=Object.assign(kit(C),opt||{}),spec=MACHINES[((i%MACHINES.length)+MACHINES.length)%MACHINES.length];
  const m=Object.assign({world:k.world,C,name:spec.name,t:0,done:false,forced:false,nudges:0,stall:0,cues:[]},spec.build(k));
  m.cue=(type,arg)=>m.cues.push({type,arg,t:m.t});
  return m;
}
function step(m){
  m.world.step(H);m.t+=H;
  if(m.update)m.update(m,H);
  if(m.done)return;
  if(m.goal.inside(m.target.position)){m.done=true;m.doneAt=m.t;m.cue('bell');return;}
  const f=m.focus;
  if(f&&f.type===m.C.Body.DYNAMIC){
    m.stall=f.velocity.length()<0.1?m.stall+H:0;
    if(m.stall>2.5){m.stall=0;m.nudges++;
      if(!(m.nudge&&m.nudge(m)))f.applyImpulse(new m.C.Vec3(1.2*f.mass,0.6*f.mass,0));}   // impulse at the centre
  }
  if(m.t>45||m.target.position.y<m.goal.y0-4){m.done=true;m.forced=true;m.doneAt=m.t;m.cue('bell');}
}

/* ---------- 3D view ---------- */
function view(el,m,T,onCue){
  const W=()=>Math.max(1,el.clientWidth),Hh=()=>Math.max(1,el.clientHeight);
  const r=new T.WebGLRenderer({antialias:true});
  r.setPixelRatio(Math.min(devicePixelRatio,1.5));r.outputEncoding=T.sRGBEncoding;
  r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
  r.domElement.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block;border-radius:26px';
  el.appendChild(r.domElement);
  const scene=new T.Scene();scene.background=new T.Color('#bfe9ff');
  const cam=new T.PerspectiveCamera(42,1,0.1,200);
  scene.add(new T.HemisphereLight(0xffffff,0xb8e0a0,0.7));
  const sun=new T.DirectionalLight(0xffffff,0.75);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);scene.add(sun.target);

  const mats={};
  const matFor=(kind,color)=>{const key=kind+color;if(mats[key])return mats[key];
    const c=new T.Color(color);let mt;
    if(kind==='glass')mt=new T.MeshStandardMaterial({color:c,transparent:true,opacity:0.28,roughness:0.1,depthWrite:false});
    else if(kind==='ball')mt=new T.MeshStandardMaterial({color:c,roughness:0.22,metalness:0.25});
    else if(kind==='table')mt=new T.MeshStandardMaterial({color:c,roughness:0.85});
    else mt=new T.MeshStandardMaterial({color:c,roughness:0.55});
    return mats[key]=mt;};
  const box0=new T.Box3(),pairs=[];
  m.world.bodies.forEach(b=>{
    const g=new T.Group();
    b.shapes.forEach((s,i)=>{
      let geo;
      if(s.type===m.C.Shape.types.BOX){const e=s.halfExtents;geo=new T.BoxGeometry(e.x*2,e.y*2,e.z*2);}
      else if(s.type===m.C.Shape.types.SPHERE)geo=new T.SphereGeometry(s.radius,32,20);
      else return;
      const color=i>0&&b.look.railColor?b.look.railColor:b.look.color;
      const mesh=new T.Mesh(geo,matFor(b.look.kind,color));
      mesh.castShadow=b.look.kind!=='glass';mesh.receiveShadow=true;
      const o=b.shapeOffsets[i],q=b.shapeOrientations[i];mesh.position.set(o.x,o.y,o.z);mesh.quaternion.set(q.x,q.y,q.z,q.w);
      g.add(mesh);
    });
    g.position.copy(b.position);g.quaternion.copy(b.quaternion);scene.add(g);pairs.push([b,g]);
    if(b.mass===0&&b.look.kind!=='glass'){g.updateMatrixWorld(true);box0.expandByObject(g);}
  });
  // pendulum rod, bell over the basket, grass under the table
  let rod=null;
  if(m.bob){rod=new T.Mesh(new T.CylinderGeometry(0.05,0.05,1,10),matFor('wood','#8a8a9a'));rod.castShadow=true;scene.add(rod);}
  const bell=new T.Group();
  const bellBody=new T.Mesh(new T.CylinderGeometry(0.12,0.55,0.75,24,1,true),new T.MeshStandardMaterial({color:'#ffcf2e',metalness:0.6,roughness:0.25,side:T.DoubleSide}));
  const bellTop=new T.Mesh(new T.SphereGeometry(0.14,16,10),bellBody.material);bellTop.position.y=0.4;
  const clap=new T.Mesh(new T.SphereGeometry(0.1,12,8),matFor('wood','#c99a10'));clap.position.y=-0.38;
  bellBody.position.y=0;bell.add(bellBody,bellTop,clap);
  const bellPivot=new T.Group();bellPivot.position.set(m.goal.cx,m.goal.top+2.4,m.goal.cz);bell.position.y=-0.45;bellPivot.add(bell);scene.add(bellPivot);
  const pole=new T.Mesh(new T.CylinderGeometry(0.06,0.06,2.9,10),matFor('wood','#8a8a9a'));pole.position.set(m.goal.cx,m.goal.top+1.0,m.goal.cz-1.2);scene.add(pole);
  const arm=new T.Mesh(new T.BoxGeometry(0.1,0.1,1.25),pole.material);arm.position.set(m.goal.cx,m.goal.top+2.45,m.goal.cz-0.6);scene.add(arm);
  box0.expandByPoint(new T.Vector3(m.goal.cx,m.goal.top+2.9,0));
  const ground=new T.Mesh(new T.PlaneGeometry(200,200),new T.MeshStandardMaterial({color:'#8fdc6e',roughness:1}));
  ground.rotation.x=-Math.PI/2;ground.position.y=box0.min.y-1.2;ground.receiveShadow=true;scene.add(ground);
  const center=box0.getCenter(new T.Vector3()),size=box0.getSize(new T.Vector3());
  sun.position.set(center.x-6,center.y+18,center.z+10);sun.target.position.copy(center);
  const sc=sun.shadow.camera,R=Math.max(size.x,size.y)*0.7+2;sc.left=-R;sc.right=R;sc.top=R;sc.bottom=-R;sc.near=1;sc.far=60;sc.updateProjectionMatrix();

  // camera: the whole machine first, then follow the action, then the basket
  const tmp=new T.Vector3(),look=center.clone(),pos=new T.Vector3();
  function overview(out){const a=W()/Hh(),t=Math.tan(cam.fov*Math.PI/360),d=Math.max(size.y/2/t,size.x/2/(t*a))*1.08+2;out.set(center.x,center.y+size.y*0.1,center.z+d);return out;}
  overview(pos);cam.position.copy(pos);cam.lookAt(look);
  let running=false,acc=0,last=performance.now(),raf=0,bellT=-1,alive=true;
  const seen=new Set();
  // a small click when two things hit each other hard (louder for harder hits)
  const onHit=e=>{if(!running||!e.bodyA||!e.bodyB)return;const v=e.bodyA.velocity.vsub(e.bodyB.velocity).length();if(v>1.5)m.cues.push({type:'tick',arg:Math.min(1,v/8),t:m.t});};
  m.world.addEventListener('beginContact',onHit);
  function frame(now){
    if(!alive)return;
    const dt=Math.min(0.1,(now-last)/1000);last=now;
    if(running&&!m.done){acc+=dt;let n=0;while(acc>=H&&n<10){step(m);acc-=H;n++;}if(n===10)acc=0;}
    else if(running&&m.done&&m.t-m.doneAt<3){acc+=dt;while(acc>=H){m.world.step(H);m.t+=H;acc-=H;}}
    while(m.cues.length){const c=m.cues.shift();if(c.type==='bell')bellT=0;onCue&&onCue(c);}
    pairs.forEach(([b,g])=>{g.position.copy(b.position);g.quaternion.copy(b.quaternion);});
    if(rod){const p=m.bob.position,P=m.bob.pivot;rod.position.set((p.x+P.x)/2,(p.y+P.y)/2,(p.z+P.z)/2);const len=Math.hypot(p.x-P.x,p.y-P.y,p.z-P.z);rod.scale.set(1,len,1);rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),tmp.set(P.x-p.x,P.y-p.y,P.z-p.z).normalize());}
    if(bellT>=0){bellT+=dt;bellPivot.rotation.z=Math.sin(bellT*14)*0.5*Math.max(0,1-bellT/2.5);}
    // camera target
    const a=W()/Hh(),far=a<1?14:11;
    if(!running){overview(tmp);pos.lerp(tmp,0.08);look.lerp(center,0.08);}
    else if(m.done){tmp.set(m.goal.cx-1.5,m.goal.top+2.5,m.goal.cz+far);pos.lerp(tmp,0.04);look.lerp(tmp.set(m.goal.cx,m.goal.top+0.8,m.goal.cz),0.05);}
    else{const f=m.focus.position;tmp.set(f.x+1.2,f.y+2.4,f.z+far);pos.lerp(tmp,0.05);look.lerp(tmp.set(f.x+0.6,f.y,f.z),0.08);}
    cam.position.copy(pos);cam.lookAt(look);
    if(r.domElement.width!==Math.round(W()*r.getPixelRatio())||r.domElement.height!==Math.round(Hh()*r.getPixelRatio())){r.setSize(W(),Hh(),false);cam.aspect=W()/Hh();cam.updateProjectionMatrix();}
    r.render(scene,cam);raf=requestAnimationFrame(frame);
  }
  r.setSize(W(),Hh(),false);cam.aspect=W()/Hh();cam.updateProjectionMatrix();
  raf=requestAnimationFrame(frame);
  return {
    start(){running=true;last=performance.now();},
    dispose(){alive=false;m.world.removeEventListener('beginContact',onHit);cancelAnimationFrame(raf);scene.traverse(o=>{if(o.geometry)o.geometry.dispose();});Object.values(mats).forEach(x=>x.dispose());r.dispose();try{r.forceContextLoss();}catch(e){}r.domElement.remove();}
  };
}

const K={COUNT:MACHINES.length,NAMES:MACHINES.map(x=>x.name),create,step,view,H};
root.Karakuri=K;
if(typeof module!=='undefined')module.exports=K;
})(typeof window!=='undefined'?window:globalThis);
