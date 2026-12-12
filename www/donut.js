/* ドーナツくん 3D character, as a reusable part.
   makeDonut(container) builds the character into the container and returns controls:
   setExpr(name) play(action) hold(action) talk(on) look(x,y) setColor(hex) setHat(key) setChest(key) setDeco(hex)
   setGlasses(key) setHold(key) setShoes(hex) setGloves(hex) setTopping(key) turn(angle) dispose() */
window.makeDonut=function(stage,opt){
opt=opt||{};
if(!window.THREE)return null;
const CM=THREE.ColorManagement;
if(CM){if('enabled' in CM)CM.enabled=true;else CM.legacyMode=false;}
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
const PI=Math.PI;

const renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.toneMapping=THREE.NoToneMapping; // keeps the swatch colours true (lights tuned so the front reads as the chosen hex)
stage.appendChild(renderer.domElement);
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(32,1,0.1,100);
scene.add(new THREE.HemisphereLight(0xffffff,0xfff4ea,0.47));
const key=new THREE.DirectionalLight(0xffffff,0.68);key.position.set(-3,5,6);scene.add(key);
const rim=new THREE.DirectionalLight(0xffffff,0.6);rim.position.set(4,3,-5);scene.add(rim);
const fill=new THREE.DirectionalLight(0xffffff,0.2);fill.position.set(3,-2,4);scene.add(fill);

/* ---------- donut body: standing torus, hole shifted down to read as a mouth ---------- */
const NU=200,NV=72;
// superellipse radius from the hole centre: top half and bottom half get their own shape
const sup=(u,A,Bt,Bb,nt,nb)=>{const up=Math.sin(u)>=0,B=up?Bt:Bb,n=up?nt:nb;return Math.pow(Math.pow(Math.abs(Math.cos(u)/A),n)+Math.pow(Math.abs(Math.sin(u)/B),n),-1/n)};
const RO=1.6,CY=0.026;                        // round body, its centre sits a little above the mouth
const rIn=u=>sup(u,0.466,0.138,0.406,4,2);     // mouth: wide flat top, round bottom (D shape)
const rOut=u=>CY*Math.sin(u)+Math.sqrt(RO*RO-(CY*Math.cos(u))**2); // circle of radius RO centred at (0,CY)
const P=(u,v)=>{
  const ri=rIn(u),ro=rOut(u),c=(ri+ro)/2,a=(ro-ri)/2,b=0.66,q=c+a*Math.cos(v);
  return V(q*Math.cos(u),q*Math.sin(u),b*Math.sin(v));
};
const E=1e-4;
const N=(f,u,v)=>{const a=f(u+E,v).sub(f(u-E,v)),b=f(u,v+E).sub(f(u,v-E));return a.cross(b).normalize()};
const icingTh=u=>-0.16+0.12*Math.sin(5*u+0.7)+0.06*Math.sin(13*u+2);
const ice=(u,v)=>smooth(icingTh(u),icingTh(u)+0.07,Math.sin(v))*smooth(-0.97,-0.9,Math.cos(v)); // thin dough lip inside the mouth
const S=(u,v)=>P(u,v).add(N(P,u,v).multiplyScalar(0.045*ice(u,v)));

const cnt=(NU+1)*(NV+1);
const pos=new Float32Array(cnt*3),nor=new Float32Array(cnt*3),col=new Float32Array(cnt*3),UV=[];
for(let i=0;i<=NU;i++)for(let j=0;j<=NV;j++){
  const u=i/NU*2*PI,v=j/NV*2*PI,k=i*(NV+1)+j,p=S(u,v),n=N(S,u,v);
  pos.set([p.x,p.y,p.z],k*3);nor.set([n.x,n.y,n.z],k*3);UV.push([u,v]);
}
const idx=[];
for(let i=0;i<NU;i++)for(let j=0;j<NV;j++){
  const a=i*(NV+1)+j,b=(i+1)*(NV+1)+j,c=a+1,d=b+1;idx.push(a,b,c,b,d,c);
}
const geo=new THREE.BufferGeometry();
geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));
geo.setAttribute('color',new THREE.BufferAttribute(col,3));
geo.setIndex(idx);
const doughA=new THREE.Color('#b8621f'),doughB=new THREE.Color('#f2a94e');
function paint(hex){
  const ic=new THREE.Color(hex),c=new THREE.Color();
  UV.forEach(([u,v],k)=>{
    const s=Math.sin(v),band=Math.exp(-(s*s)/0.05);
    c.copy(doughA).lerp(doughB,band*0.85).lerp(ic,ice(u,v));
    col[k*3]=c.r;col[k*3+1]=c.g;col[k*3+2]=c.b;
  });
  geo.attributes.color.needsUpdate=true;
}
const bodyMat=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:0.42,clearcoat:0.55,clearcoatRoughness:0.3});
const donut=new THREE.Mesh(geo,bodyMat);

const char=new THREE.Group(),body=new THREE.Group();
// head turns about the round body's centre, so its outline (and the legs' join) never moves
const head=new THREE.Group(),headIn=new THREE.Group();
head.position.y=CY;headIn.position.y=-CY;
char.add(body);body.add(head);head.add(headIn);headIn.add(donut);scene.add(char);
const rc=new THREE.Raycaster();
// shoot a ray at the body and return the surface point and normal (pushed out by off)
const at=(o,d,off)=>{rc.set(o,d.clone().normalize());const h=rc.intersectObject(donut)[0];const n=h.face.normal.clone();return{p:h.point.clone().add(n.clone().multiplyScalar(off)),n}};
const front=(x,y,off)=>at(V(x,y,6),V(0,0,-1),off);
const face=(obj,n,k)=>obj.quaternion.setFromUnitVectors(V(0,0,1),n.clone().lerp(V(0,0,1),k).normalize());

/* ---------- eyes (big white, dark red-brown iris, black pupil, highlight) ---------- */
const mat=(c,r=0.35)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
const sph=(r,m)=>new THREE.Mesh(new THREE.SphereGeometry(r,40,28),m);
const eyes=[];
// proportions measured from the reference: eye radius ER, iris 0.714 ER, pupil 0.507 ER, highlight 0.16 ER at 0.46 ER above
const ER=0.325;
const eyeSpots=[[-0.541,0.864],[0.541,0.864]];
const eyeGeo=new THREE.SphereGeometry(ER,48,32);
{const pa=eyeGeo.attributes.position,uv=eyeGeo.attributes.uv;for(let i=0;i<pa.count;i++)uv.setXY(i,pa.getX(i)/ER*0.5+0.5,pa.getY(i)/ER*0.5+0.5);}
const eyeC=[],eyeN=[];
eyeSpots.forEach(([x,y])=>{
  const cv=document.createElement('canvas');cv.width=cv.height=256;
  const tex=new THREE.CanvasTexture(cv);tex.encoding=THREE.sRGBEncoding;
  const g=new THREE.Group(),lid=new THREE.Group();
  const w=new THREE.Mesh(eyeGeo,new THREE.MeshStandardMaterial({map:tex,roughness:0.3}));w.scale.set(1,1,0.35);
  lid.add(w);g.add(lid);
  const s=front(x,y,-0.01);g.position.copy(s.p);face(g,s.n,0.4);
  headIn.add(g);eyes.push({lid,ctx:cv.getContext('2d'),tex,side:x<0?-1:1,x,y});eyeC.push(s.p);eyeN.push(s.n);
});

/* ---------- expressions: drawn on the eye surface, so the face proportions never change ----------
   eye radius = 1 in these drawings; iris 0.714, pupil 0.507, highlight 0.16 (measured from the reference) */
