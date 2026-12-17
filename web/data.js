const cities=[
 ['Saffron Quay','Tidewalk','#136057',[['Vada pav',2.5,5],['Cutting chai',1.5,3],['Pav bhaji',4,12]]],
 ['Copperleaf','Ember Arcade','#873f2b',[['Chole bhature',3,15],['Lassi',1.5,8],['Aloo paratha',3.5,20],['Jalebi',2,10]]],
 ['Palmveil','Breeze Steps','#245777',[['Masala dosa',3,18],['Filter coffee',1.5,8],['Idli vada',2.5,14]]]
]
function plans(n){
 const dishes=cities[n][3],first=dishes[0][0],second=dishes[2][0]
 const rows=[['Table A',25], [first+' II',60],['Table B',90],[dishes[1][0],150],['Upgrade room',250],['Table C',300],['Table D',300],['Staff office',450],[second,700],['Second counter',500],['Second bin',200],['Table E',600],['Table F',600],[second+' II',1200],['Delivery window',1500],[first+' III',1800],['Marigold arch',2500],['Terrace seating',4000],['Light-up sign',6000]]
 for(let i=0;i<[0,6,10][n];i++)rows.push([n===1&&!i?'Jalebi':['Lantern kiosk','Fruit arcade','Spice pavilion','Sunset stalls','Citrus garden','Brass pavilion','Silk gallery','Tea veranda','Coral plaza','Festival court'][i]+' +10%',6500+500*i])
 return rows.concat([[n===2?'Finish tour':'Travel to '+cities[n+1][0],10000]])
}
const upgrades=[['Move speed',120,300,700,1500,3200],['Stack size',150,350,800,1700,3500,7000],['Profit',200,500,1200,3000,7000]]
const hires=[['Food server',400],['Cashier',600],['Cleaner',800],['Runner',1500],['Second server',1000]]
const tables=[[-3.8,-1.6],[-3.8,1],[-3.8,3.6],[-1.54,-1.6],[-1.54,1],[-1.54,3.6],[-4,6],[-2,6],[0,6],[2,6]]
const spots=[[-3,-5],[0,-5],[3,-5],[4,-1.7],[4,1.3],[4,4.2],[-4,5.8],[-4,-3.3],[.85,3.8],[.8,6]]
