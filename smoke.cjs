const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch({headless:true})
try{
const p=await b.newPage({viewport:{width:420,height:840}})
p.on('pageerror',e=>console.log(e.stack));p.on('console',e=>console.log(e.text().slice(0,180)));p.on('request',r=>console.log(r.url()))
await p.goto(require('url').pathToFileURL(__dirname+'/web/index.html').href)
await p.waitForFunction(()=>!!document.querySelector('#hint').textContent)
const check=(b,m)=>{if(!b)throw Error(m)}
for(let i=0;i<3;i++){
 await p.locator('#guide').click()
 console.log(await p.evaluate(()=>{for(let i=0;i<125;i++)tick(.025);draw();return [L.cash,L.hand,L.stock,L.served,guide.msg]}))
}
check(await p.evaluate(()=>L.served>0&&L.cash>0),'no service')
await p.locator('#zoom').click()
await p.evaluate(()=>{for(let i=0;i<100;i++)tick(.025);draw();save()})
await p.reload()
await p.waitForFunction(()=>document.querySelector('#zoom').textContent==='Follow')
check(await p.evaluate(()=>L.served>0),'save lost')
await p.evaluate(()=>{L.k=10;L.cash=1000;build();draw()})
await p.locator('#manage').click()
await p.locator('button.card').filter({hasText:'Move speed'}).click()
await p.getByRole('button',{name:'Crew',exact:true}).click()
await p.locator('button.card').filter({hasText:'Stock counters'}).first().click()
check(await p.evaluate(()=>L.staff[0]&&L.levels[0]===1&&L.cash===480),'purchase')

await p.locator('.shopHeading button').click()
await p.setViewportSize({width:1040,height:680})
await p.evaluate(()=>{for(let i=0;i<120;i++)tick(.025);draw()})

console.log('UI pass')
console.log(await p.evaluate(()=>{
 let logs=[]
 for(let i=0;i<3;i++){
 loadCity(i);L.k=21;build();L.staff.fill(true);L.cash=0
 let seen=new Set,counts={}
 for(let j=0;j<4000;j++){
 tick(.025)
 for(let g of guests)seen.add(g.stage)
 }
 for(let g of guests)counts[g.stage]=(counts[g.stage]||0)+1
 if(!L.served||!L.cash||seen.size<4)throw Error("Staff or customer check failed")
 logs.push({i,seen:[...seen],counts,served:L.served,cash:L.cash,stock:L.stock,crew:crew.map(w=>[pos(w.o),w.load]),dirty:L.dirty})
 draw()
 }
 return logs
}).then(JSON.stringify))

}finally{await b.close()}})()