let bodyHex='#e93325',expr='normal',gaze={x:0,y:0},drawKey='';
const shade=(h,k)=>{const n=parseInt(h.slice(1),16),f=c=>Math.round(Math.min(255,Math.max(0,c*(1+k))));return `rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`};
function drawEye(e,ex,t){
  const c=e.ctx,K=128,X=v=>128+v*K,Y=v=>128-v*K,inn=-e.side,DARK='#2b0603',IRIS='#6e170b';
  const disc=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(X(x),Y(y),r*K,0,7);c.fill()};
  const line=(w,col)=>{c.lineWidth=w*K;c.lineCap='round';c.lineJoin='round';c.strokeStyle=col;c.stroke()};
  const ball=(ir=0.714,pr=0.507,dy=0)=>{const gx=gaze.x*0.12,gy=gaze.y*0.1+dy-0.03,k=ir/0.714;
    disc(gx,gy,ir,IRIS);disc(gx,gy-0.02*k,pr,DARK);disc(gx-0.01,gy+0.49*k,0.16*k,'#fffdf6')};
  const upperLid=(yo,yi)=>{const y=x=>yo+(yi-yo)*(x*inn+1)/2;
    c.beginPath();c.moveTo(X(-1.2),Y(y(-1.2)));c.lineTo(X(1.2),Y(y(1.2)));c.lineTo(X(1.2),Y(1.3));c.lineTo(X(-1.2),Y(1.3));c.closePath();
    c.fillStyle=bodyHex;c.fill();c.beginPath();c.moveTo(X(-1.2),Y(y(-1.2)));c.lineTo(X(1.2),Y(y(1.2)));line(0.07,shade(bodyHex,-0.4))};
  c.fillStyle='#fffdf6';c.fillRect(0,0,256,256);
  if(ex==='normal')ball();
  else if(ex==='smile'){ball();disc(0,-1.27,0.92,bodyHex);c.beginPath();c.arc(X(0),Y(-1.27),0.92*K,-PI*0.78,-PI*0.22);line(0.07,shade(bodyHex,-0.4));disc(0.3,-0.05,0.07,'#fffdf6');}
  else if(ex==='happy'){c.beginPath();c.arc(X(0),Y(-0.22),0.5*K,PI+0.5,2*PI-0.5);line(0.17,DARK);}
  else if(ex==='squeeze'){c.beginPath();c.moveTo(X(-inn*0.3),Y(0.34));c.lineTo(X(inn*0.32),Y(0));c.lineTo(X(-inn*0.3),Y(-0.34));line(0.17,DARK);}
  else if(ex==='dizzy'){c.beginPath();const d=e.side;for(let i=0;i<=120;i++){const th=i/120*5*PI,r=0.05+0.52*th/(5*PI),a=th*d+t*5*d;i?c.lineTo(X(r*Math.cos(a)),Y(r*Math.sin(a))):c.moveTo(X(r*Math.cos(a)),Y(r*Math.sin(a)));}line(0.1,DARK);}
  else if(ex==='surprised'){ball(0.5,0.34,0.02);}
  else if(ex==='angry'){ball(0.7,0.5,-0.08);upperLid(0.78,0.18);}
  else if(ex==='cry'){ball(0.72,0.52,0.1);upperLid(0.55,0.85);
    c.save();c.beginPath();c.arc(128,128,K,0,7);c.clip();c.fillStyle='rgba(110,196,255,.9)';c.beginPath();c.ellipse(X(0),Y(-1.02),K*1.1,K*0.5,0,0,7);c.fill();c.restore();
    disc(0.32,-0.12,0.08,'#fffdf6');}
  else if(ex==='sleepy'){ball(0.714,0.507,-0.2);upperLid(0.08,0.08);}
  e.tex.needsUpdate=true;
}
const OPEN=new Set(['normal','smile','surprised','angry','cry','sleepy']);

// eyebrows (angry, crying, surprised)
const browMat=mat('#3a140c',0.45),brows=eyes.map(e=>{
  const g=new THREE.Group(),s=front(e.x,e.y+ER+0.2,0.0);g.position.copy(s.p);face(g,s.n,0.4);
  const m=new THREE.Mesh(new THREE.CapsuleGeometry(0.045,0.34,6,12),browMat);m.rotation.z=PI/2;g.add(m);g.visible=false;headIn.add(g);return{g,m,side:e.side};
});
const browPose={angry:[0.5,-0.07],cry:[-0.42,0.03],surprised:[-0.12,0.1]};

// tears: a stream from each eye down the cheek, with drops running along it
const tearMat=new THREE.MeshStandardMaterial({color:'#7fd0ff',roughness:0.1,transparent:true,opacity:0.85});
const tears=new THREE.Group();headIn.add(tears);tears.visible=false;
const tearRuns=eyes.map(e=>{
  const pts=[];for(let k=0;k<=8;k++){const yy=e.y-ER*0.75-k*0.13,xx=e.x+e.side*(0.12+k*0.015);pts.push(front(xx,yy,0.025).p);}
  const cv=new THREE.CatmullRomCurve3(pts);tears.add(new THREE.Mesh(new THREE.TubeGeometry(cv,40,0.04,10,false),tearMat));
  const drops=[0,0.5].map(ph=>{const d=sph(0.075,tearMat);tears.add(d);return{d,ph}});
  return{cv,drops};
});
/* ---------- cheeks ---------- */
const cheekMat=new THREE.MeshStandardMaterial({color:'#ff6f91',roughness:0.6,transparent:true,opacity:0.55});
const cheeks=new THREE.Group();headIn.add(cheeks);cheeks.visible=false;
const cheekC=[[-1.0,0.15],[1.0,0.15]].map(([x,y])=>{const m=sph(0.14,cheekMat);m.scale.set(1.35,0.8,0.25);const s=front(x,y,0.01);m.position.copy(s.p);face(m,s.n,0);cheeks.add(m);return s.p});

/* ---------- sprinkles ---------- */
const sprinkles=new THREE.Group();headIn.add(sprinkles);sprinkles.visible=false;
const toppings={sprinkles};
const sprGeo=new THREE.CapsuleGeometry(0.024,0.085,4,8);
const sprMats=['#ffffff','#ffd23f','#3fa7ff','#5bd17a','#ff8a3d','#a06bff'].map(c=>mat(c,0.4));
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
let placed=0,tries=0;
while(placed<110&&tries<8000){
  tries++;
  const u=rnd()*2*PI,v=rnd()*PI;
  if(Math.sin(v)<icingTh(u)+0.2||Math.cos(v)<-0.85)continue;
  const p=S(u,v);
  if(eyeC.some(e=>e.distanceTo(p)<0.45)||cheekC.some(e=>e.distanceTo(p)<0.3))continue;
  const n=N(S,u,v),t=V(rnd()-0.5,rnd()-0.5,rnd()-0.5).cross(n).normalize();
  const m=new THREE.Object3D();m.userData.k=placed%sprMats.length;
  m.position.copy(p.add(n.multiplyScalar(0.012)));m.quaternion.setFromUnitVectors(V(0,1,0),t);
  sprinkles.add(m);placed++;
}
// turn a group of placeholder objects into one InstancedMesh per material (one draw call each)
function instance(g,geo,mats){const by=mats.map(()=>[]);g.children.forEach(o=>{o.updateMatrix();by[o.userData.k||0].push(o.matrix.clone());});
  g.clear();by.forEach((ms,i)=>{if(!ms.length)return;const im=new THREE.InstancedMesh(geo,mats[i],ms.length);im.frustumCulled=false;ms.forEach((m,j)=>im.setMatrixAt(j,m));g.add(im);});}
instance(sprinkles,sprGeo,sprMats);

