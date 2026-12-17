const saveKey='tawa.local.1'
function fresh(){return {k:2,cash:0,paid:0,tray:[2,0,0,0],stock:[0,0,0,0],bank:0,levels:[0,0,0],staff:[false,false,false,false,false],stars:0,time:0,served:0,dirty:[],hand:[],stamp:Date.now()}}
let state={n:0,places:[fresh()],sound:true},persistent=true
try{let s=JSON.parse(localStorage.getItem(saveKey));if(s?.places?.length)state=s}catch{persistent=false}
let n,L,food,plan,mult,world,building,chef,workers,people,meals,mark,plateMeshes,piles,queues,spawn,cooks,timers,delivery,orders,seats,paused=false,t=0,last=0,auto=0,notice,ac
const fmt=v=>'₹'+Math.round(v).toLocaleString('en-IN'),point=(x,z)=>({x,z})
function notify(msg){if(offscreen)return;$('#toast').textContent=msg;clearTimeout(notice);notice=setTimeout(()=>$('#toast').textContent='',2700)}
function sound(f){
 if(offscreen)return
 if(!state.sound||!ac)return
 let a=ac.createOscillator(),g=ac.createGain();a.frequency.value=f;g.gain.setValueAtTime(.045,ac.currentTime);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+.17);a.connect(g).connect(ac.destination);a.start();a.stop(ac.currentTime+.18)
}
function save(){
 if(offscreen)return
 let now=Date.now();L.stamp=now;for(let room of rooms)if(room)room.L.stamp=now
 try{localStorage.setItem(saveKey,JSON.stringify(state))}catch{if(persistent)notify('Saving unavailable');persistent=false}
}
let floor=0
const floorNames=['Market hall','Garden terrace','Sky lounge']
function floorStore(i,f){
 if(f<0)return null
 return f===0?state.places[i]:state.upper?.[i]?.[f-1]
}
function stars(){return [...state.places,...(state.upper||[]).flat()].reduce((a,b)=>a+(b?.stars||0),0)}
function profit(l=L){return (1+(l.tier||0)*.25+l.levels[2]*.2+stars()*.05+Math.max(0,l.k-21)*.1)}
function earned(l,i){
 let secs=Math.min(7200,Math.max(0,(Date.now()-l.stamp)/1000))
 l.stamp=Date.now()
 if(!(assigned(l,0)&&assigned(l,1)))return 0
 let rate=cities[i][3][0][2]*6**i*.35*profit(l)*(assigned(l,0)>1?1.65:1)
 let v=Math.floor(rate*secs*(i===state.n?.4:.5))
 l.bank+=v;return v
}
function build(){
 if(building)dispose(building)
 building=group(world);seats=[3,5,8,9,14,15,20,20,20,20].filter(i=>L.k>=i).length
 court(building,n,L.k,seats);floorPlan()
}
// Floor-local state. The active court draws frames. Other open courts run the same jobs.
let rooms=[],offscreen=false,inLift=null,car
function currentLight(){
 scene.background.set([0x9cbcc8,0x94cbd5,0x1d2944][floor])
 sun.color.set([0xffecd5,0xffeaca,0xf3d6cd][floor])
}
function remember(){
 let local=rooms[floor]??={}
 Object.assign(local,{floor,L,world,building,chef,workers,people,meals,mark,plateMeshes,piles,queues,spawn,cooks,timers,delivery,orders,seats,paths,tiles,guests,crew,fx,trail,board,ring,bodies,snapCache,cashier,rider,pad:spots[8]})
 return local
}
function bindFloor(local){
 ;({floor,L,world,building,chef,workers,people,meals,mark,plateMeshes,piles,queues,spawn,cooks,timers,delivery,orders,seats,paths,tiles,guests,crew,fx,trail,board,ring,bodies,snapCache,cashier,rider}=local);spots[8]=local.pad
}
function createOther(f){
 if(rooms[f])return rooms[f]
 let old=remember(),selection=selected,wasWatch=watch,rows=workersUI,oldCam=cam,oldVel=velocity
 offscreen=true
 try{
 initialize(n,f)
 world.visible=false;chef.visible=false;remember()
 }finally{
 bindFloor(old);state.floor=floor;offscreen=false;currentLight()
 selected=selection;watch=wasWatch;workersUI=rows;cam=oldCam;velocity=oldVel
 }
 return rooms[f]
}
function loadCity(i,f=0){
 if(world){
 save()
 for(let room of rooms)if(room)dispose(room.world)
 rooms=[]
 }
 inLift=null;resetCar()
 initialize(i,f)
 remember()
 for(let j=0;j<3;j++)if(floorStore(n,j)&&j!==floor)createOther(j)
 save()
}
function stepOthers(dt){
 if(rooms.length<2)return
 let old=remember()
 offscreen=true
 try{
 for(let room of rooms)if(room&&room!==old){
 bindFloor(room);settle();runShift(dt);remember()
 }
 }finally{bindFloor(old);offscreen=false}
}
function tick(dt){
 t+=dt;L.time+=dt;settle()
 if(inLift)advanceLift(dt)
 else movePlayer(dt)
 follow(dt)
 runShift(dt)
 stepOthers(dt)
 if((auto+=dt)>5){auto=0;save()}
}
function reportRoom(i){
 let l=floorStore(n,i)
 if(!l)return ''
 let on=assigned(l,0)+assigned(l,1)+assigned(l,2)+assigned(l,3)
 return on+' on shift · '+l.served+' served · '+fmt(l.cash+l.bank)
}

function initialize(i,f){
 goal=null
 if(!offscreen){clearTimeout(notice);$('#toast').textContent=''}n=state.n=i;state.places[i]??=fresh();state.upper??=[];state.upper[i]??=[]
 floor=state.floor=f>0&&floorStore(i,f-1)?.k>=20?f:0
 L=floor?(state.upper[i][floor-1]??=fresh()):state.places[i]
 L.equipment??=[0,0,0];L.tier=floor;mult=6**i;plan=plans(i);food=cities[i][3]
 L.loads??=hires.map(()=>[]);L.training??=hires.map(()=>0)
 tables[9]=[1.02,6.08];tables[8]=[-1,6.08];tables[7]=[-3,6.08];tables[6]=[-5,6.08];let order=[[-3,0,3],[3,-3,0],[0,3,-3]][i]
 order.forEach((x,j)=>spots[j][0]=x)
 for(let j=0;j<6;j++){let col=i===1?+(j<3):+(j>=3),row=(j+(i===2?1:0))%3;tables[j]=[col?-1.45:-3.8,-1.6+row*2.6]}
 teamSetup();let v=earned(L,i);if(v)notify('Staff earned '+fmt(v)+' while away')
 world=group(scene);building=null;build()
 chef=person(world,1,true);chef.position.set(L.k>=8?0:-1,0,-.1)
 workers=names.map((_,j)=>person(world,j+2,false))
 people=Array.from({length:30},(_,j)=>person(world,j+2))
 meals=food.map((_,j)=>{let proto=bake(meal(world,j,i));return Array.from({length:36},(_,a)=>a?add(world,proto.clone(),0,0,0):proto)})
 plateMeshes=Array.from({length:26},()=>cyl(world,cream,0,1,0,.243,.045))
 piles=Array.from({length:8},()=>box(world,0x448249,0,0,0,.45,.092,.24))
 mark=shape(world,geo.pad??=new T.RingGeometry(.8,1,64),new T.MeshBasicMaterial({color:0xffb224,side:T.DoubleSide}),0,.042,0,1,1,1);mark.rotation.x=-Math.PI/2
 onboard();setupTraffic();stationTeam();guideInit();deliveryVan();lesson="";invest=false;lastBuild=-1;queues=[[],[]];spawn=[0,.7];cooks=[0,0,0,0];timers={};delivery=45;orders=0
 $('#city').textContent=cities[i][0];save()
}
const cap=()=>4+2*L.levels[1],open=j=>L.k>=[2,6,11,22][j]&&j<food.length,dist=([x,z])=>Math.hypot(chef.position.x-x,chef.position.z-z)
function near(i){return !offscreen&&!inLift&&dist(spots[i])<(i===8?.96:1.45)}
function act(key,wait,fn){if((timers[key]||0)>t)return;timers[key]=t+wait;fn()}
function combo(){return n===1&&open(3)&&Math.random()<.5?3:1}
function collect(){
 if(L.bank){shoot(-2,spots[5],pos(chef));if(!assigned(L,3))notify('Collected '+fmt(L.bank));L.cash+=L.bank;L.bank=0;sound(940)}
}
// Walkable floor, 25 cm cells. Cache a distance field per destination.
let paths,tiles,guests,crew,velocity,cam,guide,fx,trail,board,ring,focus,arrival,stamp,blueprint
const W=51,H=50,cell=i=>[i%W/4-6.25,Math.floor(i/W)/4-4],sq=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),pos=o=>[o.position.x,o.position.z]
// Body centers stay separated during every substep. Only a diner may use its reserved stool.
const gap=.667
let bodies=[]
function free(x,z,seat=-1){
 if(z>6.85&&((Math.abs(x-2.8)<.29||Math.abs(x-5.2)<.29)||x>2.8&&x<5.2&&z>7.99))return false
 if(x< -6.1||x>6.26||z< -4||z>8.16)return false
 if(x>2.99&&x<5.01&&z> -3.13&&z<5.63)return false
 if(z>6.65&&z<7.87&&L.k>=17&&Math.abs(x+.96)<1.4)return false
 if(Math.hypot(x+5.98,z-7.74)<.68)return false
 if(seats<=6&&Math.hypot(x+4,z-5.8)<.68||L.k>=7&&x< -5.7&&Math.abs(z-1)<1.1||L.k>=10&&x< -5.7&&Math.abs(z-3.5)<1.1||L.k>=13&&Math.hypot(x+4,z+3.3)<.64)return false
 for(let i=0;i<seats;i++){
 let [a,b]=tables[i]
 if((x-a)**2+(z-b)**2<.93**2||i!==seat&&(x-a)**2+(z-b+1)**2<.57**2)return false
 }
 return true
}
function clearOf(o,x,z,others=bodies){
 for(let a of others)if(o!==a&&(a.position.x-x)**2+(a.position.z-z)**2<gap*gap)return false
 return true
}
function settle(){
 bodies=[]
 let passenger=!offscreen&&inLift&&inLift.stage!=='ride'?inLift.o:null
 let passengerPlayer=!offscreen&&inLift?.stage!=='ride'
 let actors=[...(passengerPlayer?[chef]:[]),...(passenger?[passenger]:[]),...guests.filter(g=>g.stage==='eat'||g.stage==='seat'||g.stage==='rise').map(g=>g.o),...workers.filter((o,i)=>hired(L,i)&&(offscreen||inLift?.o!==o)),...guests.map(g=>g.o)]
 for(let o of actors){
 if(bodies.includes(o))continue
 let {x,z}=o.position
 if(o.street){bodies.push(o);continue}
 if(!free(x,z,o.seat)||!clearOf(o,x,z)){
 let best=Infinity,id=-1
 for(let j=0;j<tiles.length;j++)if(tiles[j]){
 let [u,v]=cell(j),d=(u-x)**2+(v-z)**2
 if(d<best&&clearOf(o,u,v)){id=j;best=d}
 }
 if(id>=0){let [u,v]=cell(id);o.position.set(u,0,v)}
 }
 bodies.push(o)
 }
}
// Look for an open detour when a planned route is occupied.
function bypass(o,dest){
 let start=snap(pos(o)),end=snap(dest),todo=[start],from=new Int16Array(tiles.length).fill(-1),best=start,score=Infinity
 from[start]=start
 for(let k=0;k<todo.length;k++){
 let a=todo[k],d=sq(cell(a),cell(end))
 if(d<score){best=a;score=d}
 if(a===end)break
 for(let dir of steps){
 let j=a+dir
 if(!tiles[j]||from[j]!==-1)continue
 if(Math.abs(dir)>1&&Math.abs(dir)!==W&&(!tiles[a+Math.sign(dir)*W]||!tiles[j-Math.sign(dir)*W]))continue
 let [x,z]=cell(j)
 if(!clearOf(o,x,z))continue
 from[j]=a;todo.push(j)
 }
 }
 if(best===start)return null
 let points=[]
 for(let j=best;j!==start;j=from[j])points.push(cell(j))
 return points.reverse()
}
function steer(o,dx,dz,dt,dest){
 let len=Math.hypot(dx,dz),p=o.position
 if(len<.0001){stride(o,0,dt);return}
 let x=p.x,z=p.z
 if(o!==chef&&dest&&o.yieldTo>t){stride(o,0,dt);return}
 let bias=o.turnSide||1
 let angles=[0,.42*bias,-.42*bias,.84*bias,-.84*bias,1.24*bias,-1.24*bias,1.55*bias,-1.55*bias]
 if(o!==chef&&dest&&len>.001){
 let forward=1
 for(let b of bodies)if(o!==b){
 let a=b.position.x-x,c=b.position.z-z,dd=a*a+c*c
 if(dd>1.42||a*dx+c*dz<=0)continue
 let lateral=(a*dz-c*dx)/len
 if(Math.abs(lateral)<.64){
 forward=Math.min(forward,Math.max(.34,(Math.sqrt(dd)-.63)*2.3))
 if(!o.preferUntil||o.preferUntil<t){o.turnSide=lateral>.05?-1:1;o.preferUntil=t+.68}
 }
 }
 dx*=forward;dz*=forward
 }
 for(let angle of angles){
 let c=Math.cos(angle),s=Math.sin(angle),u=dx*c+dz*s,v=dz*c-dx*s
 if(!free(x+u,z+v,o.seat)||!free(x+u*.5,z+v*.5,o.seat)||!clearOf(o,x+u,z+v))continue
 p.x+=u;p.z+=v;break
 }
 let ax=p.x-x,az=p.z-z,speed=Math.hypot(ax,az)/dt
 if(dest){
 let key=snap(dest)
 if(o.pathKey!==key){o.pathKey=key;o.via=null;o.check=t}
 if(t>=(o.check||0)){
 let here=sq(pos(o),cell(key))
 if(o.lastD!==undefined&&here>o.lastD-.16&&here>.2)o.via=bypass(o,dest)
 o.lastD=here;o.check=t+.42
 }
 }
 if(o!==chef&&dest){
 let reversal=(o.lastAX||0)*ax+(o.lastAZ||0)*az
 if(speed<.05||reversal<-.0007){
 o.yieldTo=t+.14+(o.id%5)*.019;o.check=Math.min(o.check||t,t+.12)
 stride(o,0,dt);o.lastAX=0;o.lastAZ=0;return
 }
 o.lastAX=ax;o.lastAZ=az
 }
 if(speed>.14)face(o,Math.atan2(ax,az),o===chef?dt:dt*.55)
 stride(o,speed,dt)
}
function aim(o,dest){
 if(o.pathKey===snap(dest)&&o.via?.length){
 while(o.via.length&&sq(pos(o),o.via[0])<.072)o.via.shift()
 if(o.via.length)return o.via[0]
 }
 return route(o,dest)
}
function stride(o,s,dt){
 o.phase=(o.phase||0)+Math.min(4.5,s)*dt*4.05
 o.gait=(o.gait||0)+(Math.min(1,s/2.5)-(o.gait||0))*(1-Math.exp(-dt*18))
}
function walk(o,dest,dt,s=2.45,look=0,range=.19){
 if(sq(pos(o),cell(snap(dest)))<range){
 stride(o,0,dt);face(o,look,dt);o.via=null;return true
 }
 let [a,b]=aim(o,dest),p=o.position,x=a-p.x,z=b-p.z,d=Math.hypot(x,z),k=Math.min(1,s*dt/Math.max(.001,d))
 steer(o,x*k,z*k,dt,dest)
 return false
}

