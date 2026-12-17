const T=THREE, $=q=>document.querySelector(q)
const renderer=new T.WebGLRenderer({canvas:$('canvas'),antialias:true,alpha:false})
renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))
const scene=new T.Scene, camera=new T.PerspectiveCamera(45,innerWidth/innerHeight,.1,150)
scene.background=new T.Color(0x8cc4d1)
camera.position.set(0,28,20);camera.lookAt(0,0,0)
const sun=new T.DirectionalLight(0xffecd5,2.03)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-9,right:9,top:10,bottom:-10,near:.3,far:35});sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.033;sun.shadow.bias=-.0004;sun.position.set(-5,11,6);scene.add(sun,new T.HemisphereLight(0xfffafa,0x89a1bf,1.78))
const bulb=new T.MeshBasicMaterial({color:0xffe093})
const mats={},geo={},wood=0x673620,gold=0xe7ad50,dark=0x202824,steel=0x89918e,cream=0xf2dec0
function material(c){
 if(c.isMaterial)return c
 return mats[c]??=new T.MeshStandardMaterial({color:c,roughness:c===steel?.28:.75,metalness:c===steel||c===gold?.45:0})
}
function add(p,o,x,y,z){p.add(o);o.position.set(x,y,z);return o}
function group(p,x=0,y=0,z=0){return add(p,new T.Group,x,y,z)}
function shape(p,g,c,x,y,z,a,b,d){let o=add(p,new T.Mesh(g,material(c)),x,y,z);o.scale.set(a,b,d);return o}
function box(p,c,x,y,z,a,b,d){return shape(p,geo.b??=new T.BoxGeometry,c,x,y,z,a,b,d)}
function oval(p,c,x,y,z,a,b,d=a){return shape(p,geo.o??=new T.SphereGeometry(1,12,9),c,x,y,z,a,b,d)}
function cyl(p,c,x,y,z,r,h,t=1){return shape(p,geo['c'+t]??=new T.CylinderGeometry(t,1,1,20),c,x,y,z,r,h,r)}
function surface(name,w,h,draw){
 if(mats[name])return mats[name]
 let a=document.createElement('canvas');a.width=w;a.height=h;draw(a.getContext('2d'),w,h)
 let map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return mats[name]=new T.MeshStandardMaterial({map,transparent:name==='shade',depthWrite:name!=='shade'})
}
function shadow(p,x,z,a,b){
 let m=surface('shade',128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#241609aa');g.addColorStop(.69,'#22160952');g.addColorStop(1,'#22160900');c.fillStyle=g;c.fillRect(0,0,128,128)})
 shape(p,geo.p??=new T.PlaneGeometry,m,x,.018,z,a,b,1).rotation.x=-Math.PI/2
}
function grain(name,c1,c2,planks=7){
 return surface(name,512,512,(c,w,h)=>{
 c.fillStyle=c1;c.fillRect(0,0,w,h)
 for(let i=0;i<15000;i++){c.globalAlpha=Math.random()*.23;c.fillStyle=Math.random()<.5?c2:'#fffadf';c.fillRect(Math.random()*w,Math.random()*h,Math.random()*(planks?100:4),1+Math.random()*2)}
 c.globalAlpha=.65;c.fillStyle=c2;for(let i=0;i<planks;i++)c.fillRect(0,i*512/planks,512,3)
 })
}
const timber=grain('wood','#a7572f','#612d1b'),stone=grain('stone','#f1e7d4','#938568',0)
function sign(p,txt,x,y,z,w,h){
 let m=surface(txt,1024,160,(c,a,b)=>{c.fillStyle='#11352f';c.fillRect(0,0,a,b);c.strokeStyle='#dba761';c.lineWidth=6;c.strokeRect(7,7,a-14,b-14);c.font='bold 90px Georgia';c.textAlign='center';c.fillStyle='#ffe6ad';c.fillText(txt,a/2,110,940)})
 shape(p,geo.p,m,x,y,z,w,h,1).rotation.x=-.42
}
// Bake fixed meshes into batches by material, preserving surface normals.
function bake(root){
 root.updateWorldMatrix(true,true)
 let inv=root.matrixWorld.clone().invert(),sets=new Map()
 root.traverse(o=>{if(!o.isMesh)return
 let m=o.material, key=m.map?m:(m.metalness?'metal':'paint')
 if(!sets.has(key))sets.set(key,{position:[],normal:[],uv:[],color:[],index:[]})
 let out=sets.get(key),g=o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)),start=out.position.length/3
 for(let k of ['position','normal','uv'])out[k].push(...g.attributes[k].array)
 for(let i=0;i<g.attributes.position.count;i++)out.color.push(m.color.r,m.color.g,m.color.b)
 for(let i of g.index.array)out.index.push(i+start)
 })
 root.clear()
 for(let [key,data] of sets){
 let g=new T.BufferGeometry;g.setIndex(data.index)
 for(let k of ['position','normal','uv','color'])g.setAttribute(k,new T.Float32BufferAttribute(data[k],k==='uv'?2:3))
 let m=typeof key==='string'?(mats[key]??=new T.MeshStandardMaterial({vertexColors:true,metalness:key==='metal'?.4:0,roughness:key==='metal'?.32:.8})):key
 let mesh=new T.Mesh(g,m);mesh.castShadow=mesh.receiveShadow=!m.transparent;mesh.userData.baked=true;root.add(mesh)
 }
 return root
}
function plant(p,x,z,s=1){
 let g=group(p,x,0,z);g.scale.setScalar(s);shadow(g,0,0,1.6,1.5)
 cyl(g,0x9d4626,0,.36,0,.32,.72,1.35);cyl(g,0xc16538,0,.7,0,.47,.12);cyl(g,dark,0,.77,0,.39,.03)
 for(let i=0;i<17;i++){let b=group(g,0,.74,0);b.rotation.y=i*2.4;let l=.3+Math.random()*.6;oval(b,[0x285133,0x446831,0x738537][i%3],.28,l*.72,0,.12,l,.05).rotation.z=-.25-.55*Math.random()}
return g
}
function meal(p,id,n){
 let g=group(p);cyl(g,cream,0,.03,0,.26,.052,1.08)
 if(id===1){cyl(g,0xceb490,0,.15,0,.11,.23,1.25);cyl(g,wood,0,.27,0,.117,.01)}
 else if(!n&&!id){
 oval(g,0xd49141,0,.095,0,.205,.061);oval(g,0x496326,0,.14,0,.217,.025);oval(g,0xb15b13,0,.17,0,.19,.08);oval(g,0xf1b558,0,.239,0,.205,.092)
 for(let j=0;j<8;j++)oval(g,cream,Math.sin(j*4)*.105,.319,Math.cos(j*4)*.09,.016,.006,.008)
 }else if(n===2&&!id){cyl(g,0xd78d35,0,.15,0,.096,.55,.8).rotation.z=1.57}
 else if(id===3){for(let i=0;i<4;i++)shape(g,geo.r??=new T.TorusGeometry(.09,.026,6,16),0xf38519,.09*Math.sin(i*1.57),.1,.09*Math.cos(i*1.57),1,1,1).rotation.x=1.57}
 else{cyl(g,steel,-.1,.1,0,.103,.11,1.1);cyl(g,0x9e3811,-.1,.16,0,.105,.009);for(let i of [-1,1])oval(g,n===2?cream:0xe6aa60,.1,.12,.105*i,.122,.08,.106)}
 return g
}
function person(p,index,chef=false){
 let g=group(p),pelvis=group(g,0,.79,0),spine=group(pelvis),body=group(spine),head=group(spine,0,.575,0)
 let skin=[0x955332,0xbd7950,0x65371f,0xdca273,0xb06240,0x71432c][index%6],shirt=chef?0xfff9e7:[0xbb4239,0x167973,0xf2a533,0x31537a,0x943651,0x667a39][(index*7+Math.floor(index/6))%6]
 let pants=chef?0x24343a:0x2c3947
 shadow(g,.07,-.03,1.04,.73)
 oval(body,shirt,0,.245,0,.245,.34,.156)
 oval(body,pants,0,-.004,0,.193,.14,.14)
 cyl(body,skin,0,.546,0,.081,.146)
 oval(head,skin,0,.132,.006,.154,.202,.168)
 oval(head,skin,0,.117,.171,.031,.041,.033)
 oval(head,0x2c1b1a,0,.251,-.037,.164,.136,.161)
 for(let i of [-1,1]){
 oval(head,skin,.15*i,.113,0,.031,.05,.031)
 oval(head,0x311b12,.062*i,.151,.155,.016,.011,.009)
 oval(head,0x39241e,.062*i,.183,.15,.036,.007,.009)
 }
 oval(head,0x743e32,0,.055,.164,.037,.006,.007)
 if(chef){
 cyl(head,0xf6f2df,0,.372,0,.174,.166,1.12);oval(head,0xfffcf1,0,.474,0,.213,.097,.207)
 oval(body,0x064c51,0,.164,.095,.232,.317,.097)
 cyl(body,0xba6030,0,.126,0,.247,.05).scale.z=.193
 for(let i of [-1,1])box(body,0x114c4c,.118*i,.413,.128,.04,.24,.03)
 box(body,0xd3954a,0,.126,.193,.085,.053,.016)
 }else if(index%3===0)oval(head,0x2d1b19,0,.069,-.139,.165,.24,.093)
 bake(body);bake(head)
 let limbs=[-1,1].map(i=>{
 let hip=group(pelvis,i*.101,0,0),thigh=group(hip),knee=group(hip,0,-.36,0),shin=group(knee)
 cyl(thigh,pants,0,-.167,0,.081,.332,1.19);oval(thigh,pants,0,-.343,0,.082,.094,.083)
 cyl(shin,pants,0,-.164,0,.064,.34,1.28);oval(shin,0x291f1c,0,-.36,.054,.084,.067,.154)
 oval(shin,0x634532,0,-.401,.054,.086,.026,.155)
 let arm=group(spine,i*.255,.432,0),sleeve=group(arm),elbow=group(arm,0,-.261,0),fore=group(elbow)
 oval(sleeve,shirt,0,-.069,0,.087,.157,.097)
 cyl(sleeve,skin,0,-.207,0,.056,.12,1.16);oval(sleeve,skin,0,-.26,0,.056,.058)
 cyl(fore,skin,0,-.11,0,.042,.236,1.38)
 oval(fore,skin,0,-.257,.018,.051,.079,.056)
 for(let segment of [thigh,shin,sleeve,fore])bake(segment)
 return {i,hip,knee,arm,elbow}
 })
 let bite=oval(g,0xe79533,0,0,0,.045,.037);bite.visible=false
 g.grip=()=>limbs[0].elbow.localToWorld(new T.Vector3(0,-.25,.02))
 g.cuisine=(c,flip,working)=>{
 let a=limbs[0],b=limbs[1]
 spine.rotation.x=.08+.13*working+.044*Math.sin(c*2)
 spine.rotation.y=.135*Math.sin(c*2)*working;head.rotation.x=.28-.14*flip
 a.arm.rotation.x=-.4-working*(.43+flip*.47+.11*Math.cos(c*2))
 a.arm.rotation.z=.19*Math.sin(c*2)*working
 a.elbow.rotation.x=-.54-.3*working-.25*flip
 b.arm.rotation.x=-.46-.18*Math.cos(c*2);b.elbow.rotation.x=-.73
 }
 g.sit=v=>g.seated=v
 g.reach=(target)=>{g.handoff=t;if(target)g.turn=Math.atan2(target[0]-g.position.x,target[1]-g.position.z)}
 g.pose=(dt,loaded)=>{
 let ease=1-Math.exp(-dt*10),phase=g.phase||0,walk=g.gait||0
 g.lower=(g.lower||0)+((g.seated?1:0)-(g.lower||0))*ease
 g.hold=(g.hold||0)+((loaded?1:0)-(g.hold||0))*ease
 let sit=g.lower,hold=g.hold*(1-sit),step=walk*(1-sit),reach=Math.sin(Math.PI*Math.min(1,(t-(g.handoff??-9))/.52))
 let mouth=sit*(.5-.5*Math.cos((t-(g.mealTime||0))*3.5))
 pelvis.position.y=.79-.034*step*Math.cos(phase*2)-.218*sit+.006*Math.sin(t*2+index)
 spine.rotation.set(.095*step+.17*reach+.14*mouth,.115*step*Math.sin(phase)*(1-hold),.035*step*Math.cos(phase))
 if(g.turn!==undefined&&reach>.01){let delta=g.turn-g.rotation.y;spine.rotation.y+=Math.max(-.64,Math.min(.64,Math.atan2(Math.sin(delta),Math.cos(delta))))*reach}
 head.rotation.x=-.065*step+.23*mouth+.08*hold
 head.rotation.y=.07*Math.sin(t*1.33+index)*(1-step)
 for(let {i,hip,knee,arm,elbow} of limbs){
 let swing=i*Math.sin(phase)*step,bend=.63*Math.max(0,i*Math.cos(phase))*step
 hip.rotation.x=-.56*swing-bend*.5-1.51*sit
 knee.rotation.x=.075+bend+1.32*sit
 let eat=i<0?mouth:0
 arm.rotation.x=(.51*swing-.07)*(1-hold)*(1-sit)-.81*hold-.61*sit-(1.16-.8*hold)*reach-.22*eat
 arm.rotation.z=i*(.055-.126*hold-.12*eat)
 elbow.rotation.x=-.23-.9*hold-1.02*sit-.97*eat-.28*reach
 if(i<0&&eat>.13){
 let pt=elbow.localToWorld(new T.Vector3(0,-.265,.044))
 bite.position.copy(g.worldToLocal(pt))
 }
 }
 bite.visible=mouth>.2&&mouth<.96
 g.trayY=pelvis.position.y+.362+.14*reach
 }
 return g
}

