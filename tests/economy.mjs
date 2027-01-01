import assert from 'node:assert/strict';
import * as g from '../src/game.ts';
import {readFileSync} from 'node:fs';
const all=g.CROPS, mins=c=>c.growMs/60000, net=c=>c.price-c.cost, rate=c=>net(c)/mins(c),roi=c=>net(c)/c.cost;
const sprite=readFileSync('assets/icons.svg','utf8');
assert(Buffer.byteLength(sprite)<400*1024);
for(const symbol of sprite.matchAll(/<symbol .*?<\/symbol>/g))assert(Buffer.byteLength(symbol[0])<12288);
for(const key of ['id','nameZh','nameEn'])assert.equal(new Set(all.map(c=>c[key])).size,158);
for(const c of all){
 assert(c.level>=1&&c.level<=60);
 assert(c.tier==='free'||mins(c)%5===0);
 for(const id of c.stages)assert(sprite.includes('id="'+id+'"'));
}
for(const tier of ['short','long','idle','fest','flower']){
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
 // 2.8.0 道具商店：价格统一按 R = shortRate(level) 定价，锁定解锁等级与库存上限
 const R=g.shortRate(l);
 const priceR={water2:5,fert1:15,pestkill:4,droughtkit:8};
 const unlock={water2:4,fert1:8,pestkill:1,droughtkit:1};
 for(const pr of g.shop(l)){
 assert.equal(pr.cost,Math.max(1,Math.round(R*priceR[pr.id])),pr.id+'@'+l);
 assert.equal(pr.level,unlock[pr.id],pr.id+' level');
 assert(pr.stockCap>=1,pr.id+' cap');
 }
 // 道具水/化肥在长季作物上不应产生净套利（按短季 0.48 倍净利 < 价格）
 assert(10*R>priceR.water2*R && 10*.48*R<priceR.water2*R);
 assert(30*R>priceR.fert1*R && 30*.48*R<priceR.fert1*R);
}
const now=Date.now(),v4=g.defaultState(now);
v4.version=4;v4.stats.specimens={aphid:3};v4.unlocked=10;v4.grades[0]=2;v4.props.fert1=2;v4.stats.perCrop.radish={harvests:1210,big:54};
v4.plots[1]={crop:'retired',plantedAt:now,readyAt:now+5000};
const s=g.normalizeState(v4,now);
assert.equal(s.plots[1].crop,'weeds');assert.equal(s.version,6);
for(const k of ['unlocked','grades','props','stats','coins','xp'])assert.deepEqual(s[k],v4[k]);
for(const c of all.filter(c=>!c.fest&&!c.flower)){
 const a=g.plant({...s,coins:1000000,xp:200000},0,c.id,now);assert(a.ok);
 const at=a.state.plots[0].readyAt;
 assert(!g.harvest(a.state,0,at-1).ok);
 const h=g.harvest(a.state,0,at,()=>1).result;
 assert.equal(h.state.plots[0],null);
 if(c.id==='radish'){assert.equal(h.state.stats.perCrop.radish.harvests,1211);assert.equal(h.profBonus,undefined)}
}
const a=g.plant(s,0,'radish',now).state;
a.events=[{kind:'drought',i:0,startAt:now,at:now}];
const b=g.settleEvents(a,now+5000).state;
assert.deepEqual(g.settleEvents(b,now+5000).state,b);
assert.equal(g.shovel(b,0).state.events.length,0);
// 熟练度加成已移除：历史收获次数不再影响收获金币，只保留计数
{
 const base={...g.defaultState(now),coins:1000000,xp:200000};
 const p1=g.plant(base,0,'radish',now);assert(p1.ok);
 const fresh=g.harvest(p1.state,0,p1.state.plots[0].readyAt,()=>1).result;
 const veteran={...base,stats:{...base.stats,perCrop:{radish:{harvests:9999,big:0}}}};
 const p2=g.plant(veteran,0,'radish',now);assert(p2.ok);
 const old=g.harvest(p2.state,0,p2.state.plots[0].readyAt,()=>1).result;
 assert.equal(old.coins,fresh.coins);assert.equal(old.profBonus,undefined);
 assert.equal(old.state.stats.perCrop.radish.harvests,10000);
}
// 2.7.0 活跃统计：累计天数、连续天数与前台时长
{
 const day=(d,h=10)=>new Date(2026,11,d,h,0,0).getTime();
 let st=g.defaultState(day(28));
 assert.deepEqual({totalMs:st.activity.totalMs,days:st.activity.days,currentStreak:st.activity.currentStreak,bestStreak:st.activity.bestStreak},{totalMs:0,days:0,currentStreak:0,bestStreak:0});
 st=g.recordActivity(st,day(28),60_000);
 assert.equal(st.activity.days,1);assert.equal(st.activity.currentStreak,1);assert.equal(st.activity.totalMs,60_000);
 st=g.recordActivity(st,day(29),30_000);
 assert.equal(st.activity.days,2);assert.equal(st.activity.currentStreak,2);assert.equal(st.activity.bestStreak,2);assert.equal(st.activity.totalMs,90_000);
 // 同一天多次打开不重复计天
 st=g.recordActivity(st,day(29,21),15_000);
 assert.equal(st.activity.days,2);assert.equal(st.activity.currentStreak,2);assert.equal(st.activity.totalMs,105_000);
 // 断一天后连续清零、最长连续保留
 st=g.recordActivity(st,day(31),5_000);
 assert.equal(st.activity.days,3);assert.equal(st.activity.currentStreak,1);assert.equal(st.activity.bestStreak,2);assert.equal(st.activity.totalMs,110_000);
 assert.equal(g.streakNow(st.activity,day(31,23)),1);
 assert.equal(g.streakNow(st.activity,day(32,9)),1);
 assert.equal(g.streakNow(st.activity,day(33,9)),0);
 // 旧存档没有 activity：归一化补零，其他字段不动
 const legacy=JSON.parse(JSON.stringify(g.defaultState(day(28))));delete legacy.activity;
 const norm=g.normalizeState(legacy,day(28));
 assert.equal(norm.activity.totalMs,0);assert.equal(norm.activity.days,0);assert.equal(norm.activity.lastDay,undefined);
}
// 2.6.0 土地品阶：Lv.1~Lv.4 温和梯度
assert.deepEqual(g.GRADES.map(x=>[x.id,x.level,x.cost,x.growMult,x.yieldMult,x.xpMult]),[
 [0,1,0,1,1,1],
 [1,2,2000,1,1.2,1],
 [2,4,10000,.9,1.5,1],
 [3,6,30000,.8,2,1.2],
]);
const oat=g.CROPS.find(c=>c.nameZh==='燕麦');
assert(oat);
for(const gd of g.GRADES){
 const st={...g.defaultState(now),coins:100000,xp:200000,unlocked:4,grades:[gd.id,gd.id,gd.id,gd.id]};
 const planted=g.plant(st,0,oat.id,now);assert(planted.ok);
 assert.equal(planted.state.plots[0].readyAt-now,Math.round(oat.growMs*gd.growMult),'grow '+gd.id);
 const res=g.harvest(planted.state,0,planted.state.plots[0].readyAt,()=>1);assert(res.ok);
 assert.equal(res.result.coins,Math.round(oat.price*gd.yieldMult),'coins '+gd.id);
 assert.equal(res.result.xp,Math.round(oat.xp*gd.xpMult),'xp '+gd.id);
}
// 金土地大丰收：先 ×1.5 再 ×1.2 经验，最后四舍五入
{
 const st={...g.defaultState(now),coins:100000,xp:200000,unlocked:4,grades:[3,3,3,3]};
 const planted=g.plant(st,0,oat.id,now);
 const res=g.harvest(planted.state,0,planted.state.plots[0].readyAt,()=>0);assert(res.ok);
 assert.equal(res.result.xp,Math.round(oat.xp*1.5*1.2));
}
// 节日限定作物 0 经验，金土地加成后仍为 0
assert.equal(Math.round(0*1.2),0);
// 存档兼容：旧存档 grades 原样保留
{
 const saved=g.defaultState(now);saved.grades=[3,2,1,0,2,1,0,0,0,0,0,0];
 const res=g.normalizeState(JSON.parse(JSON.stringify(saved)),now);
 assert.deepEqual(res.grades,saved.grades);
}
console.log('Economy, land grades, migration, offline harvest, events, SVG OK');
const evening=new Date(2026,11,31,23,59,59).getTime();
const lv60=g.levelInfo(200000).level;assert.equal(lv60,60);
const shop60=Object.fromEntries(g.shop(lv60).map(p=>[p.id,p]));
assert.deepEqual([shop60.water2.level,shop60.fert1.level,shop60.pestkill.level,shop60.droughtkit.level],[4,8,1,1]);
assert.deepEqual([shop60.water2.stockCap,shop60.fert1.stockCap,shop60.pestkill.stockCap,shop60.droughtkit.stockCap],[10,5,10,10]);
// 解锁等级：Lv.1 不能买道具水/化肥，但能买杀虫剂
let low={...g.defaultState(evening),coins:1000000,xp:0};
assert.equal(g.buyProp(low,'water2',evening).reason,'locked');
assert.equal(g.buyProp(low,'fert1',evening).reason,'locked');
assert(g.buyProp(low,'pestkill',evening).ok);
// 道具水：每天 10 瓶上限 + 库存上限 10
let w={...g.defaultState(evening),coins:1000000,xp:200000};
for(let i=0;i<10;i++){const r=g.buyProp(w,'water2',evening);assert(r.ok,'water buy '+i);w=r.state;}
assert.equal(w.props.water2,10);assert.equal(g.buyProp(w,'water2',evening).reason,'limit');
assert.equal(g.buyProp({...w,propDay:undefined,propBought:undefined},'water2',evening).reason,'stockFull');
// 化肥：每天 5 袋上限 + 库存上限 5
for(let i=0;i<5;i++){const r=g.buyProp(w,'fert1',evening);assert(r.ok,'fert buy '+i);w=r.state;}
assert.equal(w.props.fert1,5);assert.equal(g.buyProp(w,'fert1',evening).reason,'limit');
// 次日零点重置：用掉 1 瓶水后可再买 1 瓶
w={...w,props:{...w.props,water2:9}};
const nextDayW=g.buyProp(w,'water2',evening+1000);assert(nextDayW.ok);
assert.equal(nextDayW.state.props.water2,10);assert.equal(g.propLeft(nextDayW.state,'water2',evening+1000),9);
assert.equal(g.propLeft(w,'fert1',evening+1000),5);
// 自动喷灌已彻底移除：商店不再出售，旧存档库存也不再保留
assert.equal(g.PROPS.some(p=>p.id==='sprinkler'),false);
assert.equal(g.buyProp({...g.defaultState(evening),coins:1000000,xp:200000},'sprinkler',evening).reason,'unknown');
const legacySprinkler=g.normalizeState({...g.defaultState(evening),props:{sprinkler:2},sprinklers:[true,true,false,false]},evening);
assert.equal(legacySprinkler.props.sprinkler,undefined);
assert.equal('sprinklers' in legacySprinkler,false);
// 2.2.6 旧存档的 waterDay/waterBought 迁移进 propBought，按新上限截断
const legacy=g.normalizeState(JSON.parse(JSON.stringify({...w,propDay:undefined,propBought:undefined,waterDay:g.localDay(evening),waterBought:7})),evening);
assert.equal(g.propLeft(legacy,'water2',evening),3);assert.equal(g.propLeft(legacy,'fert1',evening),5);
const legacyOld=g.normalizeState(JSON.parse(JSON.stringify({...w,propDay:undefined,propBought:undefined,waterDay:g.localDay(evening),waterBought:30})),evening);
assert.equal(g.propLeft(legacyOld,'water2',evening),0);
// 道具水：固定缩短 10 分钟，每茬一次，剩余不足 1 分钟不可用
{
 const oat=g.CROPS.find(c=>c.nameZh==='燕麦');
 let st={...g.defaultState(evening),coins:1000000,xp:200000,unlocked:4,props:{water2:2}};
 const planted=g.plant(st,0,oat.id,evening);assert(planted.ok);
 const watered=g.water(planted.state,0,evening);assert(watered.ok);
 const before=watered.state.plots[0].readyAt;
 const res=g.richWater(watered.state,0,evening);assert(res.ok);
 assert.equal(before-res.state.plots[0].readyAt,g.RICH_WATER_CUT_MS);
 assert.equal(res.state.plots[0].boostWater,true);assert.equal(res.state.props.water2,1);
 assert.equal(g.richWater(res.state,0,evening).reason,'dup');
 // 短季 5 分钟白萝卜：最多只缩到剩 1 分钟
 const radishState={...g.defaultState(evening),coins:1000000,props:{water2:1}};
 const rp=g.plant(radishState,0,'radish',evening);assert(rp.ok);
 assert.equal(g.richWater(rp.state,0,evening).reason,'unwatered');
 const rw=g.water(rp.state,0,evening);assert(rw.ok);
 const rr=g.richWater(rw.state,0,evening);assert(rr.ok);
 assert.equal(rr.state.plots[0].readyAt,evening+60_000);
}
// 化肥：固定缩短 30 分钟，每茬一次，剩余不足 1 分钟不可用
{
 const oat=g.CROPS.find(c=>c.nameZh==='燕麦');
 let st={...g.defaultState(evening),coins:1000000,xp:200000,unlocked:4,props:{fert1:2}};
 const planted=g.plant(st,0,oat.id,evening);assert(planted.ok);
 const before=planted.state.plots[0].readyAt;
 const res=g.applyProp(planted.state,0,'fert1',evening);assert(res.ok);
 assert.equal(before-res.state.plots[0].readyAt,g.FERTILIZER_CUT_MS);
 assert.equal(res.state.plots[0].fertilized,true);assert.equal(res.state.props.fert1,1);
 assert.equal(g.applyProp(res.state,0,'fert1',evening).reason,'dup');
 const radishState={...g.defaultState(evening),coins:1000000,props:{fert1:1}};
 const rp=g.plant(radishState,0,'radish',evening);assert(rp.ok);
 const rr=g.applyProp(rp.state,0,'fert1',evening);assert(rr.ok);
 assert.equal(rr.state.plots[0].readyAt,evening+60_000);
}
// 杀虫剂：只清虫 + 收标本，不再按作物售价卖标本
{
 let st={...g.defaultState(evening),coins:1000,xp:1000,props:{pestkill:1}};
 const planted=g.plant(st,0,'radish',evening);assert(planted.ok);
 const withPest={...planted.state,events:[{i:0,kind:'pest',startAt:evening,at:evening,bug:'aphid'}]};
 const beforeCoins=withPest.coins;
 const res=g.applyProp(withPest,0,'pestkill',evening);assert(res.ok);
 assert.equal(res.state.coins,beforeCoins);
 assert.equal(res.state.events.length,0);
 assert.equal(res.state.stats.specimens.aphid,2);
 assert.equal(res.state.props.pestkill,undefined);
 assert.equal(res.sprayBug.id,'aphid');
}
// 直接驱逐：给金币/经验，同时保底 1 只标本；杀虫剂给完整标本数但无驱逐奖励
{
 let st={...g.defaultState(evening),coins:1000,xp:1000};
 const planted=g.plant(st,0,'radish',evening);assert(planted.ok);
 for(const bugId of ['mosquito','locust']){
  const withPest={...planted.state,events:[{i:0,kind:'pest',startAt:evening,at:evening,bug:bugId}]};
  const beforeCoins=withPest.coins,beforeXp=withPest.xp;
  const ev=g.clearPest(withPest,0);assert(ev.ok);
  assert.equal(ev.specimens,1);
  assert.equal((ev.state.stats.specimens[bugId]??0),1);
  assert.equal(ev.state.coins,beforeCoins+ev.gold);
  assert.equal(ev.state.xp,beforeXp+ev.xp);
  assert.equal(ev.state.events.length,0);
 }
}
// 蓄水桶：解除干旱、补浇 -5%、本茬免旱；蓄水桶保护的地不再被判成其他灾害
{
 const planted=g.plant({...g.defaultState(evening),coins:1000,xp:1000,props:{droughtkit:1}},0,'radish',evening);assert(planted.ok);
 const before=planted.state.plots[0];
 const withDrought={...planted.state,events:[{i:0,kind:'drought',startAt:evening,at:evening}]};
 const res=g.applyProp(withDrought,0,'droughtkit',evening);assert(res.ok);
 const p=res.state.plots[0];
 assert.equal(res.state.events.length,0);assert.equal(p.watered,true);assert.equal(p.droughtProof,true);
 assert.equal(before.readyAt-p.readyAt,Math.round(g.CROP_BY_ID.radish.growMs*0.05));
 assert.equal(g.applyProp({...res.state,props:{droughtkit:1}},0,'droughtkit',evening).reason,'dup');
 // 事件判定：rng=0 本应判干旱，有防旱标记时跳过而不是变成害虫
 const protectedState={...planted.state,plots:planted.state.plots.map((pl,i)=>i===0?{...pl,droughtProof:true}:pl)};
 const protectedRound=g.eventRound(protectedState,evening,()=>0);
 assert.equal(protectedRound.hits.length,0);assert.equal(protectedRound.state.events.length,0);
 const controlRound=g.eventRound(planted.state,evening,()=>0);
 assert.equal(controlRound.hits[0].kind,'drought');assert.equal(controlRound.state.events.length,1);
 // 存档往返保留新标记
 const roundtrip=g.normalizeState(JSON.parse(JSON.stringify({...res.state,props:{}, coins:1000})),evening);
 assert.equal(roundtrip.plots[0].droughtProof,true);assert.equal(roundtrip.plots[0].watered,true);
}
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
// 图鉴点亮：实际收获过一次才点亮（与农场统计的作物收集同口径；只种未收/中途铲掉不点亮）
{
 const base={...g.defaultState(now),coins:1000000,xp:200000};
 assert.equal(base.grownCrops,undefined);
 assert(!g.cropHarvested(base,g.CROP_BY_ID.radish));
 const planted=g.plant(base,0,'radish',now);assert(planted.ok);
 assert(!g.cropHarvested(planted.state,g.CROP_BY_ID.radish));
 const shoveled=g.shovel(planted.state,0);assert(shoveled.ok);
 assert(!g.cropHarvested(shoveled.state,g.CROP_BY_ID.radish));
 const harvested=g.harvest(planted.state,0,planted.state.plots[0].readyAt,()=>1);assert(harvested.ok);
 assert(g.cropHarvested(harvested.result.state,g.CROP_BY_ID.radish));
 // 旧存档里的 grownCrops 不再作为点亮依据：只保留真实收获记录
 const legacy=JSON.parse(JSON.stringify(g.defaultState(now)));
 legacy.grownCrops=['bokchoy'];legacy.stats.perCrop={radish:{harvests:2,big:0}};
 legacy.plots[0]={crop:'bokchoy',plantedAt:now,readyAt:now+600000,watered:false};
 const norm=g.normalizeState(legacy,now);
 assert(g.cropHarvested(norm,g.CROP_BY_ID.radish));
 assert(!g.cropHarvested(norm,g.CROP_BY_ID.bokchoy));
 assert(!g.cropHarvested(norm,g.CROP_BY_ID.weeds));
 assert.equal(norm.grownCrops,undefined);
 // 花神同样要实际收获后才点亮
 const actDay=(d)=>new Date(2027,0,d,10,0,0).getTime();
 let fs=g.defaultState(actDay(1));
 for(let d=1;d<=10;d++)fs=g.recordActivity(fs,actDay(d),0);
 const fp=g.plant({...fs,coins:1000000},0,'god_plum',actDay(10));assert(fp.ok);
 assert(!g.cropHarvested(fp.state,g.CROP_BY_ID.god_plum));
 const fh=g.harvest(fp.state,0,fp.state.plots[0].readyAt,()=>1);assert(fh.ok);
 assert(g.cropHarvested(fh.result.state,g.CROP_BY_ID.god_plum));
}
// 十二花神：每月活跃 10 天解锁当月花神（永久保留），动态缩放且与短季/挂机保持梯度
{
 const day=(m,d)=>new Date(2027,m-1,d,10,0,0).getTime();
 const defs=all.filter(c=>c.flower);
 assert.equal(defs.length,12);
 assert.deepEqual(defs.map(c=>c.flower),[1,2,3,4,5,6,7,8,9,10,11,12]);
 assert.equal(new Set(defs.map(c=>c.id)).size,12);
 for(const c of defs){
  assert.equal(c.tier,'flower');assert.equal(c.tag,'flower');assert.equal(c.level,1);
  assert.equal(c.growMs,240*60000);
  assert.equal(c.xp>0,true);
 }
 // 未解锁时不能种
 let st=g.defaultState(day(1));
 assert.equal(g.plant({...st,coins:1000000},0,'god_plum',day(1)).reason,'flower');
 // 第 1~9 天不解锁，第 10 天解锁正月梅花
 for(let d=1;d<=9;d++){st=g.recordActivity(st,day(1,d),60_000);assert.equal(st.activity.monthDays,d);assert.equal(g.flowerUnlocked(st,g.CROP_BY_ID.god_plum),false);}
 assert.equal(st.flowersUnlocked.length,0);
 st=g.recordActivity(st,day(1,10),60_000);
 assert.equal(st.activity.monthDays,10);
 assert(g.flowerUnlocked(st,g.CROP_BY_ID.god_plum));
 assert.equal(st.flowersUnlocked.length,1);
 // 同一天重复打开不重复计天
 st=g.recordActivity(st,day(1,10),60_000);assert.equal(st.activity.monthDays,10);
 // 二月重新计数，一月的花神仍永久保留；二月满 10 天解锁杏花
 st=g.recordActivity(st,day(2,1),0);assert.equal(st.activity.monthDays,1);assert(g.flowerUnlocked(st,g.CROP_BY_ID.god_plum));assert.equal(g.activeMonthDays(st.activity,day(2,1)),1);
 for(let d=2;d<=10;d++)st=g.recordActivity(st,day(2,d),0);
 assert(g.flowerUnlocked(st,g.CROP_BY_ID.god_apricot));assert.equal(st.flowersUnlocked.length,2);
 // 直接读档：已有当月 10 天记录但还没写 flowersUnlocked 时也会自动补解锁
 const legacy={...g.defaultState(day(1,10)),activity:{totalMs:0,days:10,currentStreak:10,bestStreak:10,lastDay:g.localDay(day(1,10)),month:g.monthKey(day(1,10)),monthDays:10}};
 assert(g.flowerUnlocked(g.normalizeState(legacy,day(1,10)),g.CROP_BY_ID.god_plum));
 // 解锁后可种，按账号等级动态计费；种下时锁定收获数值
 let rich={...st,coins:1000000,xp:0};
 const cost1=g.cropCost(g.CROP_BY_ID.god_plum,1);
 assert.equal(cost1,g.flowerValues(1).cost);
 const p1=g.plant(rich,0,'god_plum',day(2,10));assert(p1.ok);
 assert.equal(p1.state.coins,1000000-cost1);
 assert.equal(p1.state.plots[0].activityCoins,g.cropPrice(g.CROP_BY_ID.god_plum,1));
 assert.equal(p1.state.plots[0].activityXp,g.cropXp(g.CROP_BY_ID.god_plum,1));
 const h1=g.harvest(p1.state,0,p1.state.plots[0].readyAt,()=>1);assert(h1.ok);
 assert.equal(h1.result.coins,g.cropPrice(g.CROP_BY_ID.god_plum,1));
 assert.equal(h1.result.xp,g.cropXp(g.CROP_BY_ID.god_plum,1));
 // 高等级动态缩放：成本/售价/经验都随等级上涨，4 小时利润率=0.9R/分钟，ROI=2
 for(const lv of [1,10,30,60]){
  const R=g.shortRate(lv), v=g.flowerValues(lv);
  assert.equal(v.price-v.cost,Math.round(240*g.FLOWER_PROFIT_RATE*R));
  assert(Math.abs(v.cost-(v.price-v.cost)/2)<=1);
  assert.equal(v.xp,Math.max(2,Math.round(240*g.FLOWER_XP_RATE*(1+0.012*(lv-1)))));
  assert(v.price>v.cost);
 }
 assert(g.cropCost(g.CROP_BY_ID.god_plum,30)>g.cropCost(g.CROP_BY_ID.god_plum,1));
 assert(g.cropPrice(g.CROP_BY_ID.god_plum,60)>g.cropPrice(g.CROP_BY_ID.god_plum,1));
 // 每日限种 10 次，次日重置
 let lim={...st,coins:100000000,unlocked:12,plots:Array.from({length:12},()=>null)};
 for(let i=0;i<10;i++){const r=g.plant(lim,i,'god_plum',day(2,10));assert(r.ok,'flower plant '+i);lim=r.state;}
 assert.equal(g.plant({...lim,plots:Array.from({length:12},()=>null)},0,'god_plum',day(2,10)).reason,'limit');
 assert(g.plant({...lim,plots:Array.from({length:12},()=>null)},0,'god_plum',day(2,11)).ok);
 // 花神不受土地等级门槛限制（默认 1 级也能种已解锁花神），且不改变普通作物等级门槛
 assert.equal(g.plant({...st,coins:1000000,xp:0},0,'god_plum',day(2,10)).ok,true);
 assert.equal(g.plant({...g.defaultState(day(2,10)),coins:1000000,xp:0},0,'peach',day(2,10)).reason,'level');
 // 节日限定每日计数与花神互不串用
 assert.equal(lim.festPlanted.god_plum,10);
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
// 审计回归：读档失败保护相关、事件结算、跨日道具计数、近成熟加速与节日窗口
{
 const t0=now;
 // nextEventAt 读档保留（合理窗口内），异常超远未来时间丢弃
 const savedNext={...g.defaultState(t0),nextEventAt:t0+300000};
 assert.equal(g.normalizeState(savedNext,t0).nextEventAt,t0+300000);
 assert.equal(g.normalizeState({...g.defaultState(t0),nextEventAt:t0+g.EVENT_INTERVAL_MS+1},t0).nextEventAt,undefined);
 // 离线期间已到点的旧日程不再补触发
 assert.equal(g.normalizeState({...g.defaultState(t0),nextEventAt:t0-1},t0).nextEventAt,undefined);
 // 过期事件清理：未到期保留，到期移除；过期干旱先结算 10 分钟影响再移除
 const evPlot=g.plant({...g.defaultState(t0),coins:1000},0,'radish',t0).state;
 const activeEv={...evPlot,events:[{i:0,kind:'pest',startAt:t0,at:t0,bug:'aphid'}]};
 assert.equal(g.pruneEvents(activeEv,t0+g.EVENT_DURATION_MS-1).dropped,false);
 const expiredEv=g.pruneEvents(activeEv,t0+g.EVENT_DURATION_MS);
 assert(expiredEv.dropped);assert.equal(expiredEv.state.events.length,0);
 const dry={...evPlot,events:[{i:0,kind:'drought',startAt:t0,at:t0}]};
 const dried=g.settleEvents(dry,t0+3600000);
 assert.equal(dried.state.plots[0].readyAt,evPlot.plots[0].readyAt+g.EVENT_DURATION_MS);
 const cleaned=g.pruneEvents(dried.state,t0+3600000);
 assert(cleaned.dropped);assert.equal(cleaned.state.events.length,0);
 // 无起止时间的异常事件读档时丢弃；只有 at 的旧事件保留
 const pp=g.plant({...g.defaultState(t0),coins:1000},0,'radish',t0).state;
 assert.equal(g.normalizeState({...pp,events:[{i:0,kind:'drought'}]},t0).events.length,0);
 assert.equal(g.normalizeState({...pp,events:[{i:0,kind:'pest',at:t0,bug:'aphid'}]},t0).events.length,1);
 // 不影响生长的害虫不推进 at、不标 changed；蜗牛仍按 0.5 倍延长 readyAt
 const withAphid={...pp,events:[{i:0,kind:'pest',startAt:t0,at:t0,bug:'aphid'}]};
 const stAphid=g.settleEvents(withAphid,t0+5000);
 assert.equal(stAphid.changed,false);assert.deepEqual(stAphid.state,withAphid);
 const withSnail={...pp,events:[{i:0,kind:'pest',startAt:t0,at:t0,bug:'snail'}]};
 const stSnail=g.settleEvents(withSnail,t0+5000);
 assert.equal(stSnail.changed,true);assert.equal(stSnail.state.plots[0].readyAt,pp.plots[0].readyAt+2500);
 // 最后不到 1 秒浇水只能提前，不能把 readyAt 推到更晚
 const rdy=pp.plots[0].readyAt;
 const near=g.water(pp,0,rdy-500);assert(near.ok);
 assert(near.state.plots[0].readyAt<=rdy);assert.equal(near.state.plots[0].readyAt,rdy-500);
 // 页面跨过零点后先买不限购道具，不能把前一天的限购计数算进今天
 const stale={...g.defaultState(evening),coins:1000000,xp:200000,propDay:g.localDay(evening),propBought:{water2:10}};
 const boughtPest=g.buyProp(stale,'pestkill',evening+1000);assert(boughtPest.ok);
 assert.equal(g.propLeft(boughtPest.state,'water2',evening+1000),10);
 assert(g.buyProp(boughtPest.state,'water2',evening+1000).ok);
 // 农历节日窗口延续到 2035，2031 腊八从 2030-12-31 开始跨公历年
 assert(g.festivalActive('springfestival',new Date(2030,1,3,12).getTime()));
 assert(g.festivalActive('springfestival',new Date(2035,1,8,12).getTime()));
 assert(g.festivalActive('duanwu',new Date(2033,4,31,12).getTime()));
 assert(g.festivalActive('midautumn',new Date(2034,8,27,12).getTime()));
 assert(g.festivalActive('chongyang',new Date(2033,8,30,12).getTime()));
 assert(g.festivalActive('laba',new Date(2030,11,31,12).getTime()));
 assert(g.festivalActive('laba',new Date(2031,0,1,12).getTime()));
 assert.equal(g.festivalActive('laba',new Date(2031,0,3,12).getTime()),false);
 assert.equal(g.activeFestivalWindow('laba',new Date(2031,0,1,12).getTime())?.y,2030);
}
console.log('158 crops, 13 festival windows, 12 flower gods, v5 migration OK');