let snapCache
function grid(){
 snapCache=new Map
 paths=new Map;tiles=Array.from({length:W*H},(_,i)=>free(...cell(i)))
}
function snap([x,z]){
 let id=Math.round((z+4)*4)*W+Math.round((x+6.25)*4)
 if(tiles[id]&&sq(cell(id),[x,z])<.2)return id
 let key=x+","+z;if(snapCache.has(key))return snapCache.get(key)
 let min=Infinity
 for(let i=0;i<tiles.length;i++)if(tiles[i]){
 let d=sq([x,z],cell(i));if(d<min){min=d;id=i}
 }
 if(snapCache.size<200)snapCache.set(key,id);return id
}
const steps=[1,-1,W,-W,W+1,W-1,-W+1,-W-1]
function field(id){
 if(paths.has(id))return paths.get(id)
 let f=new Int16Array(W*H).fill(-1),q=[id];f[id]=0
 for(let k=0;k<q.length;k++){
 let i=q[k]
 for(let d of steps){
 let j=i+d
 if(!tiles[j]||f[j]!==-1)continue
 if(Math.abs(d)>1&&Math.abs(d)!==W&&(!tiles[i+Math.sign(d)*W]||!tiles[j-Math.sign(d)*W]))continue
 f[j]=f[i]+1;q.push(j)
 }
 }
 if(paths.size>90)paths.clear()
 paths.set(id,f);return f
}
function nextCell(a,b){
 let f=field(b),best=a,c=Infinity
 for(let d of steps){
 let j=a+d
 if(f[j]!==f[a]-1||f[j]<0)continue
 if(Math.abs(d)>1&&Math.abs(d)!==W&&(!tiles[a+Math.sign(d)*W]||!tiles[j-Math.sign(d)*W]))continue
 let v=sq(cell(j),cell(b))
 if(v<c){best=j;c=v}
 }
 return best
}
function route(o,dest){
 let a=snap(pos(o)),b=snap(dest),i=a
 for(let count=0;count<4&&i!==b;count++){
 let j=nextCell(i,b),[x,z]=cell(j),[u,v]=pos(o)
 if([.25,.5,.75].some(k=>!free(u+k*(x-u),v+k*(z-v))))break
 i=j
 }
 return cell(i)
}
function face(o,angle,dt){
 let d=angle-o.rotation.y;o.rotation.y+=Math.atan2(Math.sin(d),Math.cos(d))*(1-Math.exp(-16*dt))
}

function movePlayer(dt){
 let p=chef.position,x=joyX+key('d','arrowright')-key('a','arrowleft'),z=joyZ+key('s','arrowdown')-key('w','arrowup'),d=Math.hypot(x,z)
 if(d>.05){kitchenView=-1;if(watch>=0)closeCrew();let c=Math.cos(yaw),u=Math.sin(yaw);[x,z]=[c*x+u*z,-u*x+c*z];goal=null;invest=true;lastBuild=-1}
 if(goal){
 if(sq(pos(chef),cell(snap(goal)))<.14)goal=null
 else{let [a,b]=aim(chef,goal);x=a-p.x;z=b-p.z;d=Math.hypot(x,z);if(d>.001){x/=d;z/=d;d=1}}
 }
 let speed=(4.45+.48*L.levels[0])/Math.max(1,d)
 velocity.lerp(new T.Vector2(x*speed,z*speed),1-Math.exp(-dt*(d?14:24)))
 let vx=velocity.x*dt,vz=velocity.y*dt
 steer(chef,vx,vz,dt,goal)

}
function shoot(id,start,end){
 if(offscreen)return
 let o=id===-2?box(world,0x61bc6d,0,0,0,.42,.085,.24):id===-1?cyl(world,cream,0,0,0,.24,.05):add(world,meals[id][0].clone(),0,0,0)
 o.visible=true;fx.push({o,start,end,born:t})
}
function animateFX(){
 fx=fx.filter(f=>{
 let k=Math.min(1,(t-f.born)/.3),[x,z]=f.start,[a,b]=f.end
 f.o.position.set(x+(a-x)*k,1.1+1.35*k*(1-k),z+(b-z)*k);f.o.rotation.y=k*.35;if(f.burst){f.o.position.y+=3*k*(1-k);f.o.rotation.x=k*9;f.o.scale.multiplyScalar(.98)}
 if(k===1)f.o.removeFromParent()
 return k<1
 })
}
function sidewalk(g,dt){
 let o=g.o,p=o.position,point=g.route[0],dx=point[0]-p.x,dz=point[1]-p.z,d=Math.hypot(dx,dz)
 if(d<.08){
 if(g.route.length>1){g.route.shift();return}
 if(g.stage==='depart'){g.stage='gone';o.visible=false;o.street=false;bodies=bodies.filter(a=>a!==o)}
 else if(clearOf(o,5.76,-3.65)){
 o.street=false;o.seat=undefined;g.stage='queue';queues[g.j].push(g)
 }
 return
 }
 let k=Math.min(1,(g.stage==='depart'?2.15:2.42)*dt/d)
 let x=p.x+dx*k,z=p.z+dz*k
 if(clearOf(o,x,z)){
 p.x=x;p.z=z;stride(o,d*k/dt,dt);face(o,Math.atan2(dx,dz),dt)
 }else stride(o,0,dt)
}
function enter(j){
 // Reserve room for lift passengers even during a rush.
 if(guests.length>=people.length-2)return false
 let o=people.find(o=>o!==inLift?.o&&!guests.some(g=>g.o===o));if(!o)return false
 let entry=floor?[6.1,7.85]:[L.served||guests.length?18.5:8.65,-9.25]
 if(!clearOf(o,...entry))return false
 bodies.push(o);o.seat=undefined;o.via=null;o.lastD=undefined;o.lower=0
 let g={o,j,age:0,stage:floor?'queue':'approach',count:L.served?1+Math.floor(Math.random()*3):1,extra:open(1)&&Math.random()<.4?combo():-1}
 o.street=!floor;o.visible=true;o.position.set(entry[0],0,entry[1]);o.rotation.y=floor?Math.PI:-Math.PI/2;o.sit(false)
 if(!floor)g.route=[[6.04,-9.25],[5.76,-8.66],[5.76,-3.68]]
 guests.push(g);if(floor)queues[j].push(g);return true
}
function leaveCourt(g,dt){
 let o=g.o
 if(floor){if(walk(o,g.tip!==undefined?[1.47,8]:[5.75,-3.8],dt,2.8,0,.33)){g.stage='gone';o.visible=false}return}
 // Use the full width of the doorway. Converging on a single point here
 // can trap a departing guest behind someone who is still inside.
 let {x,z}=o.position
 if(x> -4.94||z> -3.43){walk(o,[-5.55,-3.85],dt,2.45,Math.PI,.12);return}
 o.street=true;g.stage='depart';g.route=[[x,-5.1],[-5.55,-7.92],[-6.28,-8.73],[-21,-8.73]]
}