function court(root,n,k,seats){
 let p=group(root),accent=floor===2?'#273568':floor===1?'#117565':cities[n][2]
 scene.background.set([0x9cbcc8,0x94cbd5,0x1d2944][floor]);sun.color.set([0xffecd5,0xffeaca,0xf3d6cd][floor])
 const tile=surface('tile'+n+'f'+floor+'stage'+[7,12,17,21].filter(a=>k>=a).length,1024,1024,(c,w,h)=>{
 c.fillStyle='#9c907e';c.fillRect(0,0,w,h)
 for(let i=0;i<16;i++)for(let j=0;j<20;j++){
 let x=i*64,y=j*51.2
 c.fillStyle=([['#f2dfc9','#f5e7d7','#eddbc9','#ebdece'],['#e2e6d4','#e9ebda','#e4e2ce','#e0e3cf'],['#a5b4cc','#a7b6cd','#9bacc2','#a9b6cf']][floor])[Math.floor(Math.random()*4)]
 if(i===1||i===14||j===1||j===18)c.fillStyle=accent
 if(k>=7&&(i===0||i===15||j===0||j===19))c.fillStyle='#b6864d'
 if(k>=12&&i>=11&&i<=13&&j>=6&&j<=15)c.fillStyle='#d6b396'
 if(k>=17&&j===17)c.fillStyle='#cf9453'
 if(k>=21&&(i===2||i===13)&&j>1&&j<18)c.fillStyle='#b48856'
 c.fillRect(x+1,y+1,63,50.2)
 c.fillStyle='#977957';c.beginPath();c.moveTo(x-6,y);c.lineTo(x,y+5);c.lineTo(x+6,y);c.lineTo(x,y-5);c.fill()
 }
 for(let i=0;i<100000;i++){c.fillStyle=Math.random()<.5?'#72351915':'#ffffff28';c.fillRect(Math.random()*w,Math.random()*h,3,2)}
 })
 if(!floor)box(p,0x303c43,0,-.36,0,65,.28,60)
 box(p,tile,0,-.105,0,14,.21,17.5)
 for(let side of [-1,1]){

 for(let i=-6;i<=6;i++){

 box(p,wood,side*6.88,.31,i*1.5,.15,.62,1.45)
 }
 box(p,gold,side*6.88,.65,0,.18,.07,18)
 }
 box(p,accent,0,1.29,-7.25,9.15,2.7,.27)
 for(let i=-14;i<=14;i++)box(p,timber,i*.309,1.25,-7.02,.25,2.52,.16)
 for(let i=-8;i<=8;i++){
 let x=i*.544,c=i%2?cream:floor===2?0x413471:floor===1?0x117b70:[0xd84527,0xbb354f,0x105980][n]
 box(p,c,x,2.86,-6.65,.549,.1,1.55).rotation.x=.24
 box(p,c,x,2.52,-5.91,.549,.35,.077)
 if(!(i%2))oval(p,bulb,x,2.26,-5.92,.075,.114)
 }
 shadow(p,0,-5.84,16,4)
 for(let j=0;j<3;j++){
 let x=spots[j][0],open=j===0||k>=(j===1?6:11)
 box(p,accent,x,.46,-5,2.76,.92,1.34)
 for(let i=-5;i<=5;i++)box(p,i%2?accent:timber,x+i*.232,.45,-4.31,.21,.78,.046)
 box(p,gold,x,.125,-4.27,2.7,.052,.043);box(p,stone,x,.98,-5,2.89,.14,1.56)
 if(open){
 for(let i=0;i<3;i++){let xx=x-.85+i*.24
 cyl(p,0x202b35,xx,.78,-4.255,.072,.083).rotation.x=1.57
 box(p,gold,xx,.79,-4.202,.019,.065,.012)}
 for(let i of [-1,1]){cyl(p,steel,x+i*1.19,1.48,-6.72,.032,.88)}
 box(p,accent,x,1.94,-6.72,2.58,.105,.38)
 for(let i=-3;i<=3;i++)cyl(p,i%2?0xedac47:0xc85227,x+i*.315,2.08,-6.72,.112,.17)
 }
 if(!open){
 box(p,steel,x,1.085,-5,1.72,.076,.89)
 for(let i of [-1,1]){cyl(p,0x434e53,x+i*.415,1.158,-5,.287,.067);cyl(p,steel,x+i*.415,1.214,-5,.18,.05)}
 continue}
 cyl(p,dark,x-.55,1.112,-5,.48,.105)
 if(j===1){oval(p,steel,x-.55,1.42,-5,.382,.36);cyl(p,gold,x-.55,1.734,-5,.22,.09);cyl(p,steel,x-.93,1.54,-5,.089,.55,.61).rotation.z=.91}
 else{cyl(p,0x282828,x-.55,1.2,-5,.534,.059);box(p,wood,x-1.12,1.2,-5,.42,.07,.105);}
 box(p,steel,x+.6,1.09,-5,1.04,.08,1.12)
 for(let l=0;l<3;l++)cyl(p,[gold,steel,wood][l],x+.25+.32*l,1.25,-5.59,.119,.335)
 }
 for(let j=3;j<=5;j++){
 let [x,z]=spots[j];if(j===4&&k<12){
 box(p,accent,x,.44,z,.84,.88,1.94);box(p,timber,x,.94,z,1,.13,2)
 for(let h of [-1,1]){cyl(p,cream,x,1.14,z+h*.53,.194,.266);cyl(p,gold,x,1.29,z+h*.53,.207,.034)}
 continue}
 shadow(p,x+.2,z,2.6,3);box(p,accent,x,.48,z,1.2,.96,2.07);box(p,gold,x,.83,z,1.24,.07,2.1);box(p,stone,x,1,z,1.46,.16,2.28)
 if(j===5){box(p,dark,x,1.27,z,.6,.4,.5);box(p,steel,x,1.5,z,.52,.12,.48)}
 else{box(p,cream,x,1.1,z,.932,.036,1.6);for(let i of [-1,1])cyl(p,gold,x+.54,1.45,z+i*.92,.035,.76);box(p,accent,x+.4,1.85,z,.63,.08,2.12)}
 }
 for(let j of [6,7])if(j===6||k>=13){let [x,z]=spots[j];if(seats>6&&j===6)continue;cyl(p,steel,x,.42,z,.37,.84,1.16);cyl(p,dark,x,.85,z,.368,.014)}
 for(let i=0;i<seats;i++){
 let [x,z]=tables[i];shadow(p,x+.12,z,2.15,2.2)
 cyl(p,dark,x,.43,z,.092,.86);cyl(p,dark,x,.05,z,.36,.08);cyl(p,gold,x,.89,z,.682,.099);cyl(p,timber,x,.95,z,.673,.058)
 for(let v of [-1]){
 cyl(p,dark,x,.24,z+v,.069,.48);cyl(p,accent,x,.48,z+v,.32,.109)
 }
 cyl(p,0x296360,x+.36,1.106,z,.079,.239,.78)
 for(let j=0;j<5;j++){let a=j*2.4
 oval(p,j%2?0xe9683b:0xffb52e,x+.36+.072*Math.cos(a),1.27+.015*j,z+.07*Math.sin(a),.068,.082)}
 box(p,0xede2cc,x-.32,1.003,z-.06,.21,.028,.31)
 cyl(p,steel,x-.32,1.027,z-.06,.013,.27).rotation.x=1.57
 }

 if(k>=7||k>=10)for(let j=0;j<(k>=10?2:1);j++){
 let z=1+j*2.5;box(p,accent,-6.34,.63,z,.62,1.26,1.55);box(p,timber,-6.34,1.31,z,.7,.12,1.62)
 sign(p,j?'STAFF':'GEAR',-6.18,1.66,z,1.33,.43)
 }
 if(k>=4)for(let j=0;j<1+(k>=16)+(k>=18);j++){
 let x=spots[j===1?2:0][0]+(j===2?.53:-.52)
 cyl(p,gold,x,1.57,-6.42,.38,.22);cyl(p,steel,x,1.71,-6.42,.29,.085)
 }
 for(let i=0;i<Math.max(0,k-21);i++)oval(p,bulb,-4.7+i*.92,3.35,-6.03,.089,.12)
 if(n===1)for(let i=-4;i<=4;i++){
 cyl(p,gold,i*1.42,3.55,-6.85,.051,1.35);oval(p,0xa3362a,i*1.42,4.18,-6.85,.34,.39);cyl(p,gold,i*1.42,4.54,-6.85,.12,.076)
 }
 if(n===2)for(let i=0;i<11;i++)for(let j=0;j<5;j++)box(p,j%2?gold:accent,-5.8+i*1.16,3.16+j*.162,-6.92,1.1-j*.18,.16,.47)
 if(k>=19)for(let i=-22;i<=22;i++)oval(p,i%3?0xec971a:0xba400d,i*.197,2.1+.24*Math.cos(i*.61),-5.84,.128,.155)
 if(!floor&&k>=21)sign(p,'T A W A   C O U R T Y A R D',0,3.35,-6.23,5,.85)
 if(k>=17){box(p,timber,-.96,.51,7.25,2.2,1,.72);sign(p,'D E L I V E R Y',-.96,1.14,7.63,2,.4)}
 for(let i=-10;i<=10;i++)if(i<3||i>7)box(p,i%2?accent:cream,i*.83,.33,9.24,.83,.72,1.34)
 if(!floor)highStreet(p)
 if(floor>0){
 let night=floor===2
 let windows=mats.skyLights??=new T.MeshBasicMaterial({color:0xffdc8a})
 box(p,night?0x132338:0x739ca3,0,-14,0,100,.3,100)
 for(let j=-9;j<=9;j++){
 let y=1.7+Math.sin(j*4.6)*1.65,z=-12.85+(j%3)*.25
 box(p,night?0x253453:0x94aeba,j*2.16,y-5,z,2.1,10,2.3)
 for(let row=0;row<4;row++)for(let col=-1;col<=1;col++)
 box(p,night&&(row+j+col)%3?windows:0x43627a,j*2.16+col*.55,y-.5-row*.8,z+1.16,.28,.37,.02)
 }
 for(let j=0;j<38;j++){
 let a=j*2.4,r=13+j%4*3.6,x=Math.sin(a)*r,z=Math.cos(a)*r
 let y=(z< -9||x< -10?3.45:-1.9)-(j*73%11)*.5,wall=night?[0x192442,0x303556,0x26425c][j%3]:[0x87aab5,0x608296,0x789299][j%3]
 box(p,wall,x,y-6,z,3,12,3.3)
 box(p,night?0x47577b:0xacbcc5,x,y,z,3.1,.12,3.4)
 box(p,steel,x+.4,y+.24,z,.85,.45,1)
 for(let col=0;col<3;col++)for(let row=0;row<6;row++){
 let color=night&&(col+row+j)%3?windows:0x39536a
 box(p,color,x+col-.98,y-.8-row*1.3,z+1.66,.48,.66,.025)
 box(p,color,x+1.51,y-.8-row*1.3,z+col-.98,.025,.66,.52)
 }
 }
 for(let side of [-1,1]){
 for(let j=-7;j<=7;j++){
 cyl(p,steel,side*6.78,.55,j,.032,1.1)
 if(!(j%2)){oval(p,bulb,side*6.78,1.18,j,.088,.12);}
 }
 box(p,gold,side*6.78,1.1,0,.08,.065,15)
 }
 sign(p,floorNames[floor].toUpperCase(),0,3.42,-6.07,4.62,.9)
 }

 if(floor)for(let i=-10;i<=10;i++){
 let x=i*.61,h=3.5+.18*Math.cos(i*.65)
 box(p,dark,x,h,-6.73,.64,.018,.02).rotation.z=-.18*Math.sin(i*.65)
 cyl(p,wood,x,h-.08,-6.73,.026,.16)
 oval(p,bulb,x,h-.21,-6.73,.078,.103)
 }
 if(!floor&&k<21)sign(p,cities[n][1].toUpperCase(),0,3.25,-6.16,3.82,.79)

 bake(p)
}
function dispose(root){root.traverse(o=>{if(o.userData.baked)o.geometry.dispose()});root.removeFromParent()}
function resize(){
 let ratio=innerWidth/innerHeight,h=Math.max(18.6,12.9/ratio)
 camera.aspect=ratio
 camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)
}
onresize=resize;resize()