/* ---------- gloves & arms ---------- */
const gloveMat=mat('#fbf9f4',0.5),limbMat=mat('#c46f2c',0.45);
function glove(){
  const g=new THREE.Group();
  const cuff=new THREE.Mesh(new THREE.TorusGeometry(0.15,0.055,14,28),gloveMat);cuff.rotation.x=PI/2;cuff.position.y=0.03;
  const wrist=new THREE.Mesh(new THREE.CylinderGeometry(0.13,0.15,0.14,24),gloveMat);wrist.position.y=0.08;
  const palm=sph(0.22,gloveMat);palm.scale.set(1.05,1,0.6);palm.position.y=0.3;
  g.add(cuff,wrist,palm);
  const open=[],fist=[];
  [[-0.14,0.2],[0,0.02],[0.14,-0.16]].forEach(([x,a],i)=>{
    const f=new THREE.Mesh(new THREE.CapsuleGeometry(0.072,0.2+(i===1?0.04:0),6,12),gloveMat);
    f.position.set(x,0.56+(i===1?0.03:0),0);f.rotation.z=a;g.add(f);open.push(f);
  });
  const th=new THREE.Mesh(new THREE.CapsuleGeometry(0.07,0.13,6,12),gloveMat);th.position.set(-0.25,0.3,0.03);th.rotation.z=0.95;g.add(th);open.push(th);
  // a closed fist: the fingers roll forward around a handle that runs along x through (0,0.44,0.05)
  [-0.13,0,0.13].forEach((x,i)=>{const k=new THREE.Mesh(new THREE.TorusGeometry(0.1,0.068,10,18,PI*1.25),gloveMat);
    k.rotation.y=PI/2;k.rotation.x=-0.25;k.position.set(x,0.44,0.05);k.visible=false;g.add(k);fist.push(k);});
  const th2=new THREE.Mesh(new THREE.CapsuleGeometry(0.07,0.16,6,12),gloveMat);th2.rotation.z=PI/2;th2.position.set(-0.03,0.4,0.2);th2.visible=false;g.add(th2);fist.push(th2);
  g.userData.open=open;g.userData.fist=fist;
  g.scale.setScalar(1.2);return g;
}
function arm(side,u){
  const pts=[[0,0,0],[0.3,0.1,0.05],[0.58,0.38,0.1],[0.7,0.74,0.12]].map(([x,y,z])=>V(x*side,y,z));
  const curve=new THREE.CatmullRomCurve3(pts);
  const pivot=new THREE.Group();
  pivot.add(new THREE.Mesh(new THREE.TubeGeometry(curve,32,0.055,12,false),limbMat));
  const g=glove();g.position.copy(pts[3]);g.quaternion.setFromUnitVectors(V(0,1,0),curve.getTangent(1));
  if(side>0)g.scale.x*=-1;
  pivot.add(g);
  const s=at(V(side*6,0.35,0.15),V(-side,0,0),-0.06);pivot.position.copy(s.p);headIn.add(pivot);return pivot;
}
const armR=arm(1),armL=arm(-1);

/* ---------- legs & shoes ---------- */
let footY=0;const shoeMat=mat('#fbf9f4',0.5);
function leg(side){
  const hip=at(V(side*0.55,-6,0.1),V(0,1,0),0).p;hip.y+=0.12;
  footY=hip.y-0.9;
  const foot=V(side*0.64,footY,0.24);
  const mid=hip.clone().lerp(foot,0.5).add(V(side*0.03,0,0.03));
  const curve=new THREE.CatmullRomCurve3([hip,mid,foot.clone().add(V(0,-0.04,0))]);
  const lg=new THREE.Mesh(new THREE.TubeGeometry(curve,20,0.055,12,false),limbMat);
  const shoe=new THREE.Group();
  const cuff=new THREE.Mesh(new THREE.CylinderGeometry(0.16,0.19,0.24,28),shoeMat);cuff.position.y=0.05;
  const lip=new THREE.Mesh(new THREE.TorusGeometry(0.165,0.045,12,28),shoeMat);lip.rotation.x=PI/2;lip.position.y=0.17;
  const hole=new THREE.Mesh(new THREE.CircleGeometry(0.15,24),mat('#d9d2c6',0.8));hole.rotation.x=-PI/2;hole.position.y=0.172;
  const toe=sph(0.27,shoeMat);toe.scale.set(1,0.62,1.35);toe.position.set(0,-0.08,0.15);
  shoe.add(cuff,lip,hole,toe);shoe.position.set(foot.x,footY-0.12,foot.z);shoe.rotation.y=side*0.28;
  body.add(lg,shoe);
}
leg(1);leg(-1);

/* ---------- decorations: one shared colour for ribbons, bow ties, nightcap etc. ---------- */
const decoMat=new THREE.MeshStandardMaterial({color:'#2f45e0',roughness:0.4});
const whiteMat=mat('#fbf9f4',0.55),goldMat=new THREE.MeshStandardMaterial({color:'#f2c230',roughness:0.3,metalness:0.25});
const M=(geo,m)=>new THREE.Mesh(geo,m);
const ext=(shape,d=0.05,bv=0.05)=>new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelThickness:bv,bevelSize:bv*0.9,bevelSegments:4,curveSegments:18});
// a tube whose radius shrinks from r0 to r1 along the curve (hats, horns)
function taper(curve,r0,r1,pw=1,n=48,rad=24){
  const g=new THREE.TubeGeometry(curve,n,1,rad,false),pa=g.attributes.position,c=V(0,0,0),q=V(0,0,0);
  for(let i=0;i<=n;i++){curve.getPointAt(i/n,c);const f=r0+(r1-r0)*Math.pow(i/n,pw);
    for(let j=0;j<=rad;j++){const k=i*(rad+1)+j;q.fromBufferAttribute(pa,k).sub(c).multiplyScalar(f).add(c);pa.setXYZ(k,q.x,q.y,q.z);}}
  g.computeVertexNormals();return g;
}
function star(ro,ri){const sh=new THREE.Shape();for(let i=0;i<10;i++){const r=i%2?ri:ro,a=PI/2+i*PI/5;i?sh.lineTo(r*Math.cos(a),r*Math.sin(a)):sh.moveTo(r*Math.cos(a),r*Math.sin(a));}return sh}
const wingShape=(()=>{const w=new THREE.Shape();w.moveTo(0.08,-0.1);w.lineTo(0.55,-0.27);w.quadraticCurveTo(0.76,-0.31,0.75,0);w.quadraticCurveTo(0.76,0.31,0.55,0.27);w.lineTo(0.08,0.1);w.quadraticCurveTo(0.03,0,0.08,-0.1);return w})();
const tailShape=(()=>{const t=new THREE.Shape();t.moveTo(0.03,-0.06);t.lineTo(0.17,-0.09);t.lineTo(0.38,-0.62);t.lineTo(0.27,-0.53);t.lineTo(0.17,-0.66);t.lineTo(0.03,-0.06);return t})();
function bow(withTails,round){
  const g=new THREE.Group(),wg=ext(wingShape);
  [1,-1].forEach(sd=>{const w=M(wg,decoMat);w.scale.set(sd,round?1.25:1,1);w.rotation.z=sd*(round?0.18:0.06);g.add(w);
    if(withTails){const t=M(ext(tailShape,0.03,0.035),decoMat);t.scale.x=sd;t.position.z=-0.02;g.add(t);}});
  const k=sph(0.17,decoMat);k.scale.set(round?0.85:1,round?0.95:1,0.6);k.position.z=0.08;g.add(k);
  return g;
}
const onFront=(obj,x,y,off,k)=>{const s=front(x,y,off);obj.position.copy(s.p);face(obj,s.n,k);return obj};
const onTop=(obj,x,z,off,k)=>{const s=at(V(x,6,z),V(0,-1,0),off);obj.position.copy(s.p);obj.quaternion.setFromUnitVectors(V(0,1,0),s.n.clone().lerp(V(0,1,0),k).normalize());return obj};
const TOP=CY+RO;
const heads={},chests={};

// nightcap: floppy cone with stars, white trim and pompom
{const g=new THREE.Group();
 const pts=[[0,0,0],[0,0.58,0],[0.12,1.08,0],[0.56,1.3,0],[1.0,1.04,0],[1.24,0.56,0.06]].map(a=>V(...a));
 const R0=0.98,cv=new THREE.CatmullRomCurve3(pts),f=t=>R0+(0.08-R0)*Math.pow(t,1.3);
 g.add(M(taper(cv,R0,0.08,1.3),decoMat));
 const fr=cv.computeFrenetFrames(48,false),sg=ext(star(0.1,0.045),0.01,0.012),starMat=mat('#ffffff',0.5);
 [[0.12,0.3],[0.2,1.3],[0.33,0.6],[0.42,2.2],[0.55,1.0],[0.66,0.2],[0.08,2.0]].forEach(([t,a0])=>{
   const i=Math.round(t*48),c=cv.getPointAt(t);
   for(let a=a0;a<a0+6.3;a+=0.35){const d=fr.normals[i].clone().multiplyScalar(Math.cos(a)).add(fr.binormals[i].clone().multiplyScalar(Math.sin(a)));
     if(d.z>0.45){const st=M(sg,starMat);st.position.copy(c.clone().add(d.clone().multiplyScalar(f(t)+0.005)));st.quaternion.setFromUnitVectors(V(0,0,1),d);st.rotation.z+=t*5;g.add(st);break;}}
 });
 const trim=M(new THREE.TorusGeometry(0.97,0.18,18,64),whiteMat);trim.rotation.x=PI/2;g.add(trim);
 const pom=sph(0.18,whiteMat);pom.position.copy(pts[5]);g.add(pom);
 g.scale.set(1,1,0.82);g.position.set(-0.04,TOP-0.2,0);g.rotation.set(-0.08,0,0.1);heads.nightcap=g;}

