// 5 NIGHTS: five scare faces on all four, for choosing from (docs/nights/faces.jpg). curl --data-binary @tools/nights/faces.js localhost:7733/js (tools/nights/look.mjs) gives the picture back
await mods(); await Promise.all(['ronnie','lewis','aidan','ben'].map(folk)); const S=340,LB=46,W5=['ronnie','lewis','aidan','ben'],NM=['RONNIE','LEWIS','AIDAN O','BEN'];
const c2=document.createElement('canvas');c2.width=S*4;c2.height=(S+LB)*5+40;const g=c2.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,c2.width,c2.height);g.textAlign='center';g.textBaseline='middle';
const e=PL.DEN.eye,A=FK.ARMS;size(S*2,S*2);
// each: pose bits, distance, light [x,y,z offset from the eye, strength]
const V5=[
 ['1  THE STARE', {hea:[0.30,0,0.10],jaw:0,lid:-1.15,lip:[0,0.15,0,1],warp:[0,0,0.16,0]},0.62,[0,0.42,0.18,.42],0.03],
 ['2  THE GRIN', {hea:[0.16,0,-0.20],jaw:0.07,lid:-1.15,lip:[0.75,0.72,0,1],warp:[0,0,0.20,0]},0.58,[-0.3,-0.25,0.1,.42],0.0],
 ['3  THE DROPPED JAW', {hea:[-0.16,0,0.14],neck:[0,0.07,0.05],jaw:0.62,lid:-1.15,lip:[0.35,-0.1,0,1],warp:[0.26,0,0.30,0]},0.72,[0,-0.3,0.12,.42],0.06],
 ['4  NOBODY HOME', {hea:[0.02,0.10,0.45],jaw:0.34,skew:0.16,lid:[-1.1,-0.25],eye:[[-0.62,0.25],[0.25,-0.45]],lip:[0.2,-0.4,0,0.4],warp:[0.12,0.05,0.10,0],blind:1},0.62,[0.35,0.1,0.1,.42],0.0],
 ['5  THE SNARL', {hea:[0.34,0,-0.08],neck:[0,0.05,0.05],jaw:0.30,lid:-0.80,lip:[1.25,0.35,0,1],warp:[0.06,0,0.12,0]},0.68,[0,-0.35,0.15,.42],0.05]];
let row=0;for(const [n,P,d,l,up] of V5){const y0=row*(S+LB);g.fillStyle='#ffd45a';g.font='800 27px Inter,system-ui,sans-serif';g.textAlign='left';g.fillText(n,14,y0+LB/2+2);g.textAlign='center';
 for(let i=0;i<4;i++){const w=W5[i],f=F[w],H=(f.at.eyes[0][1]+f.at.mouth[1])/2;f.u.plain.value=0;f.pose({at:[e[0],e[1]-H+up,e[2]+d],yaw:180,che:[0.06,0,0],L:A.HANG,R:A.HANG,...P,look:P.blind?null:new THREE.Vector3(...e),eyes:1});
  // (the head's put in the middle whichever way it's leaning)
  const h=f.headAt,dx=e[0]-h.x,dy=e[1]-h.y-0.0+up*0.3;f.pose({at:[e[0]+dx,e[1]-H+up+dy,e[2]+d],yaw:180,che:[0.06,0,0],L:A.HANG,R:A.HANG,...P,look:P.blind?null:new THREE.Vector3(...e),eyes:1});
  await V.need('den');V.frame({name:'den',yaw:0,pitch:0,fov:33,folk:[f],main:.14,rest:.25,add:{at:[e[0]+l[0],e[1]+l[1],e[2]+l[2]],c:[.95*l[3],.88*l[3],.76*l[3]]},expo:1.6});put({cctv:0,bow:0,hot:0,wob:0,snow:0,dark:0});g.drawImage(R.domElement,S*i+2,y0+LB,S-4,S)}row++}
g.fillStyle='#fff';g.font='700 24px Inter,system-ui,sans-serif';NM.forEach((n,i)=>g.fillText(n,S*i+S/2,c2.height-20));return c2.toDataURL('image/jpeg',.9);
