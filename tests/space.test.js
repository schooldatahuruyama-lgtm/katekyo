// 全106配置を独立した式・表と比較し、入力を修復せず拒むことを検査する。
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const space = require('../js/space.js');
const scene = require('../js/scene.js');
const boards = require('../js/boards.js');
const explain = require('../js/explain.js');
const scripts = require('../content/scripts-space3.js');
const view = require('../js/view-math.js');
const boardView = require('../js/board-view.js');
const ids = Object.keys(scripts.BOARDS), rad = Math.PI / 180;
const close = (a,b,t = 1e-9) => assert.ok(Math.abs(a-b) <= t, a + ' / ' + b);
function variants(id) {
  const base = boards.get(id).scene;
  if (id === 'space-sun') return [['spring',6,18],['summer',5,19],['autumn',6,18],['winter',8,16]].flatMap(([season,lo,hi]) => Array.from({length:hi-lo+1},(_,i)=>({...structuredClone(base), elements:[{id:'sun',type:'sun',hour:lo+i}],options:{season}})));
  if (id === 'space-stars') return ['evening','midnight','dawn'].flatMap(time=>Array.from({length:12},(_,i)=>({...structuredClone(base),elements:[{id:'earth',type:'earth',month:i+1}],options:{time}})));
  return Array.from({length:id==='space-moon'?8:12},(_,position)=>{const s=structuredClone(base);s.elements[0].position=position;return s;});
}
const star = a => { const names=['ペガスス座','オリオン座','しし座','さそり座'],v=((a%360)+360)%360,i=Math.floor(v/90);return v%90===0?names[i]:names[i]+'と'+names[(i+1)%4]+'のあいだ'; };
const sunWidths = [320,375,419,420,560,768,1240];
const sunSeasons = { spring:0, summer:23.4, autumn:0, winter:-23.4 };
function projectedSun(hour, delta, p) {
  const d=delta*rad,f=35*rad,h=(hour-12)*15*rad;
  const s=-Math.cos(f)*Math.sin(d)+Math.sin(f)*Math.cos(d)*Math.cos(h),e=-Math.cos(d)*Math.sin(h);
  const u=Math.sin(f)*Math.sin(d)+Math.cos(f)*Math.cos(d)*Math.cos(h);
  return { x:p.origin.x+p.radius*(-s+.15*e), y:p.origin.y+p.radius*(-u+.35*e) };
}
function segmentDistance(v,a,b) {
  const dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((v.x-a.x)*dx+(v.y-a.y)*dy)/(dx*dx+dy*dy)));
  return Math.hypot(v.x-a.x-t*dx,v.y-a.y-t*dy);
}
function convexOutline(points) {
  const sorted=points.slice().sort((a,b)=>a.x-b.x||a.y-b.y);
  const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  const half=values=>{const out=[];for(const v of values){while(out.length>1&&cross(out.at(-2),out.at(-1),v)<=0)out.pop();out.push(v);}return out.slice(0,-1);};
  return [...half(sorted),...half(sorted.slice().reverse())];
}
for(const width of sunWidths)test(`太陽の輪郭: ${width}px 全季節の0.1時間刻みと上半球を包む`,()=>{
  const p=scene.trace(boards.get('space-sun').scene,{widthPx:width}).matter,scale=width/600;
  const dome=p.polylines.find(l=>l.key==='dome').points,horizon=p.polylines.find(l=>l.key==='horizon').points;
  const outline=convexOutline([...dome,...horizon]);
  const inside=(v,context)=>{
    for(let i=0;i<outline.length;i++){
      const a=outline[i],b=outline[(i+1)%outline.length];
      const outward=((b.y-a.y)*(v.x-a.x)-(b.x-a.x)*(v.y-a.y))/Math.hypot(b.x-a.x,b.y-a.y);
      assert.ok(outward*scale<=.5,context+'/'+outward*scale);
    }
  };
  for(const v of dome){
    const x=(v.x-p.origin.x)/p.radius,y=(v.y-p.origin.y)/p.radius;
    close(y,.15*.35/1.0225*x-Math.sqrt(1+.35**2/1.0225)*Math.sqrt(Math.max(0,1-x*x/1.0225)),1e-7);
  }
  for(const v of [dome[0],dome.at(-1)]){
    const e=(v.y-p.origin.y)/(.35*p.radius),s=-(v.x-p.origin.x)/p.radius+.15*e;
    close(s*s+e*e,1);assert.ok(Math.min(...horizon.slice(1).map((b,i)=>segmentDistance(v,horizon[i],b)))*scale<=1);
  }
  for(const [season,delta] of Object.entries(sunSeasons)){
    const half=Math.acos(-Math.tan(35*rad)*Math.tan(delta*rad))/(15*rad),rise=12-half,set=12+half;
    for(let hour=rise;hour<set;hour+=.1)inside(projectedSun(hour,delta,p),season+'/'+hour);
    inside(projectedSun(set,delta,p),season+'/set');
    inside(projectedSun(12,delta,p),season+'/noon');
  }
  for(let azimuth=0;azimuth<360;azimuth+=10)for(let altitude=0;altitude<=90;altitude+=10){
    const s=Math.cos(altitude*rad)*Math.cos(azimuth*rad),e=Math.cos(altitude*rad)*Math.sin(azimuth*rad),u=Math.sin(altitude*rad);
    inside({x:p.origin.x+p.radius*(-s+.15*e),y:p.origin.y+p.radius*(-u+.35*e)},azimuth+'/'+altitude);
  }
});
for(const width of sunWidths)test(`太陽の通り道: ${width}px 太い線・うすい線の両端が日の出・日の入りと一致`,()=>{
  for(const [season,delta] of Object.entries(sunSeasons)){
    const current=boards.get('space-sun').scene;current.options.season=season;
    const p=scene.trace(current,{widthPx:width}).matter,scale=width/600,horizon=p.polylines.find(l=>l.key==='horizon').points;
    for(const path of p.polylines.filter(l=>l.key==='path'||l.key.startsWith('path-'))){
      const key=path.key==='path'?season:path.key.slice(5),d=sunSeasons[key],data=space.sunPath(key);
      const half=Math.acos(-Math.tan(35*rad)*Math.tan(d*rad))/(15*rad);
      close(data.rise,12-half);close(data.set,12+half);
      for(const [i,v] of [path.points[0],path.points.at(-1)].entries()){
        const point=i===0?data.points[0]:data.points.at(-1),expected=projectedSun(12+(i===0?-half:half),d,p);
        close(Math.asin(point.u)/rad,0,.5);close(v.x,expected.x);close(v.y,expected.y);
        assert.ok(Math.min(...horizon.slice(1).map((b,j)=>segmentDistance(v,horizon[j],b)))*scale<=1);
        // 地平面の投影を逆算し、東西の印(s=0)に対する南北を確かめる。
        const e=(v.y-p.origin.y)/(.35*p.radius),s=-(v.x-p.origin.x)/p.radius+.15*e;
        close(s*s+e*e,1);assert.ok(i===0?e>0:e<0);
        if(d>0)assert.ok(s<0);else if(d<0)assert.ok(s>0);else {close(s,0);close(e,i===0?1:-1);}
      }
    }
  }
});
for (const id of ids) test(id + ': 全配置の式・文・図・読み出し・課題', () => {
  const b=boards.get(id), goals=new Set();
  assert.ok(b.prompts.every(p=>!boards.checkPrompt(p,scene.trace(b.scene).measures,b.scene)));
  for (const s of variants(id)) {
    const before=structuredClone(s),r=scene.trace(s),m=r.measures,p=r.matter,e=s.elements[0];
    assert.deepEqual(r.notes,[]);assert.deepEqual(s,before);assert.equal(boards.readout(id,m,s).length,3);
    const expectedReadout = id==='space-sun' ? [({spring:'春分',summer:'夏至',autumn:'秋分',winter:'冬至'})[m.season]+'・'+m.hour+' 時','南中高度 '+Number(m.altitudeNoon.toFixed(1))+'°',m.riseSet] :
      id==='space-stars' ? [m.month+' 月・'+({evening:'夕方',midnight:'真夜中',dawn:'明け方'})[m.time],'南に見える星座 '+m.southText,'太陽の方向で見えない星座 '+m.hiddenText] :
      id==='space-moon' ? ['月の形 '+m.phase,'光って見える側 '+m.sideText,'見える時 '+m.when] : ['金星の位置 '+m.placeText,'見える時 '+m.when,'形 '+(m.visible?m.shapeText+'・大きさ '+m.sizeText:'見えない')];
    assert.deepEqual(boards.readout(id,m,s).map(v=>v.text),expectedReadout);
    assert.deepEqual(boards.readout(id,{...m,[Object.keys(m)[0]]:null},s),[]);
    b.prompts.forEach((goal,i)=>{if(boards.checkPrompt(goal,m,s))goals.add(i);});
    const line=k=>p.lines.find(l=>l.key===k),poly=k=>p.polylines.find(l=>l.key===k);
    if(id==='space-sun') {
      const d=({spring:0,summer:23.4,autumn:0,winter:-23.4})[s.options.season]*rad,h=(e.hour-12)*15*rad,f=35*rad;
      close(m.position.s,-Math.cos(f)*Math.sin(d)+Math.sin(f)*Math.cos(d)*Math.cos(h));close(m.position.e,-Math.cos(d)*Math.sin(h));close(m.position.u,Math.sin(f)*Math.sin(d)+Math.cos(f)*Math.cos(d)*Math.cos(h));
      close(Math.hypot(...Object.values(m.position)),1);assert.ok(m.position.u>=-.04);close(m.altitudeNoon,55+d/rad);
      if(e.hour===12){close(m.position.e,0);close(Math.asin(m.position.u)/rad,m.altitudeNoon,.05);}
      const knob=p.handles[0];close(knob.x,p.origin.x-p.radius*m.position.s+.15*p.radius*m.position.e);close(knob.y,p.origin.y-p.radius*m.position.u+.35*p.radius*m.position.e);
      assert.ok(poly('path').points.some(v=>Math.hypot(v.x-knob.x,v.y-knob.y)<.5));
      const others=Object.values(p.labels).filter(v=>v.group==='el:other-paths').map(v=>v.text).sort();assert.deepEqual(others,m.season==='summer'?['冬至','春分・秋分']:m.season==='winter'?['夏至','春分・秋分']:['冬至','夏至']);
      assert.match(m.riseSet,m.season==='summer'?/北寄り.*昼が長い/:m.season==='winter'?/南寄り.*昼が短い/:/真東.*真西.*ほぼ同じ/);
    } else if(id==='space-stars') {
      assert.equal(m.theta,270+(e.month-6)*30);assert.equal(m.southDirection,m.theta+({evening:-90,midnight:0,dawn:90})[m.time]);assert.equal(m.southText,star(m.southDirection));assert.equal(m.hiddenText,star(m.theta+180));
      assert.equal(p.labels['month-'+e.month],undefined);
      const l=line('south'),angle=Math.atan2(l.from.y-l.to.y,l.to.x-l.from.x)/rad;close(Math.cos(angle*rad),Math.cos(m.southDirection*rad));close(Math.sin(angle*rad),Math.sin(m.southDirection*rad));
    } else if(id==='space-moon') {
      const expected=[['新月','見えない','見えない','none'],['三日月','右がわが細く','夕方、西の空','right'],['上弦の月','右半分','夕方、南の空','right'],['満月の前のふくらんだ月','右がわが大きく','夕方、南東の空','right'],['満月','全体','真夜中、南の空','all'],['満月のあとのふくらんだ月','左がわが大きく','明け方、南西の空','left'],['下弦の月','左半分','明け方、南の空','left'],['明け方の細い月','左がわが細く','明け方、東の空','left']][e.position];
      assert.equal(m.theta,180+45*e.position);close(m.litFraction,[0,.146,.5,.854,1,.854,.5,.146][e.position],.001);assert.deepEqual([m.phase,m.sideText,m.when,m.litSide],expected);
      const lit=poly('phase-lit');if(!e.position)assert.equal(lit,undefined);else { const area=Math.abs(lit.points.reduce((a,v,i,all)=>{const n=all[(i+1)%all.length];return a+v.x*n.y-n.x*v.y;},0))/2;close(area/(Math.PI*p.viewRadius**2),m.litFraction,.02); }
    } else {
      const n=Math.min(e.position,12-e.position),visible=![0,6].includes(e.position);assert.equal(m.theta,270-30*e.position);assert.equal(m.visible,visible);
      const x=108*Math.cos(m.theta*rad),y=108*Math.sin(m.theta*rad),distance=Math.hypot(x,y+150);close(m.distance,distance);close(m.litFraction,(1+(x*x+y*(y+150))/(108*distance))/2);
      assert.equal(m.placeText,e.position===0?'地球と太陽のあいだ':e.position===6?'太陽の向こうがわ':e.position<6?'太陽の左がわ':'太陽の右がわ');
      assert.equal(m.when,!visible?'見えない':e.position<6?'夕方、西の空':'明け方、東の空');assert.equal(m.litSide,!visible?'none':e.position<6?'right':'left');
      assert.equal(m.shapeText,!visible?'見えない':['','大きく欠けた形','半月に近い形','少し欠けた形','丸に近い形','丸に近い形'][n]);assert.equal(m.sizeText,!visible?'—':['','大きい','中くらい','小さい','とても小さい','とても小さい'][n]);
      if(!visible){assert.equal(poly('phase-lit'),undefined);assert.equal(poly('view-outline'),undefined);assert.equal(p.labels.invisible.text,'見えない');}else {close(m.litFraction,[0,.36,.62,.79,.90,.97][n],.01);close(p.viewRadius*m.distance,2600);}
    }
    if(id!=='space-sun'){
      const name=e.id,ring=poly(name+'-day'),knob=p.handles[0],mid=ring.points[24];
      const direction=id==='space-moon'?180:m.theta+180;close((mid.x-knob.x)/21,Math.cos(direction*rad));close((knob.y-mid.y)/21,Math.sin(direction*rad));
    }
  }
  assert.equal(goals.size,3);
});
test('太陽の真東・真西・季節の切替と星座の具体例',()=>{
  close(space.sun(6,'spring').position.e,1);close(space.sun(6,'spring').position.s,0);close(space.sun(6,'spring').position.u,0);close(space.sun(18,'spring').position.e,-1);
  assert.ok(space.sun(5,'summer').position.s<0);assert.ok(space.sun(8,'winter').position.s>0);
  for(const [season,hour,next] of [['summer',5,12],['summer',19,12],['spring',10,10]]) {const s=boards.get('space-sun').scene;s.options.season=season;s.elements[0].hour=hour;assert.equal(scene.setOption(s,'season','winter').elements[0].hour,next);}
  assert.deepEqual(['evening','midnight','dawn'].map(t=>space.stars(6,t).southText),['しし座','さそり座','ペガスス座']);assert.equal(space.stars(7,'midnight').southText,'さそり座とペガスス座のあいだ');
  for(const [month,name] of [[3,'しし座'],[9,'ペガスス座'],[12,'オリオン座']])assert.equal(space.stars(month,'midnight').southText,name);
  for(let n=1;n<6;n++){close(space.venus(n).litFraction,space.venus(12-n).litFraction);if(n<5)assert.ok(space.venus(n).distance<space.venus(n+1).distance);}
});
for(const id of ids)test(id+': 不正値・不足・重複・未知の切替を修復しない',()=>{
  const base=boards.get(id).scene,field=id==='space-sun'?'hour':id==='space-stars'?'month':'position';
  const bad=s=>{const r=scene.trace(s);assert.equal(r.notes[0],'この図は表示できません');assert.ok(r.notes[1]);assert.deepEqual(scene.handles(s),[]);assert.deepEqual(boards.readout(id,r.measures,s),[]);};
  for(const value of ['12',.5,NaN,Infinity,-Infinity,null,undefined,-1,100]){const s=structuredClone(base);s.elements[0][field]=value;bad(s);assert.equal(space[id==='space-stars'?'stars':id.slice(6)](value,id==='space-sun'?'spring':'midnight'),null);}
  for(const elements of [null,undefined,[],[null],[...base.elements,...base.elements],[{...base.elements[0],id:'bad'}]])bad({...base,elements});
  for(const options of [null,[],{},1,'spring',{unknown:0}])bad({...base,options});
  if(base.options)for(const value of [null,NaN,1,[],{},'rainy','noon','__proto__']){const key=Object.keys(base.options)[0];bad({...base,options:{[key]:value}});assert.equal(scene.setOption(base,key,value),base);}
  for(const value of id==='space-stars'?[0,13]:id==='space-sun'?[5,19]:id==='space-moon'?[8]:[12]){const s=structuredClone(base);s.elements[0][field]=value;bad(s);}
  if(id==='space-sun')for(const hour of [7,17])bad({...base,options:{season:'winter'},elements:[{id:'sun',type:'sun',hour}]});
});
for(const id of ids)test(id+': 全配置の最近傍・巨大座標・キーの隣と一周',()=>{
  for(const s of variants(id)){
    const p=scene.trace(s).matter,h=p.handles[0],current=p.positions.findIndex(v=>v.value===s.elements[0][h.handle]);
    for(const [key,d] of [['ArrowRight',1],['ArrowLeft',-1]]){const i=id==='space-sun'?Math.max(0,Math.min(p.positions.length-1,current+d)):(current+d+p.positions.length)%p.positions.length;assert.equal(scene.stepHandle(s,h.elementId,h.handle,key).elements[0][h.handle],p.positions[i].value);}
    for(const target of [...p.positions.map(v=>({x:v.x+.1,y:v.y+.1})),{x:1e300,y:-1e300},{x:-1e300,y:1e300}]){
      const scale=Math.max(1,Math.abs(target.x),Math.abs(target.y)),score=v=>(v.x*v.x+v.y*v.y)/scale-2*(v.x*target.x/scale+v.y*target.y/scale);
      const moved=scene.moveElement(s,h.elementId,h.handle,target),chosen=p.positions.find(v=>v.value===moved.elements[0][h.handle]);close(score(chosen),Math.min(...p.positions.map(score)),1e-6);
    }
    assert.equal(scene.moveElement(s,h.elementId,h.handle,{x:NaN,y:0}),s);assert.equal(scene.stepHandle(s,h.elementId,h.handle,'ArrowUp'),s);
  }
});
for(const width of [279,335,419,420,424,599,700,1100])for(const id of ids)test(id+': '+width+'px 全配置の文字・図・draw',()=>{
  for(const s of variants(id)){
    const r=scene.trace(s,{widthPx:width}),p=r.matter,size=view.sizes(width);size.boardHeight=p.boardHeight;
    const data=boardView.labelData(boards.get(id),r,size),places=view.placeLabels(data.labels,data.obstacles,size,boardView.lineData(s,r));
    assert.deepEqual(places.filter(v=>v.hidden).map(v=>v.id),[],id+'/'+width+'/'+JSON.stringify(s));
    for(const step of scripts.BOARDS[id])for(const token of step.draw)assert.ok(explain.resolve(token,s,r,scene.handles(s)).items.length,token);
    if(width<420&&['space-moon','space-venus'].includes(id)){const f=p.rectangles[0];assert.ok(f.y>p.origin.y+p.radius);}
    for(const mark of r.marks)for(const unit of mark.text.match(/\d+(?:\.\d+)? ?(?:°|時|月)/g)||[])assert.ok(mark.lines.some(l=>l.includes(unit)),unit);
  }
});