// jester hat: three coloured horns with balls, green zigzag band
{const g=new THREE.Group();
 const horn=(pts,c)=>{const cv=new THREE.CatmullRomCurve3(pts.map(a=>V(...a)));g.add(M(taper(cv,0.3,0.06,0.9),mat(c,0.45)));const b=sph(0.11,mat('#ffa834',0.4));b.position.copy(cv.getPointAt(1));g.add(b)};
 horn([[-0.15,0,0],[-0.32,0.45,0],[-0.66,0.66,0],[-0.92,0.45,0],[-0.97,0.18,0]],'#f27ac0');
 horn([[0.15,0,0],[0.36,0.45,0],[0.72,0.62,0],[0.97,0.4,0],[1.02,0.14,0]],'#ffd83d');
 horn([[0,0,0.05],[0.04,0.5,0.05],[0.14,0.95,0.05],[0.2,1.25,0.05]],'#6cc6f2');
 const green=mat('#8fcf4a',0.5);
 for(let i=0;i<12;i++){const a=i/12*2*PI,c=M(new THREE.ConeGeometry(0.1,0.24,4),green);c.position.set(0.42*Math.sin(a),0.02,0.42*Math.cos(a)*0.8);c.rotation.set(Math.cos(a)*0.4,0,-Math.sin(a)*0.4);g.add(c);}
 const band=M(new THREE.CylinderGeometry(0.44,0.47,0.16,32,1,true),green);band.material.side=THREE.DoubleSide;band.scale.z=0.8;band.position.y=-0.1;g.add(band);
 g.scale.setScalar(0.9);g.position.set(0,TOP-0.05,0);heads.jester=g;}

// crown
{const g=new THREE.Group(),geo=new THREE.CylinderGeometry(0.44,0.4,0.4,80,2,true),pa=geo.attributes.position;
 for(let i=0;i<pa.count;i++){if(pa.getY(i)>0.1){const a=Math.atan2(pa.getX(i),pa.getZ(i)),fr=((a/(2*PI)*5)%1+1)%1;pa.setY(i,0.2+0.26*(1-Math.abs(fr*2-1)));}}
 geo.computeVertexNormals();const cm=goldMat.clone();cm.side=THREE.DoubleSide;g.add(M(geo,cm));
 for(let k=0;k<5;k++){const a=(k+0.5)/5*2*PI,b=sph(0.06,goldMat);b.position.set(0.44*Math.sin(a),0.48,0.44*Math.cos(a));g.add(b);}
 const gem=sph(0.08,mat('#e8344a',0.2));gem.scale.z=0.5;gem.position.set(0,0.02,0.44);g.add(gem);
 g.position.set(0.1,TOP-0.08,0);g.rotation.z=-0.15;heads.crown=g;}

// flower clip
{const g=new THREE.Group(),pm=mat('#f27aa5',0.45);
 for(let i=0;i<5;i++){const a=i/5*2*PI,p=sph(0.17,pm);p.scale.set(1,0.66,0.32);p.position.set(0.2*Math.cos(a),0.2*Math.sin(a),0);p.rotation.z=a;g.add(p);}
 const c=sph(0.11,mat('#ffd84a',0.4));c.scale.z=0.55;c.position.z=0.05;g.add(c);
 g.scale.setScalar(1.3);onFront(g,0.85,1.25,0.04,0.2);g.rotation.z+=-0.4;heads.flower=g;}

// ribbon on the head
{const g=bow(true,true);g.scale.setScalar(0.75);onFront(g,-0.82,1.22,0.08,0.35);g.rotateZ(0.45);heads.ribbon=g;}

// headphones
{const g=new THREE.Group(),band=M(new THREE.TorusGeometry(1.76,0.08,12,80,PI),mat('#c8b6ff',0.4));g.add(band);
 [1,-1].forEach(sd=>{const cup=M(new THREE.CylinderGeometry(0.38,0.38,0.28,40),decoMat);cup.rotation.z=PI/2;cup.position.set(sd*1.76,0.1,0);
   const pad=M(new THREE.CylinderGeometry(0.25,0.25,0.06,40),mat('#ffe066',0.4));pad.rotation.z=PI/2;pad.position.set(sd*1.92,0.1,0);g.add(cup,pad);});
 g.position.y=CY;heads.phones=g;}

// top hat
{const g=new THREE.Group(),blk=mat('#26221f',0.45);
 const brim=M(new THREE.CylinderGeometry(0.66,0.66,0.05,48),blk);
 const crown=M(new THREE.CylinderGeometry(0.43,0.45,0.75,48),blk);crown.position.y=0.4;
 const bd=M(new THREE.CylinderGeometry(0.457,0.458,0.15,48),decoMat);bd.position.y=0.11;
 g.add(brim,crown,bd);g.position.set(0.18,TOP-0.1,0);g.rotation.z=-0.2;heads.tophat=g;}

// beret
{const g=new THREE.Group(),b=sph(0.8,decoMat);b.scale.set(1,0.3,0.85);const st=M(new THREE.CylinderGeometry(0.03,0.04,0.14,12),decoMat);st.position.y=0.27;
 g.add(b,st);g.position.set(0.08,TOP-0.02,0);g.rotation.z=-0.28;heads.beret=g;}

// chest: bow tie, ribbon, necktie, medal
{const g=bow(false,false);g.scale.setScalar(0.92);onFront(g,0,-0.95,0.04,0.3);g.rotateZ(-0.05);chests.bowtie=g;}
{const g=bow(true,true);g.scale.setScalar(0.85);onFront(g,0,-0.9,0.05,0.3);chests.ribbon=g;}
{const g=new THREE.Group(),kn=new THREE.Shape([V(-0.13,0.1),V(0.13,0.1),V(0.09,-0.1),V(-0.09,-0.1)]),bl=new THREE.Shape([V(-0.09,-0.06),V(0.09,-0.06),V(0.21,-0.6),V(0,-0.8),V(-0.21,-0.6)]);
 const k=M(ext(kn,0.06,0.04),decoMat);k.position.z=0.03;g.add(k,M(ext(bl,0.03,0.035),decoMat));
 onFront(g,0,-0.55,0.03,0.2);g.rotateX(-0.18);chests.tie=g;}
{const g=new THREE.Group();
 [1,-1].forEach(sd=>{const r=M(ext(new THREE.Shape([V(0.05*sd,0),V(0.3*sd,0),V(0.12*sd,-0.42),V(-0.1*sd,-0.42)].map(v=>sd<0?V(v.x,v.y):v)),0.02,0.02),decoMat);g.add(r)});
 const disc=M(new THREE.CylinderGeometry(0.27,0.27,0.07,48),goldMat);disc.rotation.x=PI/2;disc.position.set(0,-0.62,0.06);
 const st=M(ext(star(0.15,0.065),0.02,0.015),mat('#ffe27a',0.3));st.position.set(0,-0.62,0.1);g.add(disc,st);
 onFront(g,0,-0.62,0.03,0.25);chests.medal=g;}

