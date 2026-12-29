export const dt=1/120, laneWidth=1.83
export const hazards=[
 ['橫倒樹幹','跳躍','↑',.78],['低空橫木','滑鏟','↓',.92],
 ['左側亂石','跳躍或往右換道','↑ / →',.87],['右側倒木','跳躍或往左換道','↑ / ←',.84],
 ['斷崖','大跳躍','空白鍵',0],['夾道樹叢','走中間','',0],['泥巴坑','往左換道','←',3],['積水坑','跳躍','↑',.45],
 ['山豬群','跳躍','↑',.86],['低飛貓頭鷹','滑鏟','↓',1],['擺盪繩索','置中跳起抓繩','↑',.82],
 ['傾倒大樹','往右換道','→',4],['滾石','往左換道','←',4],['崩塌木橋','跳過裂口','↑',.1],['連續樹根','跳躍','↑',.62],['獨木橋','靠中通過','',0],['擺藤','往右換道','→',4],['泥土滑坡','靠左滑行','←',4],['巨木樹洞','置中滑鏟','↓',1],['岩谷單繩','置中跳起抓繩','↑',.82],['岩壁吊橋','保持中線','',0]
]
export function hash(i,seed){
 let n=Math.imul(i,1597334677)^seed
 n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b)
 return ((n^(n>>>16))>>>0)/4294967296
}
export const speed=s=>9.3+6.5*(1-Math.exp(-s/560))
export function pace(s,grade,boost=0){
 const factor=clamp(grade/Math.sin(.43),-1,1)
 return speed(s)*(1-factor*(factor>0?.18:.15))*(1+.08*Math.sin(Math.PI*boost/3))
}
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
// 逐公尺積分方向和坡度，取樣用弧長，橫向偏移沿局部路面法線。
export class Path{
 constructor(seed){
  this.seed=seed;this.nodes=new Map();this.last=-36;this.nodes.set(-36,{x:0,y:0,z:0,a:0});this.extend(110)
 }
 bend(s){
  const k=Math.floor(s/34),f=s/34-k,t=f*f*(3-2*f)
  const value=(j,n)=>j<=0?0:(hash(j+n,this.seed)-.5)
  // 交替長短彎，限制最大曲率，避免林道內緣交錯。
  const turn=this.seed%2?1:-1
  const angle=turn*.76*Math.sin((s-9)/16+.45*Math.sin(s/53))+.32*((1-t)*value(k,4)+t*value(k+1,4))
  // 以步道弧長積分高度。長坡與短坡錯開，坡頂平順轉向，維持原本的動作判定距離。
  const hill=Math.sin((s+9)/16.8+.37*Math.sin(s/47))
  const raw=.38*hill+.062*Math.sin(s/8.2)+.084*((1-t)*value(k,23)+t*value(k+1,23))
  const slope=Math.sign(raw)*clamp((Math.abs(raw)-.108)*1.43,0,.43)
  return [angle,slope]
 }
 extend(to){
  while(this.last<to){
   const i=this.last++,p=this.nodes.get(i),[a,h]=this.bend(i+.5),d=Math.cos(h)
   this.nodes.set(i+1,{x:p.x+Math.sin(a)*d,y:p.y+Math.sin(h),z:p.z-Math.cos(a)*d,a:this.bend(i+1)[0]})
   this.nodes.delete(i-152)
  }
 }
 at(s,u=0){
  const i=Math.floor(s),t=s-i,l=this.nodes.get(i),r=this.nodes.get(i+1),a=l.a+(r.a-l.a)*t
  return {x:l.x+(r.x-l.x)*t+u*Math.cos(a),y:l.y+(r.y-l.y)*t,z:l.z+(r.z-l.z)*t+u*Math.sin(a),a}
 }
}
export const isRope=t=>t===10||t===19
export const isGap=t=>isRope(t)||t===4||t===13||t===15||t===20
export const multiplier=n=>n>=50?5:n>=30?4:n>=20?3:n>=10?2:n>=5?1.5:1
export const threats=['台灣黑熊','野豬群','虎頭蜂群','山崩落石','山怪黑霧']
export const forests=['陽光森林','巨木森林','迷霧森林','溪谷森林','竹林秘境','夕陽森林','夜間森林']
export function hit(o,x,y,sliding){
 if(o.type===4)return y<.01
 if(o.type===18)return Math.abs(x)>.76||!sliding||y>0
 if(o.type===5||o.type===15||o.type===20)return Math.abs(x)>.79
 if(x<o.left-.245||x>o.right+.245)return false
 if(o.type===9||o.type===1)return !sliding||y>0
 return y<hazards[o.type][3]
}
export const swingHeight=u=>.46+1.06*(2*clamp(u,0,1)-1)**2
export const difficulties=[
 {name:'簡單',length:500,first:650,gap:760,chance:.6},
 {name:'標準',length:300,first:350,gap:420,chance:.8},
 {name:'進階',length:200,first:230,gap:230,chance:1}
]
export class Run{
 constructor(seed,practice=-1,start=0,level=0,forest=-1){
  this.mode=difficulties[level]??difficulties[0]
  this.fixedForest=Number.isInteger(forest)&&forests[forest]?forest:-1
  // 同一種子重播沿用相同森林順序，每七段看過全部森林。
  this.order=forests.map((_,i)=>i)
  for(let i=this.order.length-1;i>0;i--){
   const j=Math.floor(hash(721+i,seed)*(i+1))
   ;[this.order[i],this.order[j]]=[this.order[j],this.order[i]]
  }
  Object.assign(this,{seed,practice,s:0,x:0,fromX:0,shift:1,land:0,stride:0,lane:0,time:0,air:0,flight:0,slide:0,y:0,fruit:0,passed:0,over:null,objects:[],swing:null,animalAt:1+seed%2,lesson:0,variants:Array(hazards.length).fill(-1),coins:[],index:0,next:30})
  Object.assign(this,{s:start,next:start+(start>=this.mode.first?42:30),lesson:start?10:0,combo:0,bestCombo:0,bonus:0,perfect:0,escapes:0,chase:null,nextChase:this.mode.first,notification:null,boost:0})
  Object.assign(this,{takeoff:1,energy:100,held:false,ramp:0,locked:false,stumble:0,encounters:0})
  this.path=new Path(seed);this.grade=Math.sin(this.path.bend(start)[1]);this.path.extend(start+110);this.populate()
 }
 zone(s=this.s){
  return this.fixedForest>=0?this.fixedForest:this.order[Math.floor(Math.max(0,s)/this.mode.length)%this.order.length]
 }
 sprint(on){
  if(!on){this.held=false;return}
  if(!this.over&&!this.stumble&&!this.locked)this.held=true
 }
 get sprinting(){return this.held&&!this.swing&&!this.stumble}
 get bear(){return this.chase?.kind===0&&!this.chase.finish?this.chase:null}
 get velocity(){
  const base=pace(this.s,this.grade,0)
  if(this.swing)return base
  if(this.air)return base*this.takeoff
  return Math.max(base*(1+.3*this.ramp),pace(this.s,this.grade,this.boost))
 }
 energyTick(){
  this.stumble=Math.max(0,this.stumble-dt)
  if(this.swing)return
  this.energy=clamp(this.energy+dt*(this.sprinting?-25:8),0,100)
  if(this.energy<1e-7){this.energy=0;this.held=false;this.locked=true}
  if(this.energy>99.999999)this.energy=100
  if(this.energy>=25)this.locked=false
  this.ramp=clamp(this.ramp+(this.sprinting?4:-4)*dt,0,1)
 }
 finishBear(won){
  const c=this.bear
  c.finish=this.time;c.won=won
  if(won){this.escapes++;this.bonus+=150}
  this.nextChase=this.s+this.mode.gap
 }
 separate(amount){
  const c=this.bear
  if(!c||this.time-c.at<2)return
  c.distance=clamp(c.distance+amount,0,20)
  if(c.distance<=0){this.over={type:-1};this.sprint(false)}
  else if(c.distance>=20)this.finishBear(true)
 }
 // 按未來的坡度積分可跑距離，各種速度下仍保有相同的起跳時間。
 advance(start,seconds,boost=0){
  const n=Math.ceil(seconds*5),step=seconds/n
  let s=start
  for(let i=0;i<n;i++){
   const mid=s+.5*speed(s)*step
   s+=step*pace(mid,Math.sin(this.path.bend(mid)[1]),Math.max(0,boost-(i+.5)*step))
  }
  return s
 }
 eta(at){
  const d=at-this.s
  if(d<1)return d/this.velocity
  let t=0
  for(let j=0;j<5;j++){
   const x=this.s+(j+.5)*d/5
   const ramp=clamp(this.ramp+(this.sprinting?4:-4)*t,0,1)
   const base=pace(x,Math.sin(this.path.bend(x)[1]),0)
   const v=this.swing?base:this.air>t?base*this.takeoff:Math.max(base*(1+.3*ramp),pace(x,Math.sin(this.path.bend(x)[1]),Math.max(0,this.boost-t)))
   t+=d/5/v
  }
  return t
 }
 get score(){return Math.floor(this.s)+this.fruit*15+this.passed*30+this.bonus}
 settle(o){
  if(o.settled)return
  o.settled=true
  this.combo++
  this.bestCombo=Math.max(this.combo,this.bestCombo)
  this.bonus+=30*(multiplier(this.combo)-1)
  const optimal={jump:.38,long:.24,slide:.35,left:.46,right:.46}
  const valid=o.action==='jump'?[0,2,3,7,8,10,13,14,19]:o.action==='long'?[0,2,3,4,7,8,13,14]:o.action==='slide'?[1,9,18]:[2,3,5,6,11,12,15,16,17,20]
  const perfect=o.action&&valid.includes(o.type)&&Math.abs(o.lead-optimal[o.action])<=.100001
  const chased=o.bearPass&&o.bearPass===this.bear
  if(chased)this.separate(perfect?3:1)
  if(perfect){
   this.perfect++;this.bonus+=15
   this.notification={label:(chased?'完美 +15　拉開 3 m':'完美閃避  +15')+([5,10,20,30,50].includes(this.combo)?' ×'+multiplier(this.combo):''),until:this.time+.65}
  }else if([5,10,20,30,50].includes(this.combo))this.notification={label:'連續閃避 ×'+multiplier(this.combo),until:this.time+.65}
 }
 updateChase(){
  if(this.practice>=0||!this.chase&&this.s<this.nextChase)return
  if(!this.chase){
   const o=this.target,lead=this.eta(o.s)
   if(this.air||this.swing||this.boost||lead<2.42||this.pair!=null||this.objects.some(a=>!a.done&&[4,10,13,14,15,17,18,19,20].includes(a.type)))return
   // 每個合適障礙只抽一次，避免幀率改變觸發機率。
   if(o.checked)return
   o.checked=true
   if(this.encounters&&this.s-this.nextChase<120&&hash(o.s+631,this.seed)>=this.mode.chance)return
   const options=[[1,2],[0,1],[4,0],[3,2],[2,1],[0,3],[4,3]][this.zone()]
   let kind=this.encounters?options[hash(o.s,this.seed)<.5?0:1]:0
   if(kind===this.lastKind)kind=options.find(v=>v!==kind)
   this.chase={kind,at:this.time,count:0,remaining:3-this.objects.filter(a=>!a.done).length}
   this.lastKind=kind;this.encounters++
   if(kind===0){this.chase.trackX=this.x;this.chase.distance=8;this.chase.remaining=1;return}
   if(this.chase.remaining===1)this.next=Math.max(this.next,Math.ceil(this.advance(this.s,12)))
   return
  }
  const c=this.chase,t=this.time-c.at
  if(this.bear){
   c.trackX+=(this.x-c.trackX)*dt*9
   this.separate(dt*((this.sprinting?2:0)-.5))
   if(!this.over&&this.bear&&t>=22)this.finishBear(false)
   return
  }
  if(!c.finish&&(t>=12&&c.count>=3||t>=22)){
   c.finish=this.time
   if(c.count>=3){this.escapes++;this.bonus+=150}
   this.nextChase=this.s+this.mode.gap
  }
  if(c.finish&&this.time>=c.finish+3)this.chase=null
 }
 get target(){return this.objects.find(o=>!o.done)}
 populate(){
  while(this.next<this.s+78||!this.target){
   const i=this.index++,s=this.next,r=n=>hash(i*17+n,this.seed),v=speed(s)
   const follow=this.pair;this.pair=null
   let type=follow??this.practice
   if(type<0){
    if(this.chase&&!this.chase.finish&&this.chase.remaining>0){type=[0,1,2,3,5,7][Math.floor(r(11)*6)]}
    else if(i>=this.animalAt){
     type=r(6)<.5?8:9
     this.animalAt+=3+Math.floor(r(7)*3)
    }else{
     const lesson=[0,2,1,10,3,20,4,5,6,7]
     const themes=[[0,1,2,3,4,5,6,7,10,11,14],[11,18,14,0,3,1],[18,12,5,6,2],[13,15,7,19,4,10],[16,14,5,11,1],[17,12,3,4,19],[18,16,15,10,0,7]]
     const deck=[...themes[this.zone(s)],20]
     type=this.lesson<lesson.length?lesson[this.lesson++]:deck[Math.floor(r(1)*deck.length)]
     // 在首次預警及久未觸發時預留足夠的安全路面。
     if(!this.chase&&s>=this.nextChase+(this.encounters?120:0)&&[4,10,13,14,15,17,18,19,20].includes(type))type=[0,1,2,3,5,7][Math.floor(r(12)*6)]
    }
   }
   const lane=[2,11,16].includes(type)?1:[3,6,12,17].includes(type)?-1:0
   const width=type===20?16+2*(i%3):type===13?3:type===15?12:type===17?9:type===18?2:type===12?1.65:isRope(type)?Math.round(this.advance(s,type===19?1.93:1.72)-s):type===4?Math.round(this.advance(s,1.02)-s):type===6?2.5:type===7?1.96:type===5?1.95:type===2||type===3?1.28:.62
   const half=i>5&&r(2)<.45&&type<4
   const left=lane===-1&&type>=11?-.9:type===6?-.9:type===3?(half?.9:-.9):-2.79,right=lane===1&&type>=11?.9:type===2?(half?-.9:.9):2.79
   const previous=this.variants[type]
   const variant=previous<0?Math.floor(r(9)*3):(previous+1+Math.floor(r(9)*2))%3
   this.variants[type]=variant
   const o={s,type,follow:follow!=null,direction:r(10)<.5?1:-1,variant,lane,width,left,right,done:false}
   this.objects.push(o)
   for(let j=-3;j<=2;j++){
    if(isRope(type)||type===20)continue
    const pos=s+j*1.85+(type===4?width*.5:0)
    const h=[13,14].includes(type)?Math.max(0,1.5-.14*(pos-s-width*.5)**2):type===8?Math.max(0,1.54-.145*(pos-s)**2):type===7?Math.max(0,1.55-.15*(pos-s-.98)**2):type===0?Math.max(0,1.5-.14*(pos-s)**2):type===4?Math.max(0,2.15-5.1*((pos-s-width*.5)/v)**2):0
    this.coins.push({owner:o,s:pos,x:lane*laneWidth,y:.75+h,taken:false})
   }
   if(type===20)for(let j=0;j<=5;j++)this.coins.push({owner:o,s:s+j*width/5,x:0,y:.8-1.68*(j/5)*(1-j/5),taken:false})
   if(isRope(type))for(let j=0;j<=5;j++)this.coins.push({owner:o,s:s+j*width/5,x:0,y:.8+swingHeight(j/5),taken:false})

   if(this.chase&&!this.chase.finish&&this.chase.remaining>0){
    if(this.bear){
     // 黑熊按距離結束，持續安排障礙，不遞減剩餘次數。
     this.next=Math.ceil(this.advance(s+width,3.28))
     continue
    }
    this.chase.remaining--
    this.next=Math.ceil(this.advance(s+width,this.chase.remaining?4.46:5.65))
    if(this.chase.remaining===1)this.next=Math.max(this.next,Math.ceil(this.advance(this.s,12-this.time+this.chase.at)))
    continue
   }
   if(!o.follow&&type===14){
    this.pair=type
    this.next=Math.ceil(this.advance(s+width,1.78))
    continue
   }
   // 相鄰關卡保留至少兩次換道及一次完整起落時間，彎道和坡頂另加視距。
   const [a,h]=this.path.bend(s),[b,k]=this.path.bend(s+16)
   this.next=Math.ceil(this.advance(s+width,2.82+.45*r(4)+.65*Math.exp(-s/350),type===17?3:0)+Math.abs(a-b)*6+Math.abs(h-k)*13)
  }
 }
 input(key){
  if(this.over||this.swing||this.stumble)return
  const o=this.target
  const note=()=>{o.action=key;o.lead=this.eta(o.s)}
  if(key==='left'||key==='right'){
   const next=clamp(this.lane+(key==='left'?-1:1),-1,1)
   if(this.lane!==next){if(next===o.lane)note();this.fromX=this.x;this.lane=next;this.shift=0}
  }
  else if(!this.air&&!this.slide){
   if(key==='jump'||key==='long'){note();this.leadLeg=Math.sin(this.stride)>=0?1:-1;this.takeoff=this.velocity/pace(this.s,this.grade,0);this.air=this.flight=key==='long'?1.53:.86}
   if(key==='slide'){note();this.slide=.86}
  }
 }
 tick(){
  if(this.over)return
  this.energyTick();this.time+=dt;this.boost=Math.max(0,this.boost-dt);this.s+=this.velocity*dt;this.grade=Math.sin(this.path.bend(this.s)[1]);this.updateChase()
  if(this.over)return
  this.stride+=dt*(12.1+.57*(this.velocity-9.3))
  this.shift=Math.min(1,this.shift+dt/(.16+.053*Math.abs(this.lane*laneWidth-this.fromX)))
  this.x=this.fromX+(this.lane*laneWidth-this.fromX)*this.shift**2*(3-2*this.shift)
  this.land=this.air>0&&this.air<=dt?.17:Math.max(0,this.land-dt)
  this.air=Math.max(0,this.air-dt);this.slide=Math.max(0,this.slide-dt)
  const f=this.flight?this.air/this.flight:0
  this.y=4*f*(1-f)*(this.flight>1?2.19:1.61)
  for(const o of this.objects){
   if(o.done||this.s<o.s-.13)continue
   if(this.s>o.s+o.width+.13){o.done=true;if(o.missed)continue
    this.passed++;o.bearPass=this.bear
    if(this.chase&&!this.chase.finish)this.chase.count++
    if(o.type===17)this.boost=3
    if(this.swing===o){this.swing=null;this.takeoff=1;this.flight=.86;this.air=.328;this.y=1.52}
    continue}
   if(isRope(o.type)){
    if(!this.swing){
     if(this.y<.82||Math.abs(this.x)>.42||this.lane!==0){this.over=o;return}
     this.swing=o;this.grabY=this.y
     this.air=0;this.x=this.fromX=this.shift=0
    }
    const u=clamp((this.s-o.s)/o.width,0,1)
    this.y=swingHeight(u)+(this.grabY-1.52)*Math.max(0,1-u*6)
    continue
   }
   if(!o.missed&&hit(o,this.x,this.y,this.slide>0)){
    if(!this.bear||isGap(o.type)||o.type===14||o.type===17){this.over=o;return}
    o.missed=o.settled=true
    this.combo=0;this.stumble=.45;this.sprint(false)
    this.notification={label:'踉蹌　−5 m',until:this.time+.85}
    this.separate(-5)
    if(this.over)return
   }
  }
  for(const c of this.coins)if(!c.owner.missed&&!c.taken&&Math.abs(c.s-this.s)<.56&&Math.abs(c.x-this.x)<.69&&Math.abs(c.y-this.y-.76)<1.09){c.taken=true;this.fruit++;this.energy=Math.min(100,this.energy+5)}
  for(const o of this.objects)if(o.done&&!o.settled)this.settle(o)
  if(this.objects[0].s+this.objects[0].width<this.s-28)this.objects.shift()
  while(this.coins[0]?.s<this.s-28)this.coins.shift()
  this.path.extend(this.s+110);this.populate()
 }
}