function pay(g){
 if(cashier){cashier.paidUntil=t+1.25;cashier.o.reach()}else chef.reach();g.o.reach(spots[3+g.j])
 let id=g.j*2,total=g.count*food[id][2]
 L.stock[id]-=g.count
 if(g.extra>=0){L.stock[g.extra]--;total+=food[g.extra][2]+2}
 total=Math.round(total*profit()*mult)
 L.bank+=total;L.served++;sound(720);shoot(id,spots[3+g.j],pos(g.o));shoot(-2,pos(g.o),spots[5])
 queues[g.j].shift();g.stage='exit';g.paid=true
 if(L.lastSeat!==true||Math.random()<.55){
 for(let i=0;i<seats;i++)if(!L.dirty[i]&&!guests.some(h=>h.seat===i)){
 g.stage='dine';g.seat=i;g.tip=Math.ceil(total*((L.k>=19?.3:.2)+L.equipment[2]*.05));L.lastSeat=true;break
 }
 }
}
function customers(dt){
 for(let j=0;j<(L.k>=12?2:1);j++){
 spawn[j]-=dt
 if(spawn[j]<=0&&queues[j].length+guests.filter(g=>g.j===j&&g.stage==="approach").length<(j===0&&L.k>=12?3:5)&&enter(j)){spawn[j]=L.k>=21?2.9:3.65}
 }
 for(let g of guests){
 let {o,j}=g
 if(g.stage==='liftExit')continue
 if(g.stage==='approach'||g.stage==='depart'){sidewalk(g,dt);continue}
 if(g.stage==='queue'){
 let q=queues[j],index=q.indexOf(g),z=spots[3+j][1]
 let dest=[5.25,z+index*.91]
 let arrived=walk(o,dest,dt,2.28,-1.57,.27)
 if(!arrived)continue
 g.age+=dt
 if(g.age>=25){q.splice(index,1);g.stage='exit';g.angry=true;continue}
 if(index===0&&(near(5)||cashier)&&L.stock[j*2]>=g.count&&(g.extra<0||L.stock[g.extra]))act('till'+j,.66-.12*(cashier?L.training[cashier.i]:0),()=>pay(g))
 }else if(g.stage==='dine'){
 let [x,z]=tables[g.seat],side=g.side??=o.position.x>x?1:-1
 let entry=[x+side*.78,z-1]
 if(walk(o,entry,dt,2.2,0,.24)){
 g.stage='seat';o.seat=g.seat
 }else if(t>(g.swapAt??=t+7)){g.side=-side;g.swapAt=t+7}
 }else if(g.stage==='seat'){
 let [x,z]=tables[g.seat],dx=x-o.position.x,dz=z-1-o.position.z
 let d=Math.hypot(dx,dz),k=Math.min(1,dt*1.35/Math.max(.001,d))
 steer(o,dx*k,dz*k,dt);face(o,0,dt)
 if(d<.128){
 o.sit(true);g.stage='eat';L.dirty[g.seat]={left:6,tip:g.tip};o.mealTime=t
 }
 }else if(g.stage==='eat'){
 let a=L.dirty[g.seat]
 stride(o,0,dt)
 if(!a||a.left<=0){o.sit(false);g.stage='rise';g.rise=t}
 }else if(g.stage==='rise'){
 if(t-g.rise<.42)continue
 let [x,z]=tables[g.seat],side=g.side
 if(t-g.rise>2){g.side=-side;g.rise=t-.45}
 steer(o,side*dt*1.55,0,dt)
 if(free(...pos(o))){o.seat=undefined;g.stage='exit';g.seat=undefined}
 }else leaveCourt(g,dt)



 }
 guests=guests.filter(g=>g.stage!=='gone')
}
function station(i){return spots[i===3?1:i]}
const names=['Dev','Zia','Tara','Ari','Kai','Mina'],colors=['#ffa57d','#e1c1ff','#98df9f','#86cff8','#fba2c3','#ffcd68']
const jobs=['Stock food','Take orders','Clean tables','Collect cash','Take a break'],defaults=[0,1,2,3,0,1]
let selected=5,watch=-1,workersUI=[],cashier=null
const hired=(l,i)=>i===5||!!l.staff[i]
const assigned=(l,r)=>defaults.filter((v,i)=>hired(l,i)&&(l.roles?.[i]??v)===r).length
function teamSetup(){
 L.roles??=defaults.slice()
 L.cargo??=defaults.slice()
 L.loads[5]??=[];L.training[5]??=0
 selected=5;watch=-1;cashier=null
 $('#teamPanel').hidden=true;workersUI=[]
}
function onboard(){
 crew=workers.map((o,i)=>{
 o.position.set(i===5?.8:1+i*.35,0,i===5?.7:5);o.visible=hired(L,i)
 let tag=shape(o,geo.badge??=new T.RingGeometry(.325,.392,36),mats['badge'+i]??=new T.MeshBasicMaterial({color:colors[i],side:T.DoubleSide}),0,.056,0,1,1,1);tag.rotation.x=-Math.PI/2
 box(o,colors[i],0,1.07,.169,.155,.137,.04)
 return {o,i,load:L.loads[i],ready:false,job:L.roles[i],task:'Starting shift',idle:false,tag}
 })
 people.forEach(o=>o.visible=false)
 guests=[];velocity=new T.Vector2;cam=new T.Vector2(0,0);fx=[];focus=0;arrival=0;stamp=-1
}
function status(w,task,idle=false){w.task=task;w.idle=idle}
function staff(dt){
 cashier=null
 let reserved=new Set(),fetching=new Set(),tillTaken=false,cashTaken=false
 for(let i=0;i<crew.length;i++){
 let w=crew[i],{o,load}=w;o.visible=hired(L,i);w.ready=false
 if(!o.visible||!offscreen&&inLift?.o===o)continue
 let job=load.length?L.cargo[i]:L.roles[i]
 if(job!==w.job){w.want=undefined;w.job=job}
 let speed=2.8+L.training[i]*.4
 // If a rider is pinned at the till, step aside briefly and retain any load.
 if(!offscreen&&inLift?.stage==='walk'&&inLift.age>1.4){
 let p=o.position
 if(p.z>2.6&&p.z<5.9&&p.x>.8&&p.x<3&&[chef,inLift.o].some(r=>sq(pos(r),pos(o))<.95&&r.position.z<p.z))w.clearUntil=t+.85
 if(w.clearUntil>t){
 status(w,'Making room')
 walk(o,[.05,3.05+(i%3)*.82],dt,speed)
 continue
 }
 }
 function wait(text,at=[.1+i*.45,2.65]){
 let there=walk(o,at,dt,speed,0)
 status(w,there?text:'Returning',there)
 }
 if(job===4){wait('On break',[-5.34,-1+i*.83]);continue}
 if(job===1){
 if(tillTaken){wait('Till covered',[.5+i*.24,1.68]);continue}
 tillTaken=true
 w.ready=walk(o,[2.95,4.03],dt,speed,1.57,.46)
 if(w.ready)cashier=w
 let has=queues.some((q,j)=>q.length&&L.stock[j*2]>=q[0].count&&(q[0].extra<0||L.stock[q[0].extra]))
 if(!w.ready)status(w,'To till')
 else if(w.paidUntil>t)status(w,'Taking payment')
 else if(has)status(w,'At till')
 else status(w,'Waiting at till',true)
 continue
 }
 if(job===3){
 if(load.length){
 status(w,'Banking '+fmt(load[0]))
 if(walk(o,[.25,3.25],dt,speed)){L.cash+=load.pop();sound(900)}
 }else if(L.bank&&!cashTaken){
 cashTaken=true;status(w,'Collecting cash')
 let handoff=cashier&&sq(pos(o),pos(cashier.o))<1.02
 if(handoff||walk(o,[2.75,3.55],dt,speed,1.57,.62)){
 let source=handoff?pos(cashier.o):spots[5]
 o.reach(source);if(handoff)cashier.o.reach(pos(o))
 load.push(L.bank);L.cargo[i]=3;L.bank=0;shoot(-2,source,pos(o))
 }
 }else wait('Waiting for cash',[2.25-i*.26,3.25])
 continue
 }
 if(job===2){
 let idx=L.dirty.findIndex((a,k)=>a&&a.left<=0&&!reserved.has(k))
 if(load.length){
 status(w,'To plate bin')
 let bin=spots[L.k>=13?7:6]
 if(sq(pos(o),bin)<1.18||walk(o,L.k>=13?[-3.18,-3.37]:bin,dt,speed,Math.PI,.32)){o.reach(bin);load.pop();sound(290)}
 }else if(idx>=0){
 reserved.add(idx);status(w,'Clearing '+String.fromCharCode(65+idx))
 if(walk(o,[tables[idx][0]+1,tables[idx][1]],dt,speed,-1.57,.48)){o.reach(tables[idx]);L.dirty[idx]=null;load.push(-1);L.cargo[i]=2;shoot(-1,tables[idx],pos(o))}
 }else wait(seats?'Tables clean':'No tables yet',[-5.1,4.5-i*.68])
 continue
 }
 if(load.length){
 let id=load[0],j=id===2?4:3
 status(w,'Serving '+load.length+'×')
 if(walk(o,[2.75,spots[j][1]+(i%2?.5:-.25)],dt,speed,1.57,.51)){
 o.reach(spots[j]);shoot(id,pos(o),spots[j]);L.stock[id]+=load.length;load.length=0
 }
 }else{
 let ids=food.map((_,a)=>a).filter(a=>open(a)&&L.tray[a]&&(a!==2||L.k>=12)&&L.stock[a]<12&&!fetching.has(a))
 if(!ids.includes(w.want)){
 let need=a=>queues.some((q,j)=>q[0]&&((a===j*2&&L.stock[a]<q[0].count)||(a===q[0].extra&&!L.stock[a])))?20:0
 ids.sort((a,b)=>L.stock[a]-L.stock[b]-need(a)+need(b))
 w.want=ids[0]
 }
 let id=w.want
 if(id===undefined){wait('Waiting for food',[-.4+i*.49,-2.75]);continue}
 fetching.add(id);status(w,'Picking up '+food[id][0])
 if(walk(o,[station(id)[0]+.5,-3.75],dt,speed,Math.PI,.54)){
 let count=Math.min(L.tray[id],2+L.training[i])
 for(let k=0;k<count;k++)load.push(id)
 L.cargo[i]=0;o.reach(station(id));L.tray[id]-=count;shoot(id,station(id),pos(o));w.want=undefined
 }
 }
 }
}
function closeCrew(){
 $('#teamPanel').hidden=true;watch=-1;workersUI=[]
}
function openCrew(i=selected){
 kitchenView=-1
 if(paused)return
 selected=i;watch=i;goal=null;invest=false;stop()
 let panel=$('#teamPanel');panel.hidden=false
 let list=$('#roster'),offset=list.scrollTop;list.replaceChildren();workersUI=[]
 for(let j of [5,0,1,2,3,4]){
 if(!hired(L,j))continue
 let row=document.createElement('button');row.className='worker'+(j===i?' chosen':'')
 row.style.setProperty('--badge',colors[j]);row.onclick=()=>openCrew(j)
 let face=document.createElement('span');face.textContent=names[j][0]
 let name=document.createElement('strong');name.textContent=names[j]
 let task=document.createElement('span');task.className='activity'
 let flag=document.createElement('em');row.append(face,name,task,flag);list.append(row);workersUI.push({j,task,flag})
 }
 list.scrollTop=offset;let chosen=list.querySelector('.chosen');if(chosen)chosen.scrollIntoView({block:'nearest'});let tasks=$('#tasks');tasks.replaceChildren()
 jobs.forEach((title,r)=>{
 let b=document.createElement('button');b.textContent=title;b.prepend(iconFor(['stack','cash','clean','speed','table'][r]));b.className=L.roles[i]===r?'chosen':''
 b.setAttribute('aria-pressed',String(L.roles[i]===r))
 b.onclick=()=>{
 L.roles[i]=r;crew[i].want=undefined;save();sound(790);openCrew(i)
 }
 tasks.append(b)
 })
 let links=$('#transfer');links.replaceChildren()
 if(i!==5)for(let j=0;j<3;j++){
 if(j===floor||j>0&&!(floorStore(n,j-1)?.k>=20))continue
 let b=document.createElement('button'),taken=floorStore(n,j)?.staff[i]
 b.disabled=!!taken||crew[i].load.length>0
 b.textContent=taken?names[i]+' already on F'+(j+1):'Ride together to F'+(j+1)
 b.dataset.to=j;b.dataset.taken=taken?'yes':'no'
 b.onclick=()=>ride(j,i)
 links.append(b)
 }
 updateCrew()
}
function updateCrew(){
 let team=crew.filter(w=>hired(L,w.i)),idle=team.filter(w=>w.idle).length
 $('#teamToggle').textContent='Team '+team.length+(idle?' · '+idle+' idle':'')
 if($('#teamPanel').hidden)return
 for(let b of $('#transfer').children)if(b.dataset.taken==='no'){
 b.disabled=!!crew[selected].load.length
 b.textContent=b.disabled?'Finishing delivery…':'Ride together to F'+(+b.dataset.to+1)
 }
 let w=crew[selected],busy=w.load.length&&L.cargo[selected]!==L.roles[selected]
 $('#stationStatus').textContent=[0,1,2].filter(open).map(j=>kitchenNames[j]+' · '+(kitchenActive(j)?'Cooking':'Tray full')).join('  /  ')
 $('#assignTitle').textContent=names[selected]+(busy?' · Finishing delivery first':' · Assign a job')
 $('#recruit').textContent='Hire & train'
 for(let {j,task,flag} of workersUI){
 let m=crew[j]
 task.textContent=m.task
 flag.textContent=m.idle?'Idle':'Working';flag.className=m.idle?'rest':''
 }
}
$('#teamToggle').onclick=()=>$('#teamPanel').hidden?openCrew():closeCrew()
$('#dismiss').onclick=closeCrew
$('#recruit').onclick=()=>menu('training')
function tags(){updateCrew();for(let w of crew)w.tag.scale.setScalar(watch===w.i?1.3:1)}
let rider,invest=false,lastBuild=-1,lesson='',until=0
function milestone(){
 let [x,z]=blueprint
 for(let i=0;i<14;i++){
 let a=i*2.4,r=.65+Math.random()*.55
 let o=box(world,i%2?gold:cream,x,0,z,.083,.14,.06)
 fx.push({o,start:[x,z],end:[x+Math.cos(a)*r,z+Math.sin(a)*r],born:t,burst:true})
 }
 let info={
 3:'Diners leave tips. Return their plates to the bin.',
 4:'Two griddles now cook twice as fast.',
 6:'Add drinks when a guest requests a combo.',
 7:'Open Upgrades for speed, stack size and profit.',
 10:'Hire more helpers under Upgrades. Assign jobs in Team.',
 11:'Build the second counter to serve the new dish.',
 12:'Take the new dish to the lower counter.',
 13:'Use the kitchen bin for a shorter trip.',
 17:'Stock the main counter for takeaway orders.',
 19:'Your diners now leave larger tips.',
 20:floor<2?'Full floor! Tap F'+(floor+1)+' to open '+floorNames[floor+1]+'.':'Your sky lounge is full.',
 21:'The new sign attracts guests faster.'
 }
 lesson=info[L.k]||'';until=t+5
}
function deliveryVan(){
 rider=group(world)
 let p=group(rider)
 for(let x of [-.53,.53]){
 let tire=cyl(p,0x181e1f,x,.27,0,.259,.15);tire.rotation.x=1.57
 cyl(p,steel,x,.27,0,.14,.158).rotation.x=1.57
 }
 box(p,0xac391f,0,.49,0,1.18,.28,.42)
 box(p,dark,-.18,.71,0,.7,.15,.39)
 box(p,gold,-.62,.94,0,.54,.65,.6)
 box(p,cream,-.62,.95,0,.55,.086,.61)
 box(p,0xad391b,.53,.78,0,.18,.71,.38).rotation.z=.22
 oval(p,cream,.62,1.09,0,.125,.128)
 oval(p,0x204a46,0,1.12,0,.197,.427,.215).rotation.z=-.21
 oval(p,0xd69553,.094,1.56,0,.17,.196)
 oval(p,dark,.123,1.542,0,.18,.083,.183)
 for(let v of [-1,1]){
 oval(p,0x233040,.085,.682,.222*v,.15,.337,.084).rotation.z=.35
 oval(p,0x204a46,.285,1.185,.174*v,.264,.083,.081).rotation.z=-.39
 }
 bake(p);rider.visible=false
}
function riderMotion(){
 if(L.k<17)return
 rider.visible=delivery<4||delivery>41&&rider.userData.depart
 if(!rider.visible)return
 let x=delivery>41?-.96+(45-delivery)*2.75:-.96-Math.max(0,delivery)*2.75
 rider.position.set(x,0,7.99)
}
function iconFor(name){
 const icons=[
 [/table|terrace/i,'M3 9h18v4H3z M6 13v7m12-7v7M6 6h12'],
 [/speed|runner|delivery/i,'M2 7h11M1 11h7M5 15h4M13 4l7 8-7 8M9 20l7-8-7-8'],
 [/profit|desk|cash|bonus/i,'M2 6h20v12H2z M15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0M5 12h.1M19 12h.1'],
 [/stack|counter|bin/i,'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5'],
 [/staff|cook|clean/i,'M16 7a4 4 0 1 0-8 0 4 4 0 1 0 8 0M4 21a8 8 0 0 1 16 0z'],
 [/travel|tour/i,'M4 21V4l5-2 7 3 5-2v15l-5 3-7-3zM9 2v16M16 5v16'],
 [/.*/,'M2 17h20M4 14a8 8 0 0 1 16 0zM12 6V3m-2 0h4M6 20h12']
 ]
 let svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 24 24')
 let path=document.createElementNS(svg.namespaceURI,'path')
 path.setAttribute('d',icons.find(([r])=>r.test(name))[1]);svg.append(path);return svg
}