// glasses: round / sun / heart / star
const glassSets={};
{const gm=mat('#2a2522',0.35);
 const perEye=(make)=>{const g=new THREE.Group();const rims=eyeC.map((p,i)=>{const r=make(i);r.position.copy(p.clone().add(eyeN[i].clone().multiplyScalar(0.17)));face(r,eyeN[i],0.4);g.add(r);return r;});
   const a=rims[0].position,b=rims[1].position,mid=a.clone().lerp(b,0.5).add(V(0,0.06,0.04));
   g.add(M(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a.clone().add(V(ER+0.06,0,0)),mid,b.clone().add(V(-ER-0.06,0,0))),12,0.03,8,false),g.userData.bm||gm));return g;};
 const ring=(outer,inner,m)=>{const sh=outer;sh.holes.push(inner);return M(ext(sh,0.03,0.025),m);};
 const heartPath=(sc,P)=>{const h=new P();h.moveTo(0,-1*sc);h.bezierCurveTo(1.25*sc,-0.05*sc,0.95*sc,1.05*sc,0,0.5*sc);h.bezierCurveTo(-0.95*sc,1.05*sc,-1.25*sc,-0.05*sc,0,-1*sc);return h;};
 const starPath=(ro,ri,P)=>{const h=new P();for(let i=0;i<10;i++){const r=i%2?ri:ro,a=PI/2+i*PI/5;i?h.lineTo(r*Math.cos(a),r*Math.sin(a)):h.moveTo(r*Math.cos(a),r*Math.sin(a));}h.closePath();return h;};
 glassSets.round=perEye(()=>M(new THREE.TorusGeometry(ER+0.07,0.035,12,48),gm));
 {const lens=new THREE.MeshStandardMaterial({color:'#15172a',roughness:0.1,metalness:0.3,transparent:true,opacity:0.8});
  glassSets.sun=perEye(()=>{const g=new THREE.Group(),l=M(new THREE.CylinderGeometry(ER+0.1,ER+0.1,0.03,40),lens);l.rotation.x=PI/2;l.scale.set(1.12,1,0.92);
    const r=M(new THREE.TorusGeometry(ER+0.1,0.04,12,48),gm);r.scale.set(1.12,0.92,1);g.add(l,r);return g;});}
 {const pk=mat('#ff4f9a',0.35);glassSets.heart=perEye(()=>{const r=ring(heartPath(0.52,THREE.Shape),heartPath(0.4,THREE.Path),pk);r.position.y=-0.03;const g=new THREE.Group();g.add(r);return g;});}
 {const yl=mat('#ffc61a',0.3);glassSets.star=perEye(()=>{const g=new THREE.Group();g.add(ring(starPath(0.6,0.32,THREE.Shape),starPath(0.47,0.22,THREE.Path),yl));return g;});}
 Object.values(glassSets).forEach(g=>{g.visible=false;headIn.add(g);});
}

/* ---------- more hats ---------- */
const sk=(c,r=0.5)=>mat(c,r);
// witch hat: tall bent cone, wide brim, gold star buckle
{const g=new THREE.Group(),pm=sk('#6b3fc9',0.5);
 const cv=new THREE.CatmullRomCurve3([V(0,0,0),V(0,0.55,0),V(0.08,1.05,0),V(0.42,1.38,0),V(0.62,1.3,0)]);g.add(M(taper(cv,0.62,0.05,1.1),pm));
 const brim=M(new THREE.CylinderGeometry(1.15,1.15,0.06,56),pm);brim.position.y=0.02;
 const bd=M(new THREE.CylinderGeometry(0.6,0.61,0.16,48),decoMat);bd.position.y=0.12;
 const st=M(ext(star(0.14,0.06),0.02,0.015),goldMat);st.position.set(0,0.13,0.6);g.add(brim,bd,st);
 g.position.set(0.06,TOP-0.14,0);g.rotation.set(-0.05,0,-0.12);heads.witch=g;}
// animal ears on a hair band
function earBand(){const g=new THREE.Group(),b=M(new THREE.TorusGeometry(1.64,0.05,12,60,1.7),decoMat);b.position.set(0,CY,-0.12);b.rotation.z=(PI-1.7)/2;g.add(b);return g;}
{const g=earBand(),wh=sk('#fbf9f4',0.6),pk=sk('#ffb3c7',0.6);
 [1,-1].forEach(sd=>{const e=new THREE.Group(),o=sph(0.3,wh);o.scale.set(0.72,2.3,0.42);o.position.y=0.62;const i=sph(0.3,pk);i.scale.set(0.42,1.75,0.2);i.position.set(0,0.62,0.09);e.add(o,i);
   e.position.set(sd*0.48,TOP-0.15,0);e.rotation.z=-sd*0.22;if(sd>0)e.rotation.x=0;else{e.rotation.z=0.55;e.position.x=-0.6;}g.add(e);});
 heads.usamimi=g;}
{const g=earBand(),bk=sk('#3a2a22',0.55),pk=sk('#ffb3c7',0.6);
 [1,-1].forEach(sd=>{const e=new THREE.Group(),o=M(new THREE.ConeGeometry(0.36,0.62,32),bk);o.scale.z=0.42;o.position.y=0.28;const i=M(new THREE.ConeGeometry(0.22,0.4,32),pk);i.scale.z=0.2;i.position.set(0,0.22,0.1);e.add(o,i);
   onTop(e,sd*0.82,0,-0.04,0.35);g.add(e);});
 heads.nekomimi=g;}
{const g=earBand(),br=sk('#8a5530',0.6),bg=sk('#f3d0a6',0.6);
 [1,-1].forEach(sd=>{const e=new THREE.Group(),o=sph(0.34,br);o.scale.z=0.55;o.position.y=0.2;const i=sph(0.2,bg);i.scale.z=0.3;i.position.set(0,0.2,0.12);e.add(o,i);
   onTop(e,sd*0.95,0,-0.06,0.3);g.add(e);});
 heads.kumamimi=g;}
// tiara: a gold band that follows the top of the head, with points and gems
{const g=new THREE.Group(),R=1.58,A=1.2;const band=M(new THREE.TorusGeometry(R,0.05,12,48,A),goldMat);band.rotation.z=PI/2-A/2;g.add(band);
 [-0.48,-0.24,0,0.24,0.48].forEach((a,i)=>{const h=i===2?0.62:i%2?0.42:0.3,ang=PI/2+a,c=M(new THREE.ConeGeometry(0.1,h,16),goldMat);
   c.position.set((R+h/2)*Math.cos(ang),(R+h/2)*Math.sin(ang),0);c.rotation.z=a;g.add(c);
   const gem=sph(i===2?0.15:0.09,mat(i===2?'#ff4f9a':'#9fd8ff',0.15));gem.position.set((R+0.06)*Math.cos(ang),(R+0.06)*Math.sin(ang),0.06);gem.scale.z=0.6;g.add(gem);});
 g.position.set(0,CY,0.42);g.rotation.x=0.05;heads.tiara=g;}
// straw hat
{const g=new THREE.Group(),st=sk('#f0cf7a',0.8);
 const brim=M(new THREE.CylinderGeometry(1.3,1.36,0.06,64),st);const top=sph(0.62,st);top.scale.set(1,0.62,0.95);top.position.y=0.12;
 const bd=M(new THREE.CylinderGeometry(0.625,0.63,0.16,48),decoMat);bd.position.y=0.12;
 const bw=bow(false,true);bw.scale.setScalar(0.36);bw.position.set(-0.3,0.14,0.55);bw.rotation.y=-0.5;g.add(brim,top,bd,bw);
 g.position.set(0.05,TOP-0.12,0);g.rotation.set(0.12,0,0.14);heads.straw=g;}
// cap with a visor
{const g=new THREE.Group(),dome=new THREE.Mesh(new THREE.SphereGeometry(0.82,40,20,0,2*PI,0,PI/2),decoMat);dome.scale.y=0.7;
 const vis=M(new THREE.CylinderGeometry(0.85,0.85,0.05,40,1,false,-PI/2,PI),sk('#fbf9f4',0.5));vis.scale.set(0.9,1,0.9);vis.position.set(0,0.02,0.18);
 const btn=sph(0.07,sk('#fbf9f4',0.5));btn.position.y=0.58;g.add(dome,vis,btn);g.position.set(0,TOP-0.3,0);g.rotation.x=0.08;heads.cap=g;}
// santa hat
{const g=new THREE.Group(),rd=sk('#e8343a',0.55);
 const cv=new THREE.CatmullRomCurve3([V(0,0,0),V(0,0.5,0),V(-0.15,0.95,0),V(-0.6,1.1,0),V(-0.95,0.8,0.05)]);g.add(M(taper(cv,0.92,0.08,1.2),rd));
 const trim=M(new THREE.TorusGeometry(0.92,0.19,18,64),whiteMat);trim.rotation.x=PI/2;const pom=sph(0.2,whiteMat);pom.position.copy(cv.getPointAt(1));g.add(trim,pom);
 g.scale.set(1,1,0.82);g.position.set(0.02,TOP-0.2,0);g.rotation.set(-0.08,0,-0.08);heads.santa=g;}