// A two-lane high street. All vehicles travel in local world units.
function carModel(parent,index){
 let g=group(parent),p=group(g),van=index%5===2,taxi=index%4===0
 let enamel=taxi?0xf4ad27:[0x316689,0xb44230,0xf0e7d7,0x35655d,0xece6dd,0x343f59][index%6],glass=0x263f50
 shadow(p,.12,.06,5.6,2.68)
 box(p,0x182831,0,.37,0,3.92,.18,1.67)
 box(p,enamel,0,.642,0,4.08,.49,1.74)
 box(p,enamel,.91,.914,0,1.95,.075,1.64)
 let roof=van?1.97:1.49
 if(van){
 box(p,enamel,-.724,1.36,0,2.56,1.14,1.737)
 box(p,glass,.94,1.252,0,.83,.664,1.694)
 box(p,glass,1.53,1.244,0,.1,.82,1.69).rotation.z=.446
 box(p,enamel,-.294,1.729,0,3.4,.18,1.76)
 }else{
 box(p,glass,-.21,1.126,0,1.95,.58,1.605)
 box(p,glass,.947,1.15,0,.77,.125,1.586).rotation.z=-.802
 box(p,glass,-1.36,1.166,0,.7,.13,1.59).rotation.z=.868
 box(p,enamel,-.214,roof-.048,0,2.05,.116,1.645)
 }
 for(let v of [-1,1]){
 box(p,steel,0,.46,v*.877,3.88,.05,.027)
 box(p,enamel,.697,1.011,v*.907,.205,.121,.16)
 if(!van){
 box(p,enamel,-.192,1.15,v*.81,.082,.55,.034)
 box(p,dark,-.944,.82,v*.875,.137,.035,.023)
 box(p,dark,.022,.82,v*.875,.137,.035,.023)
 }else box(p,0x14776f,-.734,1.437,v*.884,2.5,.16,.02)
 box(p,bulb,2.049,.713,v*.576,.04,.175,.417)
 box(p,0xca3018,-2.052,.689,v*.616,.043,.198,.35)
 for(let x of [-1.29,1.29]){
 cyl(p,dark,x,.334,v*.832,.343,.191).rotation.x=1.571
 cyl(p,steel,x,.334,v*.942,.191,.059).rotation.x=1.571
 cyl(p,dark,x,.334,v*.98,.087,.024).rotation.x=1.571
 }
 }
 if(taxi){box(p,dark,0,1.54,0,.32,.085,.634);box(p,bulb,0,1.664,0,.23,.169,.55)}
 box(p,0x172633,2.048,.588,0,.035,.23,.65)
 box(p,cream,2.084,.432,0,.022,.121,.431)
 bake(p);return g
}
function highStreet(p){
 const asphalt=grain('asphalt','#384452','#0c1623',0)
 box(p,asphalt,0,-.21,-13.25,74,.13,6.55)
 for(let side of [-1,1]){
 let z=-13.25+side*3.44
 box(p,0xbcc5bd,0,-.133,z+side*1.29,72,.22,2.88)
 for(let j=-28;j<=28;j++){
 box(p,j%2?0xf2b23e:0x273440,j*1.2,-.084,z,1.19,.164,.228)
 box(p,0xf9ecd3,j*2.5,-.133,z-side*.38,2.49,.014,.069)
 box(p,0x9dafa9,j*1.2,-.017,z+side*1.4,.02,.013,2.62)
 }
 }
 for(let j=-15;j<16;j++)box(p,cream,j*2.2,-.129,-13.25,1.14,.018,.103)
 for(let x of [-9.85,10.42]){
 for(let k=-4;k<=4;k++)box(p,0xf7f4de,x,-.122,-13.25+k*.666,2.21,.016,.307)
 for(let j of [-1,1])box(p,cream,x+j*1.55,-.123,-13.25,.119,.017,6.17)
 }
 for(let j=-7;j<=7;j++){
 let x=j*4.3,c=[0x1b737c,0xc36b38,0x944d51,0x476689][(j+8)%4]
 let h=4.8+Math.cos(j*3.36)*1.6
 box(p,c,x,h/2,-20,4.25,h,2.5)
 box(p,0x203f50,x,1.05,-18.7,3.85,2.08,.121)
 for(let k=-2;k<=2;k++)box(p,cream,x+k*.889,1.05,-18.6,.062,2.1,.12)
 box(p,c,x,2.3,-18.34,4.3,.29,1.11).rotation.x=.17
 box(p,cream,x,2.13,-17.82,4.26,.112,.08)
 for(let k=-1;k<=1;k++)box(p,0x244452,x+k*1.18,3.28,-18.69,.794,.88,.13)
 }
 for(let x of [-14,-7.2,1.2,8.3,15]){
 cyl(p,dark,x,1.76,-17.41,.07,3.55)
 box(p,dark,x,3.55,-16.77,.11,.131,1.42)
 box(p,bulb,x,3.45,-16.26,.367,.06,.635)
 }
 for(let side of [-1,1]){
 let x=side*5.61
 box(p,0x23555b,x,.013,-7.82,1.97,.042,1.4)
 for(let j=-1;j<=1;j++)box(p,gold,x,.041,-7.84+j*.27,1.88,.016,.04)
 for(let dx of [-1,1]){
 cyl(p,0x102d3d,x+dx*1.01,.76,-7.24,.083,1.55)
 cyl(p,gold,x+dx*1.01,1.45,-7.24,.1,.11)
 oval(p,bulb,x+dx*1.01,1.67,-7.24,.12,.173)
 }
 sign(p,side===1?'E N T R Y':'E X I T',x,2.28,-7.2,2.02,.48)
 }
 // Side terraces have iron rails and timber benches outside the paths.
 for(let side of [-1,1]){
 box(p,0x89999c,side*12,-.18,0,10,.25,21)
 for(let z=-6;z<8;z+=4.5){
 let x=side*8.12
 for(let i=-2;i<=2;i++)box(p,timber,x+i*.105,.49,z,.092,.091,2.3)
 for(let i of [-1,1])box(p,dark,x,.25,z+i*.85,.49,.5,.085)
 for(let i=0;i<3;i++)box(p,timber,x+side*.26,.68+i*.145,z,.063,.107,2.32)
 }
 }
}
function setupTraffic(){
 world.cars=[]
 if(floor)return
 for(let lane=0;lane<2;lane++)for(let i=0;i<7;i++){
 let g=carModel(world,i+lane*7);g.rotation.y=lane?Math.PI:0
 world.cars.push({g,dir:lane?-1:1,offset:i*10.2+lane*4+(i%3)*1.1,lane})
 }
}
function traffic(){
 for(let {g,dir,lane,offset} of world.cars){
 let x=dir*((offset+t*(lane?6.1:7.4))%71.4-35.7)
 g.visible=Math.abs(x)<24;g.position.set(x,-.135,-11.72-lane*3.02)
 }
}