function runShift(dt){

 for(let i=0;i<food.length;i++)if(open(i)){
 let factor=i===0?1+(L.k>=4)+(L.k>=18):i===2?1+(L.k>=16):1
 cooks[i]+=dt*factor*(1+L.equipment[0]*.2)
 if(cooks[i]>=food[i][1]){cooks[i]=0;L.tray[i]=Math.min(6+L.equipment[1]*2,L.tray[i]+1)}
 let stationIndex=i===3?1:i
 if(!(invest&&near(8))&&near(stationIndex)&&L.tray[i]&&L.hand.length<cap()&&(i!==2||L.k>=12))
 act('take'+i,.08,()=>{chef.reach(station(i));shoot(i,station(i),pos(chef));L.hand.push(i);L.tray[i]--;sound(340+L.hand.length*42)})
 }
 for(let j=0;j<(L.k>=12?2:1);j++){
 if(near(j+3))act('drop',.08,()=>{
 let h=L.hand.findIndex(i=>i===j*2||i===1||i===3)
 if(h!==-1){chef.reach(spots[j+3]);shoot(L.hand[h],pos(chef),spots[j+3]);L.stock[L.hand.splice(h,1)[0]]++;sound(480)}
 })
 }
 staff(dt);customers(dt)
 if(near(5))act('cash',.28,collect)
 for(let i=0;i<seats;i++){
 let a=L.dirty[i];if(!a)continue
 if(a.left>0){a.left-=dt;if(a.left<=0)L.bank+=a.tip}

 else if(!offscreen&&!inLift&&dist(tables[i])<1.17&&L.hand.length<cap()){chef.reach(tables[i]);shoot(-1,tables[i],pos(chef));L.hand.push(-1);L.dirty[i]=null}
 }
 if((near(6)&&seats<=6)||(near(7)&&L.k>=13))L.hand=L.hand.filter(i=>i!==-1)

 if(L.k>=17){
 delivery-=dt
 if(delivery<=0&&!orders)orders=4+Math.floor(Math.random()*5)
 if(orders&&near(9)&&L.stock[0]>=orders){L.cash+=Math.round(1.5*orders*food[0][2]*mult*profit());orders=0;rider.userData.depart=true;delivery=45;notify('Delivery complete')}
 }
 let next=plan[L.k-2]
 arrival=invest&&lastBuild!==L.k&&near(8)&&velocity.length()<1?arrival+dt:0
 if(next&&arrival>.28&&L.cash>0)act('pad',.05,()=>{
 let cost=next[1]*mult,pay=Math.min(L.cash,cost-L.paid,Math.ceil(cost/38))
 if(Math.random()<.26)shoot(-2,pos(chef),spots[8]);L.cash-=pay;L.paid+=pay
 if(L.paid===cost){
 blueprint=spots[8].slice();focus=t+1.1;goal=null;arrival=0;L.k++;invest=false;lastBuild=L.k;milestone();L.paid=0;sound(1150)
 if(L.k===plan.length+2){
 L.stars=1+(L.time<[5400,10800,14400][n])+(L.time<[3600,7200,10800][n])
 if(n<2){state.places[n+1]??=fresh();menu('map')}else menu('map')
 }else{notify(next[0]+' unlocked');build();settle()}
 save()
 }
 })
}
let goal=null
const seatLevels=[3,5,8,9,14,15,20],stageNames=['First service','Dining room','Kitchen team','Second counter','Takeaway','Grand court']
function phase(){return [3,7,12,17,21].filter(v=>L.k>=v).length}
function padSite(){
 let k=L.k+1,i=seatLevels.indexOf(k)
 if(i>=0)return tables[i].slice()
 return ({4:[spots[0][0],-3.4],6:[spots[1][0],-3.4],7:[-5.25,1],10:[-5.25,3.5],11:[spots[2][0],-3.4],12:[2.35,1.3],13:[-4,-3.3],16:[spots[2][0],-3.4],17:[-.84,5.65],18:[spots[0][0],-3.4],19:[.5,-2.25],21:[.75,1]})[k]||[.85,3.8]
}
function floorPlan(){
 spots[9]=[-.96,5.48];grid();spots[8]=cell(snap(padSite()))
 let [x,z]=spots[8];board=group(building,x,.037,z)
 let pale=mats.gridLine??=new T.MeshBasicMaterial({color:0xffefbd,transparent:true,opacity:.82})
 let tint=mats.gridFill??=new T.MeshBasicMaterial({color:0xe59422,transparent:true,opacity:.39})
 box(board,tint,0,0,0,1.8,.008,1.8)
 for(let j=-2;j<=2;j++)for(let dir of [0,1])box(board,pale,dir?j*.45:0,.011,dir?0:j*.45,dir?.023:1.82,.012,dir?1.82:.023)
 ring=box(board,0xfcc450,-.9,.032,.96,.01,.05,.09)
 board.visible=!!plan[L.k-2]
}
function teach(){
 let next=plan[L.k-2],need=next?next[1]*mult-L.paid:0
 let set=(id,msg,at=spots[id])=>({id,msg,at})
 if(invest&&next&&(goal||near(8))&&L.cash>0)return set(8,'Building '+next[0]+' · '+fmt(need))
 if(L.hand.includes(-1))return set(seats>6||L.k>=13?7:6,'Return the used plates')
 if(L.hand.length)return set(L.hand.includes(2)?4:3,'Place food on the counter')
 if(next&&L.cash>=need)return set(8,'Build '+next[0]+' · '+fmt(need))
 if(orders&&L.stock[0]>=orders)return set(9,'Dispatch '+orders+' portions')
 if(L.bank&&!assigned(L,3))return set(5,'Collect '+fmt(L.bank)+' from the till')
 for(let j=0;j<2;j++){
 let a=queues[j][0];if(!a)continue
 if(L.stock[j*2]<a.count)return set(j*2,'Pick up '+food[j*2][0])
 if(a.extra>=0&&!L.stock[a.extra])return set(1,'Add '+food[a.extra][0]+' to the order')
 if(!cashier&&!assigned(L,1))return set(5,'Take payment at the till')
 }
 let dirty=L.dirty.findIndex(a=>a&&a.left<=0)
 if(dirty>=0&&!assigned(L,2))return set(10,'Clear the table for tips',tables[dirty])
 if(orders&&L.stock[0]>=orders)return set(9,'Send the delivery')
 if(next&&assigned(L,0)&&assigned(L,1)&&L.cash)return set(8,'Invest in '+next[0])
 if(L.stock[0]>2&&L.k>=12)return set(2,'Restock '+food[2][0])
 return set(0,'Pick up '+food[0][0])
}
function guideInit(){
 trail=Array.from({length:17},()=>{let g=group(world);for(let side of [-1,1])box(g,arrowMat,side*.086,0,0,.095,.035,.265).rotation.y=-side*.8;return g})
 let halo=shape(chef,geo.halo??=new T.RingGeometry(.44,.495,40),arrowMat,0,.051,0,1,1,1);halo.rotation.x=-Math.PI/2
}
const arrowMat=new T.MeshBasicMaterial({color:0x028376})
let yaw=-.215,pitch=.63,radius=0
const picker=new T.Raycaster(),floorPlane=new T.Plane(new T.Vector3(0,1,0),0)
function floorAt(x,y){
 picker.setFromCamera(new T.Vector2(2*x/innerWidth-1,1-2*y/innerHeight),camera)
 return picker.ray.intersectPlane(floorPlane,new T.Vector3())
}
function follow(dt){
 if(inLift){liftFollow(dt);return}
 if(kitchenView>=0){focusChef(dt);return}
 let wide=state.wide&&watch<0,r=innerWidth/innerHeight,p=watch<0?chef.position:crew[watch].o.position
 let k=1-Math.exp(-5*dt)
 yaw+=((wide?0:floor?.36:-.215)-yaw)*k;pitch+=((wide?1.075:floor?.615:.68)-pitch)*k
 let zoom=wide?Math.max(floor?20.6:29.6,16.65/r):Math.max(floor?12.45:15.6,11.72/r)+(watch<0?velocity.length()*.24:0)
 let dist=zoom/(2*Math.tan(camera.fov*Math.PI/360))
 if(!radius)radius=dist
 radius+=(dist-radius)*k
 let x=wide?0:watch>=0?p.x:p.x*.67+velocity.x*.14+.66
 let z=wide?(floor?.92:-2.4):watch>=0?p.z:p.z*.74+velocity.y*.15-(floor?0:1.78)
 if(focus>t&&!wide&&watch<0){x=blueprint[0]*.7;z=blueprint[1]*.7}
 eyeY+=((wide?0:1.02)-eyeY)*k;let y=eyeY
 if(watch>=0&&innerWidth<innerHeight){let ahead=crew.filter(w=>w.o.visible).length>2?3.45:2.35;x+=Math.sin(yaw)*ahead;z+=Math.cos(yaw)*ahead}
 if(watch>=0&&innerWidth>=innerHeight){x+=Math.cos(yaw)*2.25;z-=Math.sin(yaw)*2.25}
 cam.x+=(x-cam.x)*k;cam.y+=(z-cam.y)*k
 let flat=Math.cos(pitch)*radius
 camera.position.set(cam.x+flat*Math.sin(yaw),y+Math.sin(pitch)*radius,cam.y+flat*Math.cos(yaw))
 camera.lookAt(cam.x,y,cam.y);camera.updateProjectionMatrix();camera.updateMatrixWorld()
}