// unicorn horn with a pink spiral and a flower
{const g=new THREE.Group(),hm=new THREE.MeshStandardMaterial({color:'#fff3c4',roughness:0.25,metalness:0.15});
 const horn=M(new THREE.ConeGeometry(0.2,0.95,32),hm);horn.position.y=0.47;g.add(horn);
 const pts=[];for(let i=0;i<=60;i++){const t=i/60,r=0.2*(1-t)+0.005;pts.push(V(r*Math.cos(t*18),t*0.92,r*Math.sin(t*18)));}
 g.add(M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),120,0.025,8,false),sk('#ff8fc7',0.4)));
 const fl=new THREE.Group();for(let i=0;i<5;i++){const a=i/5*2*PI,p=sph(0.1,sk('#b9a3ff',0.45));p.scale.set(1,0.66,0.4);p.position.set(0.11*Math.cos(a),0.11*Math.sin(a),0);p.rotation.z=a;fl.add(p);}
 const fc=sph(0.06,sk('#ffd84a',0.4));fc.position.z=0.03;fl.add(fc);fl.position.set(0.28,0.08,0.12);g.add(fl);
 g.scale.setScalar(1.35);onTop(g,0,0.12,-0.05,0.4);g.rotateX(0.25);heads.unicorn=g;}
// chef's hat
{const g=new THREE.Group(),wh=sk('#ffffff',0.7);
 const band=M(new THREE.CylinderGeometry(0.55,0.58,0.38,40),wh);band.position.y=0.15;g.add(band);
 [[0,0.62,0,0.42],[0.32,0.55,0.12,0.34],[-0.32,0.55,0.12,0.34],[0.2,0.55,-0.25,0.34],[-0.2,0.55,-0.25,0.34],[0,0.82,0,0.3]].forEach(([x,y,z,r])=>{const b=sph(r,wh);b.position.set(x,y,z);g.add(b);});
 g.position.set(0.05,TOP-0.15,0);g.rotation.z=-0.1;heads.chef=g;}

/* ---------- more for the chest ---------- */
const frontArc=(n,y0,y1,w)=>Array.from({length:n},(_,i)=>{const t=i/(n-1),x=(t*2-1)*w;return front(x,y1+(y0-y1)*Math.pow(Math.abs(t*2-1),1.6),0.06);});
{const g=new THREE.Group(),pm=new THREE.MeshPhysicalMaterial({color:'#fffaf0',roughness:0.18,clearcoat:1,sheen:1,sheenColor:new THREE.Color('#ffd6f0')});
 frontArc(17,-0.42,-1.08,0.98).forEach(s=>{const b=sph(0.08,pm);b.position.copy(s.p);g.add(b);});chests.necklace=g;}
{const g=new THREE.Group(),pts=frontArc(9,-0.38,-0.98,1.05).map(s=>s.p.clone().add(s.n.clone().multiplyScalar(0.06)));
 g.add(M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),48,0.13,14,false),decoMat));
 [0,1].forEach(k=>{const t=M(new THREE.BoxGeometry(0.3,0.62,0.08),decoMat);const p=front(0.5+k*0.12,-1.05-k*0.06,0.18);t.position.copy(p.p);face(t,p.n,0.3);t.rotation.z+=0.18+k*0.22;g.add(t);
   const fr=M(new THREE.BoxGeometry(0.3,0.08,0.085),whiteMat);fr.position.set(0,-0.27,0);t.add(fr);});
 chests.scarf=g;}
{const g=new THREE.Group(),arc=frontArc(14,-0.42,-0.92,0.86).map(s=>s.p);
 g.add(M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc),48,0.022,8,false),goldMat));
 const hs=new THREE.Shape();hs.moveTo(0,-0.25);hs.bezierCurveTo(0.32,0,0.24,0.27,0,0.13);hs.bezierCurveTo(-0.24,0.27,-0.32,0,0,-0.25);
 const h=M(ext(hs,0.04,0.04),sk('#ff4f9a',0.25));onFront(h,0,-1.1,0.05,0.3);g.add(h);chests.heart=g;}
{const g=new THREE.Group(),b=M(ext(star(0.3,0.14),0.04,0.04),goldMat);g.add(b);const c=sph(0.07,sk('#e8344a',0.2));c.scale.z=0.5;c.position.z=0.08;g.add(c);
 onFront(g,0.62,-0.7,0.04,0.3);chests.badge=g;}
{const g=new THREE.Group(),pm=decoMat;
 for(let i=0;i<6;i++){const a=i/6*2*PI,p=sph(0.16,pm);p.scale.set(1,0.62,0.32);p.position.set(0.19*Math.cos(a),0.19*Math.sin(a),0);p.rotation.z=a;g.add(p);}
 const c=sph(0.1,sk('#ffd84a',0.4));c.scale.z=0.55;c.position.z=0.05;g.add(c);
 [[-0.3,-0.25,0.7],[0.28,-0.28,-0.6]].forEach(([x,y,r])=>{const l=sph(0.13,sk('#4fb35a',0.5));l.scale.set(1.5,0.55,0.25);l.position.set(x,y,-0.03);l.rotation.z=r;g.add(l);});
 g.scale.setScalar(1.15);onFront(g,-0.62,-0.72,0.05,0.3);chests.corsage=g;}

