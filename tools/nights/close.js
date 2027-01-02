// 5 NIGHTS: their own model beside what's been made of it, in the same light, close to. docs/nights/<who>_close.jpg. (curl --data-binary @this localhost:7733/js; W: who. Needs docs/nights/_t/, the plain models: see docs/modes/nights.md)
const W='ronnie'; await mods(); await folk(W); const f=F[W],S=540,LB=40,c2=document.createElement('canvas');c2.width=S*3;c2.height=(S+LB)*3;const g=c2.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,c2.width,c2.height);size(S,S);const e=PL.DEN.eye,A=f.at;let i=0;
const pic=async u=>{const b=await createImageBitmap(await(await fetch(u)).blob(),{imageOrientation:'none',premultiplyAlpha:'none',colorSpaceConversion:'none'}),t=new THREE.Texture(b);t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.anisotropy=8;t.needsUpdate=true;return t};
const t=await pic('/docs/nights/_t/'+W+'.webp'),own=new FK.Folk(W,...FK.unpack(await FK.gunzip(await fetch('/docs/nights/_t/'+W+'.bin'))),t,f.tex[1],f.tex[2]);
const eyes=(A.eyes[0][1]+A.eyes[1][1])/2,mid=(eyes+A.mouth[1])/2,HG=FK.ARMS.HANG,ST={lip:[0,0,0,.35],jaw:0,lid:-1.1},GR={lip:[.7,.62,0,.5],jaw:0,lid:-1.1},NO={lip:[.3,-.1,0,.2],jaw:.26,lid:[-1.1,-.35],eye:[[-.36,.2],[.16,-.36]]};
const shot=async(m,n,P,x,y,fov)=>{m.pose({at:[e[0]-x,e[1]-y,e[2]+.5],yaw:180,L:HG,R:HG,...P,look:P.eye?null:new THREE.Vector3(...e),eyes:1});await V.need('den');V.frame({name:'den',yaw:0,pitch:0,fov,folk:[m],main:.14,rest:.3,add:{at:[e[0]+.14,e[1]+.16,e[2]+.05],c:[.42,.39,.34]},expo:1.6});put({cctv:0,bow:0,snow:0,dark:0});const X=S*(i%3),Y=(S+LB)*(i/3|0);g.drawImage(R.domElement,X+2,Y+LB,S-4,S);g.fillStyle='#ffd45a';g.font='700 21px Inter,system-ui,sans-serif';g.textBaseline='middle';g.fillText(n,X+12,Y+LB/2);i++};
const ex=-(A.eyes[0][0]);
await shot(own,'THE MODEL AS IT IS',ST,0,mid,25);await shot(f,'OURS, STILL',ST,0,mid,25);await shot(f,'OURS, GRINNING',GR,0,mid,25);
await shot(own,'ITS OWN EYE',ST,ex,eyes,5.6);await shot(f,'OURS',ST,ex,eyes,5.6);await shot(f,'OURS, TURNED UP',NO,ex,eyes,5.6);
await shot(own,'ITS OWN MOUTH',ST,-A.mouth[0],A.mouth[1],9);await shot(f,'OURS, GRINNING',GR,-A.mouth[0],A.mouth[1]+.004,9);await shot(f,'OURS, OPEN',NO,-A.mouth[0],A.mouth[1]-.012,9);
return c2.toDataURL('image/jpeg',.9)