function showGuide(){
 guide=teach()
 let {at}=guide,id=snap(pos(chef)),lastCell=snap(at)
 for(let j=0;j<trail.length;j++){
 let o=trail[j],a=cell(id);id=nextCell(id,lastCell);let b=cell(id);id=nextCell(id,lastCell)
 o.visible=sq(a,pos(chef))>.45&&sq(a,cell(lastCell))>.35
 if(o.visible){o.position.set(b[0],.08,b[1]);o.rotation.y=Math.atan2(cell(id)[0]-a[0],cell(id)[1]-a[1]);o.scale.setScalar(.86+.19*Math.sin(6*t-j))}
 }
 let [x,z]=spots[8],next=plan[L.k-2]
 mark.visible=!!next;mark.position.set(x,.083,z);mark.scale.setScalar(.89+.035*Math.sin(t*4))
 if(next){
 let progress=L.paid/(next[1]*mult)
 ring.scale.x=.01+1.8*progress;ring.position.x=-.9+.9*progress
 }
 $('#hint').textContent=kitchenView>=0?'Collect '+food[kitchenView][0]:guide.msg
 $('#lesson').textContent=t<until?lesson:!L.served&&t<10?'Mina runs the till. Tap Team to change her job.':''
 $('#coming').textContent=next?'Next · Lv '+(L.k+1)+'  /  '+next[0]+'  ·  '+fmt(next[1]*mult-L.paid):'District complete · View islands'
 let front=queues[0][0],info='Stack '+L.hand.length+'/'+cap()+' · '+L.served+' served'+(L.bank?' · Till '+fmt(L.bank):'')
 if(front&&L.hand.length)info='Stack '+L.hand.length+'/'+cap()+' · Order '+front.count+'×'+(front.extra<0?'':' + '+food[front.extra][0])
 if(orders&&L.hand.length===0)info+=' · Delivery ×'+orders
 if(kitchenView>=0)info=kitchenNames[kitchenView]+' · '+(kitchenActive(kitchenView)?'Cooking':'Tray full')+' · '+L.tray[kitchenView]+' ready'
 $('#carry').textContent=$('#toast').textContent||info
 $('#place').textContent=cities[n][1]+'  /  LV '+L.k
 $('#money').textContent=fmt(L.cash)
 $('#progress').style.width=100*L.k/(plan.length+2)+'%'
 $('#phaseText').textContent=stageNames[phase()]+'   '+L.k+' / '+(plan.length+2)
 $('#floors').textContent='F'+(floor+1)+(floor<2&&L.k>=20&&!floorStore(n,floor+1)?' ↑':'')
 $('#zoom').textContent=kitchenView>=0?'Back':state.wide?'Follow':'Overview'
}
function go(at){
 kitchenView=-1
 invest=at===spots[8]||sq(at,spots[8])<.17;lastBuild=-1
 let [x,z]=at
 goal=cell(snap([Math.max(-6,Math.min(6,x)),Math.max(-4,Math.min(7.75,z))]))
}
let kitchenView=-1
function viewKitchen(id){
 if(paused)resume()
 closeCrew();goal=null;stop();kitchenView=id
}
function focusChef(dt){
 let x=spots[kitchenView][0],k=1-Math.exp(-dt*5)
 cam.x+=(x-cam.x)*k;cam.y+=(-5.33-cam.y)*k
 eyeY+=(1.36-eyeY)*k;yaw+=(-.13-yaw)*k;pitch+=(.31-pitch)*k
 radius+=(Math.max(4.05,3.85/camera.aspect)/(2*Math.tan(camera.fov*Math.PI/360))-radius)*k
 let flat=Math.cos(pitch)*radius
 camera.position.set(cam.x+flat*Math.sin(yaw),eyeY+Math.sin(pitch)*radius,cam.y+flat*Math.cos(yaw))
 camera.lookAt(cam.x,eyeY,cam.y);camera.updateProjectionMatrix();camera.updateMatrixWorld()
}
function tapScene(px,py){
 if(kitchenView>=0){kitchenView=-1;return}
 let hit=floorAt(px,py)
 if(!hit)return
 let candidate=null,depth=Infinity
 function check(x,z,w,h,d,fn){
 let box=new T.Box3(new T.Vector3(x-w/2,0,z-d/2),new T.Vector3(x+w/2,h,z+d/2))
 let v=picker.ray.intersectBox(box,new T.Vector3)
 if(!v)return
 let range=v.distanceTo(camera.position)
 if(range<depth){depth=range;candidate=fn}
 }
 check(liftX,liftZ,2.55,2.8,2.08,()=>menu('floors'))
 for(let w of crew)if(w.o.visible)check(w.o.position.x,w.o.position.z,.7,1.85,.62,()=>openCrew(w.i))
 for(let i=0;i<3;i++)if(open(i)){
 let x=spots[i][0]
 check(x,-5,2.85,1.35,1.55,()=>go([x,-3.75]))
 check(x-.28,-5.97,.92,2.28,.66,()=>viewKitchen(i))
 }
 for(let j of [3,4,5])if(j!==4||L.k>=12)check(4,spots[j][1],1.42,1.72,2.21,()=>go([2.75,spots[j][1]]))
 for(let j=0;j<seats;j++)check(tables[j][0],tables[j][1],1.27,1.22,1.26,()=>go(tables[j]))
 for(let j of [6,7])if(j===6?seats<=6:L.k>=13)check(...spots[j],.9,1,.9,()=>go(spots[j]))
 if(L.k>=17)check(-.96,7.25,2.2,1.36,.77,()=>go(spots[9]))
 if(candidate){candidate();return}
 if(watch>=0){closeCrew();return}
 go(sq([hit.x,hit.z],spots[8])<.96?spots[8]:[hit.x,hit.z])
}