/* ---------- things to hold (left hand); built standing up, grip at the origin ---------- */
const holds={};
{const g=new THREE.Group();const st=M(new THREE.CylinderGeometry(0.035,0.035,1.0,12),sk('#fbf9f4',0.4));st.position.y=0.3;
 const s=M(ext(star(0.3,0.13),0.06,0.05),new THREE.MeshStandardMaterial({color:'#ffd23f',roughness:0.25,metalness:0.2}));s.position.set(0,0.95,-0.03);
 const rb=bow(false,true);rb.scale.setScalar(0.22);rb.position.set(0,0.7,0.03);g.add(st,s,rb);holds.wand=g;}
{const g=new THREE.Group(),cv=new THREE.CatmullRomCurve3([V(0,-0.1,0),V(0.05,0.6,0),V(-0.05,1.2,0),V(0,1.7,0)]);
 g.add(M(new THREE.TubeGeometry(cv,30,0.012,6,false),sk('#ffffff',0.5)));
 const b=sph(0.48,new THREE.MeshPhysicalMaterial({color:'#ff4b5c',roughness:0.2,clearcoat:1}));b.scale.y=1.15;b.position.y=2.2;
 const k=M(new THREE.ConeGeometry(0.07,0.1,12),b.material);k.position.y=1.66;k.rotation.x=PI;g.add(b,k);holds.balloon=g;g.userData.material=b.material;}
{const g=new THREE.Group();
 const cv=document.createElement('canvas');cv.width=cv.height=64;const c=cv.getContext('2d');c.fillStyle='#e7a556';c.fillRect(0,0,64,64);c.strokeStyle='#b8742d';c.lineWidth=4;
 for(let i=-64;i<128;i+=16){c.beginPath();c.moveTo(i,0);c.lineTo(i+64,64);c.stroke();c.beginPath();c.moveTo(i+64,0);c.lineTo(i,64);c.stroke();}
 const tx=new THREE.CanvasTexture(cv);tx.encoding=THREE.sRGBEncoding;tx.wrapS=tx.wrapT=THREE.RepeatWrapping;tx.repeat.set(3,2);
 const cone=M(new THREE.ConeGeometry(0.24,0.7,32,1,true),new THREE.MeshStandardMaterial({map:tx,roughness:0.7}));cone.rotation.x=PI;cone.position.y=0.15;
 const s1=sph(0.27,sk('#ff9cc0',0.6));s1.position.y=0.56;const s2=sph(0.23,sk('#9fe6c8',0.6));s2.position.y=0.86;
 const ch=sph(0.07,sk('#e8203a',0.2));ch.position.y=1.11;g.add(cone,s1,s2,ch);holds.icecream=g;}
{const g=new THREE.Group(),st=M(new THREE.CylinderGeometry(0.03,0.03,1.0,10),sk('#fbf9f4',0.4));st.position.y=0.35;
 const cv=document.createElement('canvas');cv.width=cv.height=256;const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,256,256);
 const cols=['#ff4b5c','#ffcf2e','#3fb3ff','#ff8fc7'];c.lineWidth=22;c.lineCap='round';
 for(let k=0;k<4;k++){c.strokeStyle=cols[k];c.beginPath();for(let i=0;i<=200;i++){const th=i/200*4*PI+k*PI/2,r=6+i/200*112;i?c.lineTo(128+r*Math.cos(th),128+r*Math.sin(th)):c.moveTo(128+r*Math.cos(th),128+r*Math.sin(th));}c.stroke();}
 const tx=new THREE.CanvasTexture(cv);tx.encoding=THREE.sRGBEncoding;
 const disc=M(new THREE.CylinderGeometry(0.4,0.4,0.12,48),[sk('#ffd6e4',0.3),new THREE.MeshStandardMaterial({map:tx,roughness:0.25}),new THREE.MeshStandardMaterial({map:tx,roughness:0.25})]);
 disc.rotation.x=PI/2;disc.position.y=1.15;g.add(st,disc);holds.lollipop=g;}
{const g=new THREE.Group(),gr=sk('#4fb35a',0.5),st=M(new THREE.CylinderGeometry(0.035,0.04,1.2,10),gr);st.position.y=0.4;g.add(st);
 [[-1,0.45],[1,0.7]].forEach(([sd,y])=>{const l=sph(0.15,gr);l.scale.set(1.8,0.5,0.3);l.position.set(sd*0.2,y,0);l.rotation.z=sd*0.5;g.add(l);});
 const head=new THREE.Group();for(let i=0;i<14;i++){const a=i/14*2*PI,p=sph(0.13,sk('#ffcf1a',0.45));p.scale.set(1,0.45,0.25);p.position.set(0.32*Math.cos(a),0.32*Math.sin(a),0);p.rotation.z=a;head.add(p);}
 const c=sph(0.23,sk('#6b3a22',0.8));c.scale.z=0.45;c.position.z=0.03;head.add(c);head.position.y=1.1;g.add(head);holds.sunflower=g;}
{const g=new THREE.Group(),sh=M(new THREE.CylinderGeometry(0.025,0.025,1.6,10),sk('#9a9aa6',0.3));sh.position.y=0.55;g.add(sh);
 const hook=M(new THREE.TorusGeometry(0.12,0.04,10,24,PI),sk('#c46f2c',0.5));hook.position.set(0.12,-0.25,0);hook.rotation.z=PI;g.add(hook);
 const cv=document.createElement('canvas');cv.width=256;cv.height=16;const c=cv.getContext('2d');for(let i=0;i<8;i++){c.fillStyle=i%2?'#ffffff':'#ff6fb5';c.fillRect(i*32,0,32,16);}
 const tx=new THREE.CanvasTexture(cv);tx.encoding=THREE.sRGBEncoding;
 const can=new THREE.Mesh(new THREE.SphereGeometry(0.85,32,14,0,2*PI,0,PI/2),new THREE.MeshStandardMaterial({map:tx,roughness:0.5,side:THREE.DoubleSide}));can.scale.y=0.55;can.position.y=1.3;
 const tip=sph(0.05,sk('#9a9aa6',0.3));tip.position.y=1.8;g.add(can,tip);holds.umbrella=g;}
{const g=new THREE.Group(),h=M(new THREE.CylinderGeometry(0.09,0.06,0.62,20),sk('#26221f',0.4));h.position.y=0.15;
 const ring=M(new THREE.CylinderGeometry(0.12,0.11,0.08,24),goldMat);ring.position.y=0.5;const hd=sph(0.19,new THREE.MeshStandardMaterial({color:'#c9ccd3',roughness:0.35,metalness:0.6}));hd.position.y=0.66;g.add(h,ring,hd);holds.mic=g;}
{const g=new THREE.Group(),bm=sk('#ff8fc7',0.45);
 const hd=M(new THREE.TorusGeometry(0.2,0.035,10,24,PI),bm);hd.position.y=-0.2;hd.rotation.z=0;
 const bag=M(new THREE.BoxGeometry(0.7,0.5,0.24,2,2,2),bm);bag.position.y=-0.45;
 const flap=M(new THREE.CylinderGeometry(0.36,0.36,0.25,24,1,false,0,PI),sk('#ff6fb5',0.45));flap.rotation.z=PI/2;flap.rotation.y=PI/2;flap.scale.set(1,1,0.5);flap.position.set(0,-0.26,0.03);
 const cl=sph(0.06,goldMat);cl.position.set(0,-0.4,0.14);g.add(hd,bag,flap,cl);
 g.children.forEach(o=>o.position.y-=0.0);g.position.y=0;holds.bag=g;}
const gloveL=armL.children[1],holdRoot=new THREE.Group();holdRoot.position.set(0,0.44,0.05);gloveL.add(holdRoot);
Object.values(holds).forEach(o=>{o.visible=false;o.scale.setScalar(1/1.2);holdRoot.add(o);});
let holdKey='';

/* ---------- toppings: things scattered on the icing ---------- */
function scatter(count,gap,make,seedv,geo,mats){
  const g=new THREE.Group();let sd=seedv,n=0,tr=0;const r=()=>(sd=sd*16807%2147483647)/2147483647;const pts=[];
  while(n<count&&tr<12000){tr++;const u=r()*2*PI,v=r()*PI;
    if(Math.sin(v)<icingTh(u)+0.2||Math.cos(v)<-0.85)continue;const p=S(u,v);
    if(eyeC.some(e=>e.distanceTo(p)<0.45)||cheekC.some(e=>e.distanceTo(p)<0.3)||pts.some(q=>q.distanceTo(p)<gap))continue;
    const nn=N(S,u,v),o=new THREE.Object3D();o.userData.k=make(n,r);o.position.copy(p.clone().add(nn.clone().multiplyScalar(0.015)));o.quaternion.setFromUnitVectors(V(0,0,1),nn);o.rotateZ(r()*2*PI);g.add(o);pts.push(p);n++;}
  instance(g,geo,mats);g.visible=false;headIn.add(g);return g;}
{const sg=ext(star(0.075,0.032),0.012,0.012),cs=['#ffffff','#ffd23f','#3fa7ff','#ff8fc7'].map(c=>mat(c,0.35));toppings.stars=scatter(55,0.2,i=>i%4,11,sg,cs);}
{const hs=new THREE.Shape();hs.moveTo(0,-0.07);hs.bezierCurveTo(0.09,0,0.07,0.075,0,0.037);hs.bezierCurveTo(-0.07,0.075,-0.09,0,0,-0.07);
 const hg=ext(hs,0.012,0.014),cs=['#ffffff','#ff4f9a','#ffb3c7'].map(c=>mat(c,0.35));toppings.hearts=scatter(55,0.2,i=>i%3,23,hg,cs);}
{const sg=new THREE.SphereGeometry(0.02,8,6),wm=mat('#ffffff',0.8);toppings.sugar=scatter(320,0.06,()=>0,37,sg,[wm]);}
function drizzle(color){const g=new THREE.Group(),m=new THREE.MeshPhysicalMaterial({color,roughness:0.25,clearcoat:0.8});
  let seg=[];const flush=()=>{if(seg.length>3)g.add(M(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seg),seg.length*3,0.055,8,false),m));seg=[];};
  for(let i=0;i<=360;i++){const u=i/360*2*PI;if(Math.sin(u)<-0.5){flush();continue;}const v=0.45+0.35*Math.sin(u*11);seg.push(S(u,v).add(N(S,u,v).multiplyScalar(0.03)));}
  flush();g.visible=false;headIn.add(g);return g;}
toppings.choco=drizzle('#5b2f1d');toppings.white=drizzle('#fff8ec');

Object.values(heads).concat(Object.values(chests)).forEach(o=>{o.visible=false;if(!o.parent)headIn.add(o)});

/* ---------- soft ground shadow ---------- */
const cv=document.createElement('canvas');cv.width=cv.height=128;
const cx=cv.getContext('2d'),gr=cx.createRadialGradient(64,64,4,64,64,64);
gr.addColorStop(0,'rgba(20,30,60,.38)');gr.addColorStop(1,'rgba(20,30,60,0)');cx.fillStyle=gr;cx.fillRect(0,0,128,128);
const shadow=new THREE.Mesh(new THREE.PlaneGeometry(3.2,1.5),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false}));
const groundY=footY-0.12-0.08-0.27*0.62;
shadow.rotation.x=-PI/2;shadow.position.y=groundY-0.01;char.add(shadow);
char.position.y=-(TOP+0.95+groundY)/2;


