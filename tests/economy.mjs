import assert from 'node:assert/strict';
import * as g from '../src/game.ts';
import {readFileSync} from 'node:fs';
const all=g.CROPS, mins=c=>c.growMs/60000, net=c=>c.price-c.cost, rate=c=>net(c)/mins(c),roi=c=>net(c)/c.cost;
const sprite=readFileSync('assets/icons.svg','utf8');
assert(Buffer.byteLength(sprite)<400*1024);
for(const symbol of sprite.matchAll(/<symbol .*?<\/symbol>/g))assert(Buffer.byteLength(symbol[0])<12288);
for(const key of ['id','nameZh','nameEn'])assert.equal(new Set(all.map(c=>c[key])).size,146);
for(const c of all){
 assert(c.level>=1&&c.level<=60);
 assert(c.tier==='free'||mins(c)%5===0);
 for(const id of c.stages)assert(sprite.includes('id="'+id+'"'));
}
for(const tier of ['short','long','idle','fest']){
 const prices=all.filter(c=>c.tier===tier).map(roi);
 console.log(tier,prices.length,Math.min(...prices),Math.max(...prices));
 assert(Math.max(...prices)/Math.min(...prices)<1.2);
}
let prev=0,prevLong=0,prevIdle=0;
for(let l=1;l<=60;l++){
 const rows=all.filter(c=>c.level===l),short=rows.find(c=>c.tier==='short'),long=rows.find(c=>c.tier==='long');
 assert(rate(short)>prev && rate(long)>prevLong);
 prev=rate(short);prevLong=rate(long);
 assert(roi(long)/roi(short)>=1.8 && roi(short)/mins(short)>=3*roi(long)/mins(long),String(l));
 assert(net(long)>net(short));
 for(const c of rows.filter(c=>c.tier==='idle')){
 assert(rate(c)>prevIdle&&rate(c)/prev>=.55&&rate(c)/prev<=.65&&rate(c)>prevLong);
 prevIdle=rate(c);
 }
 for(const pr of g.shop(l)){
 if(pr.id==="sprinkler"){assert.equal(pr.cost,100000);continue}
 if(pr.id==="water2")assert.equal(pr.cost,1);
 assert(pr.cost<10*prev);
 const value={fert1:Math.min(60,mins(short)-1)*prev,water2:net(short)*.1,pestkill:Math.round(short.price*.1),droughtkit:prev*5,sprinkler:net(short)*.05*40};
 assert(pr.cost<value[pr.id],pr.id+l);
 }
}
const now=Date.now(),v4=g.defaultState(now);
v4.version=4;v4.stats.specimens={aphid:3};v4.unlocked=10;v4.grades[0]=2;v4.props.fert1=2;v4.stats.perCrop.radish={harvests:1210,big:54};
v4.plots[1]={crop:'retired',plantedAt:now,readyAt:now+5000};
const s=g.normalizeState(v4,now);
assert.equal(s.plots[1].crop,'weeds');assert.equal(s.version,6);
for(const k of ['unlocked','grades','props','stats','coins','xp'])assert.deepEqual(s[k],v4[k]);
for(const c of all.filter(c=>!c.fest)){
 const a=g.plant({...s,coins:1000000,xp:70000},0,c.id,now);assert(a.ok);
 const at=a.state.plots[0].readyAt;
 assert(!g.harvest(a.state,0,at-1).ok);
 const h=g.harvest(a.state,0,at,()=>1).result;
 assert.equal(h.state.plots[0],null);
 if(c.id==='radish'){assert.equal(h.profBonus,2);assert.equal(h.state.stats.perCrop.radish.harvests,1211)}
}
const a=g.plant(s,0,'radish',now).state;
a.events=[{kind:'drought',i:0,startAt:now,at:now}];
const b=g.settleEvents(a,now+5000).state;
assert.deepEqual(g.settleEvents(b,now+5000).state,b);
assert.equal(g.shovel(b,0).state.events.length,0);
console.log('Economy, migration, offline harvest, events, SVG OK');
const evening=new Date(2026,11,31,23,59,59).getTime();
let w={...g.defaultState(evening),coins:10000};
// 道具水 / 化肥：每天各 10 个上限，各自独立计数
for(let i=0;i<10;i++)w=g.buyProp(w,'water2',evening).state;
for(let i=0;i<10;i++)w=g.buyProp(w,'fert1',evening).state;
assert.equal(w.props.water2,10);assert.equal(w.props.fert1,10);
w=g.normalizeState(JSON.parse(JSON.stringify(w)),evening);
assert.equal(w.props.water2,10);assert.equal(w.props.fert1,10);
assert.equal(g.buyProp(w,'water2',evening).reason,'limit');
assert.equal(g.buyProp(w,'fert1',evening).reason,'limit');
assert.equal(g.propLeft(w,'water2',evening),0);assert.equal(g.propLeft(w,'fert1',evening),0);
// 次日零点重置
const nextDayW=g.buyProp(w,'water2',evening+1000);
assert(nextDayW.ok);assert.equal(nextDayW.state.props.water2,11);assert.equal(g.propLeft(nextDayW.state,'water2',evening+1000),9);
assert.equal(g.propLeft(nextDayW.state,'fert1',evening+1000),10);
// 2.2.6 旧存档的 waterDay/waterBought 迁移进 propBought，按新上限截断
const legacy=g.normalizeState(JSON.parse(JSON.stringify({...w,propDay:undefined,propBought:undefined,waterDay:g.localDay(evening),waterBought:7})),evening);
assert.equal(g.propLeft(legacy,'water2',evening),3);assert.equal(g.propLeft(legacy,'fert1',evening),10);
const legacyOld=g.normalizeState(JSON.parse(JSON.stringify({...w,propDay:undefined,propBought:undefined,waterDay:g.localDay(evening),waterBought:30})),evening);
assert.equal(g.propLeft(legacyOld,'water2',evening),0);
// 节日限定作物：每种每天最多 10 次，不同作物各自计数，次日重置
const winterFest=new Date(2026,11,22,12,0,0).getTime();
const f=g.CROP_BY_ID.fx_winter;
assert.equal(g.plant(w,0,f.id,evening).reason,'season');
let fl={...g.defaultState(winterFest),coins:100000,unlocked:12};
for(let i=0;i<10;i++){const r=g.plant(fl,i,f.id,winterFest);assert(r.ok,'fest '+i);fl=r.state;}
assert.equal(g.festLeft(fl,f.id,winterFest),0);
assert.equal(g.plant(fl,10,f.id,winterFest).reason,'limit');
assert(g.plant({...fl,plots:Array.from({length:12},()=>null)},0,'radish',winterFest).ok); // 普通作物不受限
const nextDayF=g.plant({...fl,plots:Array.from({length:12},()=>null)},10,f.id,winterFest+86400000);
assert(nextDayF.ok,'next day reset');assert.equal(g.festLeft(nextDayF.state,f.id,winterFest+86400000),9);
// 节日限定种子（4 小时、100 金币）在活动窗口内可种
const rich={...w,coins:100000};
assert.equal(g.plant(rich,0,f.id,evening).reason,'season');
assert(g.plant(rich,0,f.id,winterFest).ok);
assert.equal(g.plant({...rich,coins:50},0,f.id,winterFest).reason,'coins');
for(const c of all.filter(c=>c.tier==='short'&&[1,10,20,30,40,50,60].includes(c.level)))console.log(c.level,mins(c),net(c),rate(c)*60);
assert.equal(all.filter(c=>c.tag==='free').length,1);
assert.equal(all.find(c=>c.tag==='free').nameZh,'狗尾草');
for(let level=1;level<=60;level++){
 const set=all.filter(c=>c.level===level);
 assert.deepEqual(set.filter(c=>!c.tag).map(c=>c.tier).sort(),['long','short']);
 assert.equal(set.filter(c=>c.tag==='idle').length,Number(level%5===0));
}
assert.equal(all.filter(c=>c.fest).length,13);
for(const seed of all.filter(c=>c.fest)){
 const festival=g.FESTIVALS[seed.fest], info=festival.fixed??festival.windows[0];
 const start=new Date(info.y??2026,info.m-1,info.d).getTime();
 // 限定种子 4 小时计价，起价较高，给足金币只验活动窗口。
 const fresh={...g.defaultState(start),coins:100000};
 assert.equal(g.plant(fresh,0,seed.id,start-1).reason,'season');
 const planted=g.plant(fresh,0,seed.id,start);
 assert(planted.ok,seed.nameZh);
 assert.equal(g.plant(fresh,0,seed.id,start+info.days*86400000).reason,'season');
 assert(g.harvest(planted.state,0,start+10*86400000).ok);
}
const previous=g.defaultState(now);
previous.version=5;
previous.plots[0]={crop:'x59173936',plantedAt:now,readyAt:now+1800000};
previous.plots[1]={crop:'fx_xmas',plantedAt:now,readyAt:now+64800000};
previous.stats.perCrop.x59173936={harvests:380,big:9};
const migrated=g.normalizeState(previous,now);
assert.equal(migrated.plots[0].readyAt,now+1800000);
assert.equal(migrated.plots[1].readyAt,now+64800000);
assert.equal(migrated.stats.perCrop[migrated.plots[0].crop].harvests,380);
assert(migrated.coins>previous.coins);
assert.equal(g.normalizeState(migrated,now).coins,migrated.coins);
console.log('146 crops, 13 festival windows, v5 migration OK');