let lastPose=0
function draw(){
 let elapsed=Math.min(.1,Math.max(.001,t-lastPose));lastPose=t;chef.pose(elapsed,L.hand.length);for(let w of crew)if(w.o.visible)w.o.pose(elapsed,w.load.length)
 if(inLift){
 inLift.o.pose(elapsed,false)
 mark.visible=false;trail.forEach(o=>o.visible=false)
 if(inLift.stage==='ride'){renderer.render(scene,camera);return}
 }else{showGuide();showLift()}
 animateFX();riderMotion();traffic();cookMotion(elapsed)
 let p=chef.position,target=guide.id,counts=[0,0,0,0],plates=0
 function dish(id,x,y,z){
 let o=id<0?plateMeshes[plates++]:meals[id][counts[id]++]
 if(o){o.visible=true;o.position.set(x,y,z)}
 }
 function carry(o,load){
 let a=o.rotation.y
 load.forEach((id,i)=>dish(id,o.position.x+Math.sin(a)*.48+.046*Math.sin(t*6+i*.32),o.trayY+i*(id<0?.075:.29),o.position.z+Math.cos(a)*.48))
 }
 for(let j=0;j<3;j++){
 if(!open(j))continue
 let [x,z]=spots[j],extra=j===1&&open(3)
 for(let i=0;i<L.tray[j];i++)dish(j,x+.35+i%2*.49,1.15+Math.floor(i/4)*.35,z-.25+Math.floor(i%4/2)*.54)
 }
 for(let j=0;j<(L.k>=12?2:1);j++){
 let [x,z]=spots[j+3],id=j*2,q=queues[j],front=q[0]
 for(let i=0;i<Math.min(6,L.stock[id]);i++)dish(id,x,1.15+.34*Math.floor(i/3),z-.53+i%3*.53)
 }
 for(let i=0;i<seats;i++)if(L.dirty[i]){
 let [x,z]=tables[i];dish(-1,x,1,z)
 }
 for(let g of guests){
 let holding=g.stage==='dine'||g.stage==='seat'||(g.stage==='exit'||g.stage==='depart')&&g.paid&&g.tip===undefined;g.o.pose(elapsed,holding);if(holding)carry(g.o,[2*g.j])
 if(g.stage==='eat'&&L.dirty[g.seat]?.left>.65) dish(2*g.j,tables[g.seat][0],1.025,tables[g.seat][1]-.16)
 }
 for(let [i,w] of crew.entries())if(w.o.visible){
 if(w.job!==3)carry(w.o,w.load)
 }
 piles.forEach((o,i)=>{o.visible=L.bank>i*5*mult;o.position.set(3.55,1.21+i*.094,4.55)})
 carry(chef,L.hand);if(!inLift)tags()
 meals.forEach((arr,j)=>arr.forEach((o,i)=>o.visible=i<counts[j]))
 plateMeshes.forEach((o,i)=>o.visible=i<plates)
 renderer.render(scene,camera)
}

let keys={},joyX=0,joyZ=0,origin=null
function key(a,b){return +(!!keys[a]||!!keys[b])}
function stop(){keys={};joyX=joyZ=0;origin=null;$('#joy').style.display='none'}
function audioOn(){if(state.sound){try{ac??=new AudioContext();if(ac.state==='suspended')ac.resume()}catch{}}}
onkeydown=e=>{if(inLift)return;if(e.key==='Escape'){if(kitchenView>=0){kitchenView=-1;return}if(watch>=0)closeCrew();else paused?resume():menu();return}audioOn();keys[e.key.toLowerCase()]=true}
onkeyup=e=>keys[e.key.toLowerCase()]=false
$('canvas').onpointerdown=e=>{
 audioOn();if(paused||inLift)return
 origin=[e.clientX,e.clientY];$('#joy').style.cssText='display:block;left:'+origin[0]+'px;top:'+origin[1]+'px';$('#joy div').style.transform='none'
}
onpointermove=e=>{if(!origin)return
 let x=e.clientX-origin[0],z=e.clientY-origin[1],d=Math.max(35,Math.hypot(x,z));if(watch>=0&&Math.hypot(x,z)>10)closeCrew()
 joyX=x/d;joyZ=z/d;$('#joy div').style.transform='translate('+joyX*30+'px,'+joyZ*30+'px)'
}
onpointerup=e=>{
 if(origin&&Math.hypot(e.clientX-origin[0],e.clientY-origin[1])<9){
 tapScene(e.clientX,e.clientY)

 }
 stop()
}
onpointercancel=stop
$('#floors').onclick=()=>menu('floors')
$('#zoom').onclick=()=>{if(kitchenView>=0){kitchenView=-1;return}closeCrew();state.wide=!state.wide;save()}
$('#guide').onclick=()=>{audioOn();go(kitchenView>=0?spots[kitchenView]:guide.at)}
$('#coming').onclick=()=>menu(plan[L.k-2]?'road':'map');$('#phase').onclick=()=>menu('road')
function resume(){paused=false;$('#modal').style.display='none';stop();save()}
// Fictional district illustrations, drawn entirely in local SVG coordinates.
function drawMap(host,atlas){
 const ns='http://www.w3.org/2000/svg'
 let list=atlas?cities.map(c=>[c[0],0]):[['First stove',0],['Cash desk',0],...plan]
 let total=list.length,active=atlas?n:Math.min(L.k,total-1)
 let rows=Math.ceil(total/4),h=atlas?368:rows*100+90,w=360
 host.className='mapWindow'
 let paper=document.createElement('div');paper.className='paper';paper.style.aspectRatio=w+'/'+h;host.append(paper)
 function svg(tag,obj,p=paper){
 let el=document.createElementNS(ns,tag)
 for(let k in obj)el.setAttribute(k,obj[k]);p.append(el);return el
 }
 let base=svg('svg',{viewBox:'0 0 '+w+' '+h,width:'100%',height:'100%'})
 function path(d,stroke,width,fill='none',extra={}){return svg('path',{d,stroke,'stroke-width':width,fill,'stroke-linecap':'round','stroke-linejoin':'round',...extra},base)}
 function rect(x,y,a,b,c,r=0){return svg('rect',{x,y,width:a,height:b,rx:r,fill:c},base)}
 function text(s,x,y,size=9,c='#456250'){
 let el=svg('text',{x,y,fill:c,'font-size':size,'font-weight':800,'text-anchor':'middle','letter-spacing':1.4},base);el.textContent=s
 }
 let seed=97+(atlas?8:n*719),rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 let grass=atlas?'#bcd6a0':['#b8d599','#ddc493','#bdd59d'][n]
 rect(0,0,w,h,grass)
 function river(d,width){
 path(d,'#e4d4a7',width+10);path(d,'#fff1ce',width+5);path(d,'#63acb4',width);path(d,'#89cbd0',width-7)
 path(d,'#c6efea',1.8,'none',{'stroke-dasharray':'8 14 2 7'})
 }
 if(atlas)river('M-24 84 Q130 64 140 145 T320 274 L390 241',47)
 else if(n===0)river('M-12 -15 Q42 95 12 189 T18 382 T-4 580 L0 800',56)
 else if(n===1)river('M15 -10 L15 116 Q15 150 84 150 L290 150 Q335 150 335 187 L335 870',36)
 else river('M354 -20 C285 196 412 270 331 410 S367 660 298 910',48)
 function tree(x,y){
 let c=['#48865f','#639952','#397657'][Math.floor(rnd()*3)]
 svg('ellipse',{cx:x+3,cy:y+4,rx:7,ry:5,fill:'#294e4138'},base)
 rect(x-1,y,2,7,'#734d31')
 svg('circle',{cx:x,cy:y,r:6.3,fill:c},base)
 svg('circle',{cx:x-1.6,cy:y-2,r:4.1,fill:'#91b865'},base)
 }
 function house(x,y,r){
 let c=['#b85b3e','#bf8149','#56807c','#a05a4b','#466967'][Math.floor(rnd()*5)]
 rect(x+3,y+4,r,14,'#284c442c',2);rect(x,y+2,r,12,'#ffe1a7',1)
 rect(x+3,y+8,3,6,'#734937');rect(x+r-6,y+8,4,3,'#53757a')
 rect(x-1,y-3,r+2,10,c,1.6);rect(x-1,y-3,r+2,4,'#ffffff39',1)
 }
 for(let y=33;y<h;y+=100){
 let d='M-8 '+y+' Q170 '+(y+18)+' 370 '+(y-7)
 path(d,'#baab87',13);path(d,'#f5e6c5',10)
 for(let j=0;j<14;j++){
 let x=42+j*20+rnd()*8
 if(!atlas&&n>0&&x>310)continue
 let yy=y+12+rnd()*19
 if(rnd()<.43)tree(x,yy);else house(x,yy,13+rnd()*7)
 }
 }
 for(let x=95;x<355;x+=85){
 let d='M'+x+' -4 l-6 '+(h+10);path(d,'#f0e4c1',6)
 }
 if(atlas){
 rect(0,0,w,h,'#78bbc3')
 for(let i=0;i<94;i++){
 let x=rnd()*w,y=rnd()*h
 path('M'+x+' '+y+'q3 2 6 0t6 0','#a0d5d4',1.3)
 }
 for(let [x,y,color] of [[78,78,'#abc978'],[266,173,'#deb577'],[100,288,'#99c280']]){
 let coast='M'+(x-79)+' '+(y+14)+'q-4 -38 28 -49t44 -31q30 -12 56 23t18 61q-16 39 -55 43t-70 -8q-19 -5 -21 -39Z'
 path(coast,'#9ed9d8',18);path(coast,'#f6e3b2',8,color)
 for(let a of [-1,1]){
 for(let i=0;i<4;i++)tree(x+a*(42+13*rnd()),y+19-i*12)
 house(x+a*36-8,y-20,16);house(x+a*55-8,y+7,14)
 }
 }
 }
 let pts=list.map((_,i)=>{
 if(atlas)return [[78,78],[266,173],[100,288]][i]
 let row=Math.floor(i/4),col=row%2?3-i%4:i%4
 return [[60,141,218,299][col]+Math.sin(row*3.7+n)*13,83+100*row+Math.sin(i*1.74+n)*12]
 })
 function lineTo(i){
 let [x,y]=pts[i-1],[a,b]=pts[i]
 return 'M'+x+' '+y+' C'+(x+(a-x)*.55)+' '+y+' '+(a-(a-x)*.55)+' '+b+' '+a+' '+b
 }
 for(let i=1;i<pts.length;i++){
 let d=lineTo(i)
 if(atlas){path(d,'#fff6d7',5,'none',{'stroke-dasharray':'3 9'});continue}
 path(d,'#998c71',18);path(d,'#fff1cd',15)
 if(i<=(atlas?state.places.length-1:L.k-1))path(d,'#1c735f',5)
 else path(d,'#967851',3,'none',{'stroke-dasharray':'4 6'})
 }
 if(atlas){
 for(let i=0;i<3;i++){
 let [x,y]=pts[i]
 rect(x-60,y+24,120,25,'#173d36',7);text(cities[i][0].toUpperCase(),x,y+40,10,'#fff3d2')
 }
 }else{
 for(let j=0;j<rows;j+=2){
 let y=(j?31:18)+100*j
 rect(99,y-12,162,20,'#fff5d9',9)
 text([['ORCHARD GATE','SPICE LANE','LANTERN GREEN'],['FIRELIGHT','CINNAMON ROW','KETTLE PARK','SILK STEPS'],['PALM GATE','LIME WALK','REED MARKET','CORAL END']][n][j/2],180,y+2)
 }
 }
 let info=document.createElement('div');info.className='mapInfo';host.after(info)
 let pins=[]
 function select(i){
 pins.forEach((p,k)=>p.classList.toggle('selected',k===i))
 let [name,cost]=list[i],can=atlas?!!state.places[i]:i===L.k
 let detail=document.createElement('div'),heading=document.createElement('strong'),sub=document.createElement('small')
 heading.textContent=name
 sub.textContent=atlas?(can?cities[i][1]+' · '+state.places[i].stars+' stars':'Finish '+cities[i-1][0]):'Lv '+(i+1)+' · '+(i<L.k?'Built':fmt(cost*mult-(can?L.paid:0))+(can?' remaining':' · Locked'))
 detail.append(heading,sub)
 let b=document.createElement('button');b.className='hot'
 b.textContent=atlas?(can?i===n?'Here':'Travel':'Locked'):can?'Go build':i<L.k?'Built':'Locked'
 b.disabled=!can;b.onclick=()=>{if(atlas){if(i!==n)loadCity(i);resume()}else{resume();go(spots[8])}}
 info.replaceChildren(detail,b)
 }
 pts.forEach(([x,y],i)=>{
 let b=document.createElement('button')
 b.className='pin '+(atlas?'district ':'')+((atlas?state.places[i]:i<L.k)?'done':i===active?'now':'locked')
 b.setAttribute('aria-label',list[i][0]);b.style.left=x/w*100+'%';b.style.top=y/h*100+'%'
 b.textContent=atlas?['I','II','III'][i]:i+1
 if(i===active&&(!atlas&&L.k<total||atlas))b.classList.add('now')
 b.onclick=()=>select(i);pins.push(b);paper.append(b)
 })
 select(active)
 requestAnimationFrame(()=>{host.scrollTop=pins[active].offsetTop-host.clientHeight*.44})
}