const kitchenNames=['Ravi','Noor','Leela']
function stationTeam(){
 world.kitchen=spots.slice(0,3).map(([x,z],id)=>{
 let cook=person(world,id+3,true)
 cook.position.set(x-.28,.13,-5.93)
 cook.scale.setScalar(1.055)
 let tool=group(world),isTea=id===1
 cyl(tool,wood,0,.365,0,.032,.27)
 cyl(tool,steel,0,.667,0,.018,.379)
 if(isTea)oval(tool,steel,0,.87,0,.072,.042,.08)
 else box(tool,steel,0,.914,0,.166,.022,.189)
 bake(tool)
 let steam=Array.from({length:5},(_,i)=>{
 let mat=mats['vapor'+i]??=new T.MeshBasicMaterial({color:0xfffaf1,transparent:true,opacity:.22,depthWrite:false})
 return oval(world,mat,0,0,0,.08,.12)
 })
 let snack=group(world)
 if(isTea)cyl(snack,0x95552c,0,0,0,.214,.018)
 else if(n===2&&!id)cyl(snack,0xe7ad58,0,0,0,.385,.026)
 else for(let i of [-1,1]){oval(snack,0xba5d19,.173*i,0,0,.171,.069,.177);oval(snack,0xf4ac52,.173*i,.048,0,.159,.042,.165)}
 bake(snack)
 let heat=cyl(world,mats.fire??=new T.MeshBasicMaterial({color:0xff8736}),x-.55,1.168,-5,.438,.047)
 return {cook,tool,snack,steam,heat,x,id}
 })
}
function kitchenActive(j){return L.tray[j]<6+L.equipment[1]*2||j===1&&open(3)&&L.tray[3]<6+L.equipment[1]*2}
function cookMotion(dt){
 for(let {cook,tool,snack,steam,heat,x,id} of world.kitchen){
 let unlocked=open(id),active=unlocked&&kitchenActive(id)
 cook.visible=unlocked;heat.visible=tool.visible=snack.visible=active
 for(let v of steam)v.visible=active
 if(!unlocked)continue
 let source=id===1&&open(3)&&L.tray[1]>=6+L.equipment[1]*2?3:id
 let u=cooks[source]/food[source][1],cycle=u*Math.PI*2,tea=id===1
 let flip=tea?0:Math.sin(Math.PI*Math.max(0,Math.min(1,(u-.38)/.28)))
 let work=active?1:0
 cook.position.x=x-.28+.093*Math.sin(cycle)*work
 cook.rotation.y=work*(.19*Math.sin(cycle)-.21)
 cook.pose(dt,false)
 cook.cuisine(cycle,flip,work)
 if(!active)continue
 let grip=cook.grip()
 let end=new T.Vector3(x-.55+.21*Math.sin(cycle*2),tea?1.75:1.24+.28*flip,-5+.138*Math.cos(cycle*2))
 tool.position.copy(grip)
 let vector=end.sub(grip)
 tool.scale.y=vector.length()/.92
 tool.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),vector.normalize())
 snack.position.set(x-.55,tea?1.784:1.29+.46*flip,-5)
 snack.rotation.x=!tea&&u>.38?Math.PI*2*Math.min(1,(u-.38)/.28):0
 heat.scale.y=.038+.01*Math.sin(t*19)
 steam.forEach((v,i)=>{
 let life=(t*.83+i*.2)%1
 v.position.set(x-.55+.16*Math.cos(i*5+t*.75)+.17*life,(tea?1.81:1.37)+.68*life,-5+.136*Math.sin(i*5))
 v.scale.setScalar(.09*Math.sin(Math.PI*life));v.scale.y*=1.68
 })
 }
}
