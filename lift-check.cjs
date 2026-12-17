const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({headless:true})
try{
const p=await b.newPage({viewport:{width:420,height:840}})
p.on('pageerror',e=>console.log(e.stack));p.on('console',e=>console.log(e.text().slice(0,180)));p.on('request',r=>console.log(r.url()))
await p.goto(require('url').pathToFileURL(__dirname+'/web/index.html').href)
await p.waitForFunction(()=>typeof guide==='object'&&!!guide)
const data=await p.evaluate(()=>{
 const advance=(secs,stop=false)=>{for(let i=0;i<secs*40;i++){tick(.025);if(stop&&!inLift)break}}
 const check=(b,message)=>{if(!b)throw Error(message)}
 function trip(to,who=-1){
 ride(to,who)
 check(inLift,'Did not start '+to)
 let passenger=inLift.o
 advance(21,true)
 check(!inLift&&floor===to,'Failed to reach '+to+' chef '+pos(chef)+' passenger '+pos(passenger))
 if(who<0)check(queues[0].some(g=>g.o===passenger),'Lost lift guest')
 else check(crew[who].o===passenger&&L.staff[who],'Lost transfer')
 }
 let log=[]
 L.k=20;L.staff.fill(true);L.training[4]=2;build();advance(14)
 let initial=crew[1],original=L
 trip(1);let before=original.served
 L.k=20;L.staff[0]=true;L.staff[3]=true;build();advance(40)
 check(original.served>before,'Inactive ground floor stopped')
 log.push(['ground floor while upstairs',before,original.served])
 trip(2);advance(32)
 log.push(['both floors working',rooms.slice(0,2).map(s=>s.L.served)])
 check(rooms[1].L.served>0,'Second floor stopped')
 trip(0);check(crew[1]===initial,'Original floor was reset')
 trip(2,4);check(L.training[4]===2&&!original.staff[4],'Training or staffing mismatch')
 for(let j of [1,0,2,0]){advance(4);trip(j);log.push(['visit',floor,rooms.map(s=>s.L.served)])}
 save();return log
})
console.log(JSON.stringify(data))
await p.reload()
await p.waitForFunction(()=>!!document.getElementById('hint').textContent)
console.log(await p.evaluate(()=>{if(rooms.length!==3||!rooms[2].L.staff[4]||L.staff[4])throw Error('Restore failed');return 'Lift, staff, background shifts and restore passed'}))
}finally{await b.close()}})()
