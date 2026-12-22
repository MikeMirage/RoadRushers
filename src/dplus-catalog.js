// D+ v0.1. Stable save keys, not display/model names. Price and performance class are independent.
import {rules} from './dplus-settings.js';
export const prices = [
{"id":"coda","c":2,"score":256,"cards":211,"cr":5275,"uc":264,"up":13188,"tyre":211,"factory":false},
{"id":"apex","c":1,"score":290,"cards":403,"cr":10075,"uc":504,"up":25188,"tyre":403,"factory":false},
{"id":"velo","c":1,"score":276,"cards":344,"cr":8600,"uc":430,"up":21500,"tyre":344,"factory":false},
{"id":"c7-sport","c":1,"score":361,"cards":2504,"cr":62600,"uc":3130,"up":156500,"tyre":2504,"factory":false},
{"id":"bambino","c":1,"score":306,"cards":511,"cr":12775,"uc":639,"up":31938,"tyre":511,"factory":false},
{"id":"borough","c":0,"score":248,"cards":240,"cr":6000,"uc":360,"up":18000,"tyre":240,"factory":false},
{"id":"kafer","c":0,"score":207,"cards":32,"cr":800,"uc":48,"up":2400,"tyre":32,"factory":false},
{"id":"sovereign","c":3,"score":371,"cards":3000,"cr":75000,"uc":2625,"up":131250,"tyre":3000,"factory":true},
{"id":"gullwing","c":1,"score":353,"cards":2313,"cr":57825,"uc":2891,"up":144563,"tyre":2313,"factory":false},
{"id":"deuce","c":0,"score":246,"cards":150,"cr":3750,"uc":225,"up":11250,"tyre":150,"factory":false},
{"id":"mustang","c":0,"score":308,"cards":1250,"cr":31250,"uc":1875,"up":93750,"tyre":1250,"factory":false},
{"id":"charger","c":0,"score":306,"cards":1000,"cr":25000,"uc":1500,"up":75000,"tyre":1000,"factory":false},
{"id":"viper","c":3,"score":398,"cards":3600,"cr":90000,"uc":3150,"up":157500,"tyre":3600,"factory":true},
{"id":"hakone","c":1,"score":345,"cards":1326,"cr":33150,"uc":1658,"up":82875,"tyre":1326,"factory":false},
{"id":"aichi","c":1,"score":331,"cards":823,"cr":20575,"uc":1029,"up":51438,"tyre":823,"factory":false},
{"id":"rotor","c":1,"score":340,"cards":1225,"cr":30625,"uc":1531,"up":76563,"tyre":1225,"factory":false},
{"id":"midori","c":1,"score":348,"cards":1683,"cr":42075,"uc":2104,"up":105188,"tyre":1683,"factory":true},
{"id":"hachiro","c":0,"score":264,"cards":560,"cr":14000,"uc":840,"up":42000,"tyre":560,"factory":false},
{"id":"fairwind","c":1,"score":286,"cards":372,"cr":9300,"uc":465,"up":23250,"tyre":372,"factory":false},
{"id":"boxer","c":3,"score":402,"cards":3800,"cr":95000,"uc":3325,"up":166250,"tyre":3800,"factory":true},
{"id":"delta","c":1,"score":332,"cards":965,"cr":24125,"uc":1206,"up":60313,"tyre":965,"factory":false},
{"id":"stratos","c":1,"score":336,"cards":1131,"cr":28275,"uc":1414,"up":70688,"tyre":1131,"factory":false},
{"id":"turbine","c":1,"score":365,"cards":2935,"cr":73375,"uc":3669,"up":183438,"tyre":2935,"factory":false},
{"id":"neun","c":1,"score":376,"cards":3725,"cr":93125,"uc":4656,"up":232813,"tyre":3725,"factory":false},
{"id":"rosso","c":3,"score":429,"cards":4600,"cr":115000,"uc":4025,"up":201250,"tyre":4600,"factory":true},
{"id":"cuneo","c":3,"score":388,"cards":3200,"cr":80000,"uc":2800,"up":140000,"tyre":3200,"factory":true},
{"id":"miura","c":3,"score":334,"cards":2800,"cr":70000,"uc":2450,"up":122500,"tyre":2800,"factory":true},
{"id":"testa","c":3,"score":390,"cards":3400,"cr":85000,"uc":2975,"up":148750,"tyre":3400,"factory":true},
{"id":"woking","c":3,"score":472,"cards":5600,"cr":140000,"uc":4900,"up":245000,"tyre":5600,"factory":true},
{"id":"molsheim","c":3,"score":410,"cards":4000,"cr":100000,"uc":3500,"up":175000,"tyre":4000,"factory":true},
{"id":"modena","c":3,"score":456,"cards":5000,"cr":125000,"uc":4375,"up":218750,"tyre":5000,"factory":true},
{"id":"enduro","c":3,"score":419,"cards":4200,"cr":105000,"uc":3675,"up":183750,"tyre":4200,"factory":true},
{"id":"volt","c":3,"score":505,"cards":12000,"cr":300000,"uc":10500,"up":525000,"tyre":12000,"factory":true},
{"id":"willy","c":2,"score":241,"cards":135,"cr":3375,"uc":169,"up":8438,"tyre":135,"factory":false},
{"id":"trailmaster","c":2,"score":245,"cards":169,"cr":4225,"uc":211,"up":10563,"tyre":169,"factory":false},
{"id":"gelande","c":2,"score":277,"cards":264,"cr":6600,"uc":330,"up":16500,"tyre":264,"factory":false},
{"id":"dune","c":2,"score":414,"cards":3105,"cr":77625,"uc":3881,"up":194063,"tyre":3105,"factory":false},
{"id":"superbird","c":0,"score":320,"cards":1500,"cr":37500,"uc":2250,"up":112500,"tyre":1500,"factory":false},
{"id":"tridente","c":3,"score":482,"cards":6500,"cr":162500,"uc":5688,"up":284375,"tyre":6500,"factory":true},
{"id":"p1","c":3,"score":487,"cards":7400,"cr":185000,"uc":6475,"up":323750,"tyre":7400,"factory":true},
{"id":"spyder","c":3,"score":485,"cards":7100,"cr":177500,"uc":6213,"up":310625,"tyre":7100,"factory":true},
{"id":"zen","c":3,"score":463,"cards":5200,"cr":130000,"uc":4550,"up":227500,"tyre":5200,"factory":true},
{"id":"alsace16","c":3,"score":488,"cards":7600,"cr":190000,"uc":6650,"up":332500,"tyre":7600,"factory":true},
{"id":"zeta-c","c":3,"score":466,"cards":5400,"cr":135000,"uc":4725,"up":236250,"tyre":5400,"factory":true},
{"id":"iska","c":3,"score":488,"cards":7800,"cr":195000,"uc":6825,"up":341250,"tyre":7800,"factory":true},
{"id":"serpe","c":3,"score":480,"cards":6200,"cr":155000,"uc":5425,"up":271250,"tyre":6200,"factory":true},
{"id":"stern-a","c":1,"score":372,"cards":3440,"cr":86000,"uc":4300,"up":215000,"tyre":3440,"factory":false},
{"id":"gulf-gt","c":0,"score":282,"cards":860,"cr":21500,"uc":1290,"up":64500,"tyre":860,"factory":false},
{"id":"b95","c":0,"score":275,"cards":700,"cr":17500,"uc":1050,"up":52500,"tyre":700,"factory":false},
{"id":"suzuka","c":1,"score":365,"cards":2711,"cr":67775,"uc":3389,"up":169438,"tyre":2711,"factory":false},
{"id":"ingol","c":1,"score":378,"cards":4033,"cr":100825,"uc":5041,"up":252063,"tyre":4033,"factory":false},
{"id":"fuji","c":1,"score":263,"cards":271,"cr":6775,"uc":339,"up":16938,"tyre":271,"factory":false},
{"id":"azur","c":1,"score":371,"cards":3178,"cr":79450,"uc":3973,"up":198625,"tyre":3178,"factory":false},
{"id":"vantor","c":1,"score":391,"cards":5118,"cr":127950,"uc":6398,"up":319875,"tyre":5118,"factory":false},
{"id":"munich","c":1,"score":346,"cards":1554,"cr":38850,"uc":1943,"up":97125,"tyre":1554,"factory":false},
{"id":"crown","c":1,"score":386,"cards":4728,"cr":118200,"uc":5910,"up":295500,"tyre":4728,"factory":false},
{"id":"boxer-s","c":1,"score":353,"cards":2136,"cr":53400,"uc":2670,"up":133500,"tyre":2136,"factory":false},
{"id":"fiera","c":1,"score":400,"cards":5542,"cr":138550,"uc":6928,"up":346375,"tyre":5542,"factory":false},
{"id":"stelva","c":2,"score":373,"cards":810,"cr":20250,"uc":1013,"up":50625,"tyre":810,"factory":false},
{"id":"ursa-sv","c":2,"score":392,"cards":1984,"cr":49600,"uc":2480,"up":124000,"tyre":1984,"factory":false},
{"id":"cayen","c":2,"score":400,"cards":2482,"cr":62050,"uc":3103,"up":155125,"tyre":2482,"factory":false},
{"id":"ranger-sv","c":2,"score":361,"cards":414,"cr":10350,"uc":518,"up":25875,"tyre":414,"factory":false},
{"id":"silber-300","c":1,"score":312,"cards":599,"cr":14975,"uc":749,"up":37438,"tyre":599,"factory":false},
{"id":"sovereign-e","c":1,"score":325,"cards":702,"cr":17550,"uc":878,"up":43875,"tyre":702,"factory":false},
{"id":"speed56","c":0,"score":219,"cards":90,"cr":2250,"uc":135,"up":6750,"tyre":90,"factory":false},
{"id":"belle-57","c":0,"score":257,"cards":450,"cr":11250,"uc":675,"up":33750,"tyre":450,"factory":false},
{"id":"siete","c":1,"score":489,"cards":6000,"cr":150000,"uc":7500,"up":375000,"tyre":6000,"factory":true},
{"id":"yang","c":3,"score":495,"cards":9000,"cr":225000,"uc":7875,"up":393750,"tyre":9000,"factory":true},
{"id":"neyo","c":3,"score":492,"cards":8000,"cr":200000,"uc":7000,"up":350000,"tyre":8000,"factory":true},
{"id":"cyber","c":1,"score":379,"cards":4366,"cr":109150,"uc":5458,"up":272875,"tyre":4366,"factory":true},
{"id":"paris-2","c":0,"score":217,"cards":55,"cr":1375,"uc":83,"up":4125,"tyre":55,"factory":false},
{"id":"burbuja","c":0,"score":202,"cards":20,"cr":500,"uc":30,"up":1500,"tyre":20,"factory":false},
{"id":"montane-110","c":1,"score":298,"cards":436,"cr":10900,"uc":545,"up":27250,"tyre":436,"factory":false},
{"id":"d21","c":0,"score":254,"cards":330,"cr":8250,"uc":495,"up":24750,"tyre":330,"factory":false},
{"id":"rocoso","c":1,"score":316,"cards":649,"cr":16225,"uc":811,"up":40563,"tyre":649,"factory":false},
{"id":"fenix77","c":1,"score":305,"cards":472,"cr":11800,"uc":590,"up":29500,"tyre":472,"factory":false},
{"id":"stinger63","c":1,"score":326,"cards":760,"cr":19000,"uc":950,"up":47500,"tyre":760,"factory":false},
{"id":"tempesta","c":1,"score":309,"cards":553,"cr":13825,"uc":691,"up":34563,"tyre":553,"factory":false},
{"id":"boreal22","c":1,"score":350,"cards":1973,"cr":49325,"uc":2466,"up":123313,"tyre":1973,"factory":false},
{"id":"selene4","c":1,"score":332,"cards":1045,"cr":26125,"uc":1306,"up":65313,"tyre":1045,"factory":false},
{"id":"ingol-s","c":1,"score":349,"cards":1822,"cr":45550,"uc":2278,"up":113875,"tyre":1822,"factory":false},
{"id":"lago37","c":1,"score":331,"cards":891,"cr":22275,"uc":1114,"up":55688,"tyre":891,"factory":false},
{"id":"kaze240","c":1,"score":274,"cards":317,"cr":7925,"uc":396,"up":19813,"tyre":317,"factory":false},
{"id":"sakura-na","c":1,"score":247,"cards":250,"cr":6250,"uc":313,"up":15625,"tyre":250,"factory":false},
{"id":"hako71","c":1,"score":274,"cards":293,"cr":7325,"uc":366,"up":18313,"tyre":293,"factory":false},
{"id":"sen-2","c":1,"score":345,"cards":1436,"cr":35900,"uc":1795,"up":89750,"tyre":1436,"factory":false},
{"id":"ingol-q","c":2,"score":346,"cards":331,"cr":8275,"uc":414,"up":20688,"tyre":331,"factory":true},
{"id":"sangue","c":2,"score":453,"cards":4860,"cr":121500,"uc":6075,"up":303750,"tyre":4860,"factory":true},
{"id":"stern-63","c":2,"score":380,"cards":1268,"cr":31700,"uc":1585,"up":79250,"tyre":1268,"factory":false},
{"id":"levanto","c":2,"score":375,"cards":1013,"cr":25325,"uc":1266,"up":63313,"tyre":1013,"factory":false},
{"id":"jade-y","c":2,"score":453,"cards":3885,"cr":97125,"uc":4856,"up":242813,"tyre":3885,"factory":true},
{"id":"zeta-7x","c":2,"score":381,"cards":1586,"cr":39650,"uc":1983,"up":99125,"tyre":1586,"factory":true},
{"id":"neyo-el","c":2,"score":368,"cards":647,"cr":16175,"uc":809,"up":40438,"tyre":647,"factory":true},
{"id":"avatar-11","c":2,"score":366,"cards":518,"cr":12950,"uc":648,"up":32375,"tyre":518,"factory":true},
{"id":"flecha88","c":3,"score":480,"cards":5800,"cr":145000,"uc":5075,"up":253750,"tyre":5800,"factory":true},
{"id":"corsa04","c":3,"score":496,"cards":10500,"cr":262500,"uc":9188,"up":459375,"tyre":10500,"factory":true},
{"id":"kurz17","c":3,"score":456,"cards":4800,"cr":120000,"uc":4200,"up":210000,"tyre":4800,"factory":true},
{"id":"marano49","c":3,"score":484,"cards":6800,"cr":170000,"uc":5950,"up":297500,"tyre":6800,"factory":true},
{"id":"prisma74","c":3,"score":428,"cards":4400,"cr":110000,"uc":3850,"up":192500,"tyre":4400,"factory":true},
{"id":"onix-h","c":3,"score":480,"cards":6000,"cr":150000,"uc":5250,"up":262500,"tyre":6000,"factory":true},
]
const round=Math.round,sum=a=>a.reduce((x,y)=>x+y,0);
const weights=[['Motor',19,1],['Transmisión',18,1],['Turbo',15,1],['Diferencial',9,0],['Suspensión',8,0],['Frenos',8,0],['Escape',4,0],['Alerón',3,0],['Kit aerodinámico',3,0],['Llantas',2,0],['Aligeramiento',5,0],['Jaula',3,0],['Nitro',3,0]];
function split(n,w){
 let acc=0,last=0;
 return w.map(v=>{acc+=v;let next=round(n*acc/sum(w)),d=next-last;last=next;return d})
}
for(const v of prices){
 const luxury=v.cards>=10000;
 v.cr=round(v.cr*rules.price);
 v.cards=round(v.cards*rules.unlockCards);
 v.up=round(v.up*rules.workshop);
 v.tyre=round(.04*v.cr);v.stages=split(v.up,[5,10,25,25,35]);v.blue=split(v.uc,[5,10,25,25,35]);
 const allowed=weights.filter(([k])=>!v.factory||!['Motor','Turbo','Nitro'].includes(k));
 v.parts=allowed.map(([name])=>({name,cr:[],cards:[]}));
 for(let i=0;i<5;i++){
 let a=split(v.stages[i],allowed.map(x=>x[1])),b=split(v.blue[i],allowed.map(x=>x[1]*x[2]));
 for(let [j,t] of v.parts.entries()){t.cr.push(a[j]);t.cards.push(b[j])}
 }
 if(luxury){
  for(const p of v.parts)p.cr=p.cr.map((x,i)=>round(x*[1,1,1.3,1.6,2][i]));
  v.up=sum(v.parts.flatMap(p=>p.cr));
 }
}
const byId=new Map(prices.map(p=>[p.id,p]));
export const dplusPrice=id=>byId.get(id);