function management(tab,a,line,btn){
 function redraw(){
 let y=grid.scrollTop
 menu(tab);let restored=$('.shopList');if(restored)restored.scrollTop=y
 }
 let header=line('','div');header.className='shopHeading'
 header.append(line(['Chef skills','Kitchen equipment','Crew & training','Your building'][['court','kitchen','training','floors'].indexOf(tab)],'h2'))
 header.append(btn('×',resume));header.lastChild.setAttribute('aria-label','Close upgrades')
 let tabs=line('','div');tabs.className='shopTabs'
 for(let [id,text] of [['court','Chef'],['kitchen','Kitchen'],['training','Crew'],['floors','Floors']]){
 let b=btn(text,()=>menu(id));b.className=id===tab?'current':'';tabs.append(b)
 }
 let grid=line('','div');grid.className='shopList'
 function heading(s){grid.append(line(s,'small'))}
 function item(title,detail,action,fn,rank=-1,max=3,color,icon=title){
 let row=btn('',fn);row.disabled=!fn;row.className='card itemRow'
 let stamp=line('','span');stamp.className='symbol'
 if(color){stamp.style.background=color;stamp.textContent=title[0]}else stamp.append(iconFor(icon))
 let info=line('','div');info.append(line(title,'strong'),line(detail,'span'))
 if(rank>=0){
 let track=line('','div');track.className='rank'
 for(let j=0;j<max;j++){let dot=line('','div');if(j<rank)dot.className='lit';track.append(dot)}
 info.append(track)
 }
 row.append(stamp,info,line(action,'em'));grid.append(row)
 return row
 }
 function offer(title,detail,prices,rank,min,fn,color,icon){
 let price=prices[rank]*mult,locked=L.k<min,max=rank>=prices.length,can=!locked&&!max&&L.cash>=price
 let row=item(title,detail,locked?'Lv '+min:max?'Max':fmt(price),can?()=>{
 if(L.cash<price)return
 L.cash-=price;fn();sound(940);save();redraw()
 }:null,rank,prices.length,color,icon)
 if(!can&&!locked&&!max)row.classList.add('costly')
 }
 if(tab==='court'){
 heading('Your chef  /  Floor '+(floor+1))
 upgrades.forEach(([name,...cost],i)=>{
 let r=L.levels[i]
 offer(name,[((4.45+r*.48).toFixed(2))+' m/s  ·  +0.48 per rank',cap()+' items  ·  +2 per rank','+'+20*r+'% sales  ·  +20% per rank'][i],cost,r,7,()=>L.levels[i]++)
 })
 let next=plan[L.k-2]
 if(next){heading('Next construction');item(next[0],fmt(next[1]*mult-L.paid)+' remaining','Go build',()=>{resume();go(spots[8])})}
 item('Expansion map',cities[n][0]+' · '+L.k+' of '+(plan.length+2),'Open',()=>menu('road'),-1,0,null,'Travel')
 }else if(tab==='kitchen'){
 heading('Equipment  /  All stations on this floor')
 let r=L.equipment
 offer('Rapid burners','+'+20*r[0]+'% cooking speed',[65,190,470],r[0],3,()=>r[0]++,null,'speed')
 offer('Holding trays',(6+2*r[1])+' portions  ·  +2 per rank',[85,240,550],r[1],4,()=>r[1]++,null,'stack')
 offer('Table service','+'+5*r[2]+'% extra dining tips',[100,250,630],r[2],5,()=>r[2]++,null,'profit')
 heading('Station cooks  /  Cooking only')
 for(let j=0;j<3;j++)if(open(j))item(kitchenNames[j],food[j][0],kitchenActive(j)?'Watch':'Tray full · View',()=>viewKitchen(j),-1,0,['#ffe4b2','#a6e6ce','#ffc7ae'][j])
 heading('Food servers  /  On duty')
 for(let w of crew.filter(w=>hired(L,w.i)&&L.roles[w.i]===0))item(names[w.i],w.task,'Assign',()=>{resume();openCrew(w.i)},-1,0,colors[w.i])
 item('Staffing',assigned(L,0)+' stocking · '+assigned(L,1)+' at till','Manage',()=>menu('training'),-1,0,null,'staff')
 }else if(tab==='training'){
 heading('On shift  /  '+crew.filter(w=>hired(L,w.i)).length+' of 6')
 for(let i of [5,0,1,2,3,4])if(hired(L,i)){
 let c=hires[i]?.[1]||180,r=L.training[i]
 offer(names[i],jobs[L.roles[i]]+' · Rank '+(r+1),[c,c*2,c*3],r,i===5?3:10,()=>L.training[i]++,colors[i])
 }
 grid.append(line('Each rank increases walking speed by 0.4 m/s, adds one carrying slot for food and speeds up payments at the till.','p'))
 if(L.staff.some(s=>!s))heading('Recruit  /  Opens at level 10')
 hires.forEach(([role,c],i)=>{
 if(hired(L,i))return
 let can=L.k>=10&&L.cash>=c*mult
 item(names[i]+' · '+role,['Stock counters','Take payments','Clear tables','Collect cash','Stock counters'][i],L.k<10?'Lv 10':fmt(c*mult),can?()=>{
 L.cash-=c*mult;L.staff[i]=true;settle();save();sound(975);redraw()
 }:null,-1,0,colors[i])
 })
 }else{
 heading(cities[n][0]+'  /  '+seats+' of 10 tables here')
 for(let j=0;j<3;j++){
 let store=floorStore(n,j),base=floorStore(n,j-1),can=j===0||base?.k>=20
 let row=item((j+1)+'  '+floorNames[j],store?reportRoom(j):can?'Ready for your first shift':'Fill all 10 tables on floor '+j,j===floor?'Here':store?'Ride':can?'Open':'Locked',can&&j!==floor?()=>ride(j):null,-1,0,null,'stack')
 if(floor===j)row.classList.add('here')
 }
 grid.append(line('Open the next floor at 10 tables. Ride the lift with a guest or bring a hired worker via Team. Other floors keep serving during play. Totals include money waiting at the till.','p'))
 }
 let action=btn(tab==='training'?'Assign jobs':'Resume',()=>{resume();if(tab==='training')openCrew()});action.className='hot'
}