paint(bodyHex);
const show=(set,key)=>Object.entries(set).forEach(([k,o])=>{const on=k===key,par=o.userData.par||(o.userData.par=o.parent);o.visible=on;
  if(on&&!o.parent&&par)par.add(o);else if(!on&&o.parent)o.parent.remove(o);});

/* ---------- camera fit ---------- */
let fitW=0,fitH=0;
function fit(){
  const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;fitW=w;fitH=h;
  renderer.setSize(w,h,false);camera.aspect=w/h;
  const t=Math.tan(camera.fov*PI/360);
  const d=Math.max(6.6/(2*t),5.2/(2*t*camera.aspect));
  camera.position.set(0,0.75,d);camera.lookAt(0,0.5,0); // character sits a little low, leaving room for the speech bubble
  camera.updateProjectionMatrix();
}
const ro=new ResizeObserver(fit);ro.observe(stage);fit();
renderer.domElement.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block';

/* ---------- drag to spin ---------- */
let base=0,alive=true,rotY=0,vel=0,drag=false,lastX=0,lastMove=0;
if(!opt.noDrag)stage.addEventListener('pointerdown',e=>{drag=true;lastX=e.clientX;vel=0;try{stage.setPointerCapture(e.pointerId)}catch(_){}});
stage.addEventListener('pointerup',()=>drag=false);
stage.addEventListener('pointercancel',()=>drag=false);
stage.addEventListener('pointermove',e=>{if(drag){const dx=e.clientX-lastX;lastX=e.clientX;vel=dx*0.012;rotY+=vel;lastMove=performance.now();}});

/* ---------- animation ---------- */
let act='idle',actT=0,held='idle',talking=false,gazeT={x:0.5,y:-0.1};
const dur={jump:1100,joy:1800,spin:1300,wave:2400,nod:700};
let aR=-1.75,aL=1.75,blinkAt=performance.now()+2500,spinAdd=0;
const lerp=(a,b,k)=>a+(b-a)*k;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const qa=new THREE.Quaternion(),qb=new THREE.Quaternion(),tilt=new THREE.Quaternion().setFromAxisAngle(V(0,0,1),-0.28);
let fps=opt.fps||30,paused=false,lastDraw=0,fcount=0;
function frame(now){
  if(!alive)return;
  if(paused||now-lastDraw<1000/fps-4){requestAnimationFrame(frame);return;}
  lastDraw=now;
  // re-fit whenever the box changed size, so the character is never stretched (checked a few times a second)
  if(++fcount%8===0&&(stage.clientWidth!==fitW||stage.clientHeight!==fitH))fit();
  const t=now/1000,amp=reduce?0.3:1;
  let p=dur[act]?(now-actT)/dur[act]:0;
  if(dur[act]&&p>=1){if(act==='spin')rotY+=2*PI;act=held;p=0;}
  let y=Math.sin(t*2.2)*0.04*amp,sq=1,tR=-1.75+Math.sin(t*1.6)*0.06,tL=1.75-Math.sin(t*1.6+1)*0.06;
  spinAdd=0;
  if(holdKey)tL=1.6-Math.sin(t*1.6+1)*0.05;
  if(act==='run'){const ph=t*13;y=Math.abs(Math.sin(ph))*0.16*amp;tR=-1.2+Math.sin(ph)*0.55;tL=1.2+Math.sin(ph)*0.55;}
  else if(act==='wave'){tR=Math.sin(t*7)*0.38*amp;}
  else if(act==='point'){tR=-0.7+Math.sin(t*3)*0.05;}
  else if(act==='nod'){y=Math.sin(p*PI)*0.12;}
  else if(act==='jump'){
    const h=p<0.15?0:p>0.85?0:Math.sin((p-0.15)/0.7*PI);
    y=h*1.1;sq=p<0.15?1-Math.sin(p/0.15*PI)*0.12:p>0.85?1-Math.sin((p-0.85)/0.15*PI)*0.12:1+h*0.05;
    tR=-0.25;tL=0.25;
  }else if(act==='joy'){
    y=Math.abs(Math.sin(p*PI*3))*0.35;tR=-0.3+Math.sin(t*14)*0.2;tL=0.3-Math.sin(t*14)*0.2;
  }else if(act==='spin'){
    const e=p<0.5?2*p*p:1-(-2*p+2)**2/2;spinAdd=e*2*PI;tR=-0.6;tL=0.6;y=Math.sin(p*PI)*0.25;
  }
  if(talking)y+=Math.abs(Math.sin(t*11))*0.05*amp;
  aR=lerp(aR,tR,0.2);aL=lerp(aL,tL,0.15);
  armR.rotation.z=aR;armL.rotation.z=aL;
  body.position.y=y;body.scale.set(2-sq,sq,2-sq);body.position.y+=(sq-1)*(-groundY);
  if(!drag){rotY+=vel;vel*=0.92;if(now-lastMove>2200&&Math.abs(vel)<0.002){rotY=lerp(rotY,Math.round((rotY-base)/(2*PI))*2*PI+base,0.06);}}
  char.rotation.y=rotY+spinAdd;
  const lx=gazeT.x+Math.sin(t*0.7)*0.12,ly=gazeT.y+Math.sin(t*0.45)*0.08;
  gaze.x=lerp(gaze.x,lx,0.12);gaze.y=lerp(gaze.y,ly,0.12);
  const ex={joy:'happy',spin:'dizzy',jump:'surprised'}[act]||expr;
  const key=ex+bodyHex+(ex==='dizzy'?Math.floor(t*30):'')+(OPEN.has(ex)?Math.round(gaze.x*40)+','+Math.round(gaze.y*40):'');
  if(key!==drawKey){drawKey=key;eyes.forEach(e=>drawEye(e,ex,t));}
  const bpose=browPose[ex];
  brows.forEach(b=>{b.g.visible=!!bpose;if(bpose){b.m.rotation.z=PI/2+b.side*bpose[0];b.m.position.y=bpose[1];}});
  tears.visible=ex==='cry';
  if(tears.visible)tearRuns.forEach(r=>r.drops.forEach(d=>{const u=(t*0.45+d.ph)%1;d.d.position.copy(r.cv.getPointAt(u));const k=0.6+u*0.6;d.d.scale.set(k*0.85,k*1.1,k*0.5);}));
  head.rotation.z=lerp(head.rotation.z,(act==='idle'||act==='wave'||act==='point')?-0.113:0,0.08);
  const bp=now-blinkAt;let ls=1;
  if(bp>0&&bp<160)ls=1-Math.sin(bp/160*PI)*0.9;
  if(bp>=160)blinkAt=now+2200+Math.random()*3000;
  eyes.forEach(e=>e.lid.scale.y=OPEN.has(ex)?ls:1);
  if(holdKey){gloveL.getWorldQuaternion(qa);char.getWorldQuaternion(qb);holdRoot.quaternion.copy(qa.invert().multiply(qb).multiply(tilt));}
  renderer.render(scene,camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

return{
  setExpr(e){expr=e||'normal';},
  play(a){act=a;actT=performance.now();},          // one-shot: wave jump joy spin nod
  hold(a){held=a||'idle';if(!dur[act])act=held;},  // resting pose: idle or point
  talk(on){talking=!!on;},
  look(x,y){gazeT={x,y};},
  setColor(h){bodyHex=h;paint(h);drawKey='';},
  setHat(k){show(heads,k);},
  setChest(k){show(chests,k);},
  setDeco(h){decoMat.color.set(h);},
  glasses(on){show(glassSets,on?'round':'');},
  setGlasses(k){show(glassSets,k===true?'round':k||'');},
  setHold(k){holdKey=holds[k]?k:'';show(holds,holdKey);gloveL.userData.open.forEach(o=>o.visible=!holdKey);gloveL.userData.fist.forEach(o=>o.visible=!!holdKey);},
  setShoes(h){shoeMat.color.set(h||'#fbf9f4');},
  setGloves(h){gloveMat.color.set(h||'#fbf9f4');},
  setTopping(k){show(toppings,k||'');},
  turn(a){base=a;rotY=a;},
  setFps(n){fps=n||30;},
  pause(on){paused=!!on;},
  dispose(){alive=false;ro.disconnect();scene.traverse(o=>{if(o.geometry)o.geometry.dispose();});renderer.dispose();try{renderer.forceContextLoss();}catch(e){}renderer.domElement.remove();}
};
};
