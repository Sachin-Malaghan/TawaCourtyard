const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({headless:true})
try{
const p=await b.newPage({viewport:{width:420,height:840}})
p.on('pageerror',e=>console.log(e.stack));p.on('console',e=>console.log(e.text().slice(0,180)));p.on('request',r=>console.log(r.url()))
await p.goto(require('url').pathToFileURL(__dirname+'/web/index.html').href)
await p.waitForFunction(()=>typeof guide==='object'&&!!guide)
for(let i=0;i<3;i++){
console.log(await p.evaluate(i=>{
 loadCity(i);L.k=21;build();L.staff.fill(true);L.cash=0
 let worst=99,overlaps=0,clips=0,eaten=new Set,events={}
 for(let j=0;j<3600;j++){
 if(j%245===0)go(spots[(j/245)%6])
 tick(.025)
 for(let x=0;x<bodies.length;x++){
 let a=bodies[x]
 if(a.street){let [x,z]=pos(a);if(z< -9.6||z> -3.25||Math.abs(x)<4.65)clips++}else if(!free(...pos(a),a.seat))clips++
 for(let y=0;y<x;y++){
 let d=sq(pos(a),pos(bodies[y]));worst=Math.min(d,worst);if(d<gap-.001)overlaps++
 }
 }
 for(let g of guests){events[g.stage]=true;if(g.stage==='eat')eaten.add(g)}
 }
 draw()
 if(overlaps||clips||!L.served||!eaten.size||!events.approach||!events.depart)throw Error("Crowd simulation failed")
 return JSON.stringify({i,events,served:L.served,overlaps,clips,worst,eaten:eaten.size,cash:L.cash,crew:crew.map(w=>w.task),guests:guests.map(g=>[g.stage, ...pos(g.o).map(n=>+n.toFixed(1))])})
},i))

}
}finally{await b.close()}})()