function menu(tab='court'){
 kitchenView=-1
 if(inLift)return
 closeCrew();goal=null;paused=true;stop();save();$('#modal').style.display='grid'
 let a=$('article');a.replaceChildren();a.scrollTop=0
 function line(s,tag='p',fn){let e=document.createElement(tag);e.textContent=s;a.append(e);if(fn)e.onclick=fn;return e}
 function btn(s,f){return line(s,'button',f)}
 line('TAWA COURTYARD   /   '+fmt(L.cash),'small')
 if(['court','kitchen','training','floors'].includes(tab)){
 management(tab,a,line,btn);return
 }else if(tab==='road'||tab==='map'){
 line(tab==='road'?cities[n][0]+' map':'The Spice Isles','h2')
 let tabs=line('','div');tabs.className='tabs'
 for(let [id,text] of [['court','Upgrades'],['road','Local map'],['map','Islands']]){let b=btn(text,()=>menu(id));if(id===tab)b.className='hot';tabs.append(b)}
 drawMap(line('','div'),tab==='map')
 }else if(tab==='settings'){
 line('Food court guide','h2')
 line('Mina helps at the till from your first shift. Tap the floor number or the lift to travel. Your current stack stays at its original workstation. Select a hired worker in Team to bring them along. Ten tables open the next floor. Use Upgrades to improve equipment, player skills or staff. Tap Team or a worker to see live tasks, assign jobs or give breaks. Tap the bottom hint to walk to your next task. Tap a cook for a close-up. Station cooks prepare food and wait when their tray is full. Assign servers to stock the counters. Tap Next to see the upgrade route. Choose the gold stop to build, or Islands to travel. Tap a destination, drag anywhere or use WASD or arrows. Take food from a stove to the counter, then collect cash at the till. The first guest wants one portion. Stand on the gold pad to spend cash. Carry dirty plates to a bin. A worker stocking food and a cashier together earn while away for up to two hours.')
 btn('Sound · '+(state.sound?'on':'off'),()=>{state.sound=!state.sound;menu(tab)})
 line(persistent?'Progress and sound settings stay in this browser or app. No accounts, ads, tracking or network requests.':'Storage unavailable. Progress will be lost on exit.')
 btn('Erase local progress',()=>menu('erase'))
 btn('Credits',()=>menu('credits'))
 }else if(tab==='credits'){
 line('Tawa Courtyard','h2');line('Procedural artwork and synthesized audio. Three.js r160 · MIT license · © 2010–2023 three.js authors. The complete notice is included in THREE-LICENSE.txt.')
 }else{
 line('Delete all saved courts?','h2')
 btn('Delete permanently',()=>{state={n:0,places:[fresh()],sound:true};L=state.places[0];loadCity(0);resume()})
 }
 btn('Resume',resume).className='hot'
}
$('#pause').onclick=()=>menu('settings');$('#manage').onclick=()=>menu()
onpagehide=save;onblur=()=>{stop();save()}
document.onvisibilitychange=()=>{if(document.hidden){stop();save()}else{let v=0;for(let room of rooms)if(room)v+=earned(room.L,n);if(v)notify('Staff earned '+fmt(v)+' across floors')}}
// The glazed car is on the south promenade, facing the dining room.
const liftX=4,liftZ=7.48,deckHeight=6.6
let gates=[],shaft,displayPanel,deckLabel,liftGlow,eyeY=1
const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)}
function makeLift(){
 car=group(scene,liftX,0,liftZ)
 const trim=0xf0bb60,navy=0x123243,sea=0x1d716e
 let fixed=group(car)
 box(fixed,navy,0,.023,0,2.55,.066,2.03)
 box(fixed,sea,0,.06,0,2.36,.02,1.86)
 for(let k=-5;k<=5;k++)box(fixed,0x15545b,k*.204,.073,0,.017,.008,1.78)
 for(let side of [-1,1]){
 for(let z of [-.94,.94]){
 box(fixed,navy,1.19*side,1.36,z,.105,2.7,.112)
 box(fixed,trim,1.19*side,1.36,z+.065,.044,2.72,.022)
 }
 box(fixed,navy,1.19*side,.19,0,.09,.32,1.9)
 box(fixed,trim,1.19*side,.94,0,.066,.06,1.94)
 box(fixed,trim,1.19*side,2.68,0,.095,.085,1.96)
 box(fixed,trim,0,.09,side*.96,2.48,.08,.075)
 }
 box(fixed,navy,0,2.57,-.95,2.54,.37,.18)
 box(fixed,trim,0,2.76,-.94,2.6,.06,.19)
 box(fixed,navy,0,2.6,.95,2.52,.33,.085);box(fixed,trim,0,2.79,.95,2.57,.065,.09)
 box(fixed,navy,0,.19,.96,2.47,.23,.066)
 bake(fixed)
 const glass=new T.MeshBasicMaterial({color:0x8ee9ed,opacity:.13,transparent:true,depthWrite:false})
 box(car,glass,0,1.41,.955,2.33,2.38,.016)
 for(let side of [-1,1]){
 box(car,glass,side*1.18,1.41,0,.025,2.36,1.85)
 let gate=group(car,0,0,-.89);gates.push(gate)
 box(gate,0x164952,0,1.24,0,1.155,2.32,.065)
 for(let x of [-.54,.54])box(gate,trim,x,1.24,.04,.041,2.32,.038)
 for(let j=0;j<3;j++)box(gate,sea,0,.48+j*.54,.046,.94,.46,.016)
 }
 liftGlow=new T.MeshBasicMaterial({color:0x6fffe0})
 for(let side of [-1,1])box(car,liftGlow,side*1.08,2.57,-.837,.115,.12,.026)
 deckLabel=group(car)
 shaft=group(car)
 let rail=group(shaft)
 box(rail,0x13273c,0,0,-1.45,30,55,.2)
 for(let side of [-1,1]){
 for(let j=0;j<4;j++)box(rail,j===0?trim:0x1b4654,side*(1.53+j*.56),0,-1.2,.115,54,.1)
 }
 for(let f=-3;f<=3;f++){
 let y=deckHeight*f
 box(rail,0x275261,0,y,-1.23,22,.19,.15)
 for(let side of [-1,1]){
 box(rail,trim,side*2.54,y+.21,-1.09,1.87,.053,.04)
 for(let k=0;k<4;k++)box(rail,0x478387,side*1.76,y+1.18+k*1.28,-1.18,.092,.56,.05)
 }
 }
 bake(rail)
}
function setDeck(v){
 if(displayPanel===v)return
 displayPanel=v;deckLabel.clear()
 let s=signLift('L I F T     /     0'+(v+1))
 shape(deckLabel,geo.p,s,0,2.6,1.004,1.72,.278,1)
}
function signLift(str){
 return surface(str,512,80,(c,w,h)=>{
 c.fillStyle='#0c2639';c.fillRect(0,0,w,h);c.fillStyle='#ffdc82';c.textAlign='center';c.font='bold 49px Arial';c.fillText(str,w/2,58)
 })
}
function doors(closed){
 gates.forEach((g,i)=>{
 let fraction=.08+.92*closed
 g.scale.x=fraction;g.position.x=(i?1:-1)*(1.153-.577*fraction)
 })
}
function resetCar(){
 $('#travelFill').style.transform='scaleX(0)'
 if(!car)makeLift()
 car.position.y=0;shaft.visible=false;shaft.position.y=0
 doors(0)
 document.body.classList.remove('riding')
 $('#transit').hidden=true
}
function showLift(){
 setDeck(floor)
 let locked=!floor&&L.k<20
 car.visible=true;doors(locked?1:0);liftGlow.color.setHex(locked?0xffb24d:0x6fffe0)
}
function ride(to,partner=-1){
 if(inLift||to===floor||to<0||to>2||!floorStore(n,to-1)&&to>0||to>0&&floorStore(n,to-1).k<20)return
 if(partner>=0&&(!hired(L,partner)||partner===5||floorStore(n,to)?.staff[partner]))return
 resume();closeCrew();stop()
 createOther(to);car.visible=true;setDeck(floor);doors(0)
 if(partner<0&&rooms[to].guests.length>=rooms[to].people.length){notify('Destination busy. Try again shortly.');return}
 let o=partner<0?people.find(o=>!guests.some(g=>g.o===o)):workers[partner]
 if(!o){notify('The next lift is full.');return}
 if(partner<0){
 let point=[[4.69,6.18],[4.95,6],[4.12,6.15],[4.5,7.47],[3.98,7.36],[5.42,6],[5.9,6.7],[5.88,7.84],[3.32,6.25],[4.5,6.91],[3.5,7.5],[2.42,6.1]].find(p=>free(...p)&&clearOf(null,...p))
 if(!point){notify('Lift lobby busy. Try again shortly.');return}
 o.street=false;o.visible=true;o.position.set(point[0],0,point[1]);o.sit(false);o.seat=undefined;o.lower=0;o.hold=0;o.via=null
 }
 o.boarding=false;chef.boarding=false;inLift={from:floor,to,partner,o,stage:'walk',age:0,dir:Math.sign(to-floor),distance:Math.abs(to-floor),height:0}
 goal=null;invest=false;arrival=0;velocity.set(0,0);focus=0;watch=-1
 document.body.classList.add('riding');$('#transit').hidden=false
 $('#transit small').textContent='F'+(floor+1)+'   →   F'+(to+1)+'   /   '+floorNames[to]
 $('#transit strong').textContent=partner<0?'Boarding with a guest':'Boarding with '+names[partner]
 clearTimeout(notice);$('#toast').textContent=''
 save()
}
function phaseLift(name,text){
 inLift.stage=name;inLift.age=0
 $('#transit strong').textContent=text
}
function handOver(){
 let r=inLift,old=remember(),target=rooms[r.to],npc=r.o,part=r.partner
 let oldChef=chef
 if(part<0){
 let spare=target.people.find(o=>!target.guests.some(g=>g.o===o))
 if(!spare)throw Error('No guest slot in destination')
 people[people.indexOf(npc)]=spare;target.people[target.people.indexOf(spare)]=npc
 world.add(spare);spare.visible=false
 }else{
 let spare=target.workers[part],w=crew[part],spareCrew=target.crew[part]
 workers[part]=spare;crew[part]=spareCrew;world.add(spare);spare.visible=false
 target.workers[part]=npc;target.crew[part]=w
 target.L.staff[part]=true;L.staff[part]=false
 for(let key of ['training','roles','loads','cargo']){
 let val=L[key][part];L[key][part]=target.L[key][part];target.L[key][part]=val
 }
 w.load=target.L.loads[part];w.ready=false;w.want=undefined
 }
 let spareChef=target.chef;target.chef=oldChef;old.chef=spareChef
 old.world.add(spareChef);spareChef.visible=false
 old.world.visible=false;bindFloor(target);state.floor=floor;world.visible=true
 world.add(chef);world.add(npc);chef.visible=npc.visible=true;currentLight()
 chef.position.set(liftX-.49,0,liftZ);npc.position.set(liftX+.49,0,liftZ)
 velocity.set(0,0);goal=null;focus=0;invest=false;lastBuild=-1;arrival=0
 r.height=0;car.position.y=0;shaft.position.y=0;shaft.visible=true;shaft.scale.x=1;setDeck(floor)
 if(part<0){
 let guest={o:npc,j:0,stage:'liftExit',age:0,count:1,extra:-1}
 guests.push(guest);r.guest=guest
 }
 selected=part<0?5:part;watch=-1;lesson='';until=0
 settle();remember();save()
}
function boardCar(o,x,dt,speed){
 let p=o.position
 if(!o.boarding){
 // Approach from the dining aisle instead of squeezing between the cashier and counter.
 if(p.x<3&&p.z<4.88){walk(o,[1.38,5.22],dt,speed,0,.14);return false}

 if(p.z>6.45&&p.x>3.1&&p.x<4.9)o.boarding=true
 else if(walk(o,[x,6],dt,speed,0,.26))o.boarding=true
 else return false
 }
 return walk(o,[x,7.5],dt,speed,0,.152)
}
function advanceLift(dt){
 let r=inLift
 r.age+=dt
 let o=r.o
 if(r.stage==='walk'){
 let a=boardCar(chef,3.5,dt,4.35)
 let b=boardCar(o,4.5,dt,3.65)
 if(a&&b){phaseLift('close','Doors closing');sound(690)}
 else if(r.age>16){
 if(r.partner<0)o.visible=false
 inLift=null;resetCar();notify('The lift entrance is crowded. Please try again.')
 }
 return
 }
 if(r.stage==='leave'){
 let a=walk(chef,[3.13,6.03],dt,2.6,Math.PI,.24)
 let b=walk(o,[4.87,6.04],dt,2.55,Math.PI,.26)
 if(a&&b||r.age>2.2){
 if(r.guest){r.guest.stage='queue';queues[0].push(r.guest)}
 inLift=null;resetCar();notify(floorNames[floor]);save()
 }
 return
 }
 face(chef,0,dt);face(o,0,dt);stride(chef,0,dt);stride(o,0,dt)
 if(r.stage==='close'){
 let f=smooth(r.age/.85)
 doors(f);shaft.visible=r.age>.7;shaft.scale.x=.0001+smooth((r.age-.7)/.42)
 if(r.age>=1.12){
 shaft.visible=true;world.visible=false
 car.attach(chef);car.attach(o)
 chef.position.set(-.48,.08,0);o.position.set(.48,.08,0)
 phaseLift('ride',r.dir>0?'Going up':'Going down')
 }
 }else if(r.stage==='ride'){
 let k=Math.min(1,r.age/(1.85+.56*r.distance)),v=smooth(k)
 r.height=r.dir*r.distance*deckHeight*v
 car.position.y=r.height;shaft.position.y=-r.height
 setDeck(Math.round(r.from+(r.to-r.from)*v))
 $('#travelFill').style.transform='scaleX('+v+')'
 if(k>=1){
 handOver();sound(965);phaseLift('open','Arriving at '+floorNames[floor])
 }
 }else if(r.stage==='open'){
 let f=smooth(r.age/.78)
 doors(1-f);shaft.visible=r.age<.36;shaft.scale.x=1.0001-smooth(r.age/.36)
 if(f>=1)phaseLift('leave','Leaving the lift')
 }
}
function liftFollow(dt){
 let r=inLift,approach=r.stage==='walk',depart=r.stage==='leave',k=1-Math.exp(-dt*5.7)
 let factor=approach?1-smooth((Math.hypot(chef.position.x-liftX,chef.position.z-liftZ)-.2)/3.4):depart?1-smooth(r.age/.94):1
 let px=r.stage==='ride'?liftX:chef.position.x,pz=r.stage==='ride'?liftZ:chef.position.z
 let normal=Math.max(floor?12.45:15.6,11.72/camera.aspect),close=Math.max(4.65,3.98/camera.aspect)
 let target=((1-factor)*normal+factor*close)/(2*Math.tan(camera.fov*Math.PI/360))
 radius+=(target-radius)*k;yaw+=(.36-.25*factor-yaw)*k;pitch+=(.615-.405*factor-pitch)*k
 cam.x+=((px*.67+.66)*(1-factor)+liftX*factor-cam.x)*k
 cam.y+=(pz*.78*(1-factor)+liftZ*factor-cam.y)*k
 eyeY+=(1.02+.3*factor-eyeY)*k;let y=eyeY+r.height,flat=Math.cos(pitch)*radius
 camera.position.set(cam.x+flat*Math.sin(yaw),y+Math.sin(pitch)*radius,cam.y+flat*Math.cos(yaw))
 camera.lookAt(cam.x,y,cam.y);camera.updateProjectionMatrix();camera.updateMatrixWorld()
}

function frame(now){let dt=Math.min(.1,(now-last)/1000);last=now
 if(!paused&&!document.hidden){while(dt>0){let d=Math.min(.025,dt);tick(d);dt-=d}draw()}
 requestAnimationFrame(frame)
}
loadCity(state.n,state.floor||0);requestAnimationFrame(frame)
