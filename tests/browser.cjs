const {chromium}=require('playwright'), assert=require('node:assert/strict');
(async()=>{
const g=await import('../src/game.ts'), now=new Date(2026,11,27,23,59,59).getTime(), s=g.defaultState(now);
s.version=4;s.xp=200000;s.coins=58000;s.unlocked=8;s.grades[0]=3;s.grades[1]=2;s.grades[2]=1;s.grades[3]=3;s.grades[5]=2;
for(let [i,c] of g.CROPS.filter(c=>!c.tag).slice(0,20).entries()){
s.stats.perCrop[c.id]={harvests:i?150-i:1050,big:5};s.stats.harvested+=s.stats.perCrop[c.id].harvests
}
s.stats.planted=427;s.stats.watered=300;s.stats.bigHarvests=100;s.stats.specimens={aphid:4,mosquito:1};
s.props={pestkill:1};
s.activity={totalMs:3*3600000+25*60000,days:12,currentStreak:4,bestStreak:7,lastDay:g.localDay(now),month:g.monthKey(now),monthDays:1};
for(let i of [1,2,3,4,6]){
const c=g.CROPS.find(c=>c.nameZh===['','白萝卜','草莓','向日葵','玉米','','苹果'][i]);
s.plots[i]={crop:c.id,plantedAt:now-600000,readyAt:i<4?now-100:now+(i===4?400000:2000000),watered:false}
}
s.events=[{i:4,kind:'pest',startAt:now,at:now,bug:'locust'},{i:6,kind:'pest',startAt:now,at:now,bug:'mosquito'}];
const b=await chromium.launch({executablePath:process.env.CHROME||await (await import('@sparticuz/chromium')).default.executablePath(),args:['--no-sandbox']});
try{
const p=await b.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(3500);
p.on('pageerror',e=>console.log(e.message));
await p.addInitScript(state=>{window.nt={context:{language:'zh',can:{}},storage:{get:async()=>state,set:async(k,v)=>{window.setCalls=(window.setCalls||0)+1;if(window.failNext>0){window.failNext--;const e=new Error('too fast');e.code='too_fast';throw e}window.saved=v}},on(){},ui:{confirm:async()=>false}}},s)
await p.clock.setFixedTime(now);
await p.goto('file://'+process.cwd()+'/dist/plugin/index.html');
await p.addStyleTag({content:':root{--nt-primary:#368455;--nt-warn:#e9a333;--nt-error:#d94d49;--nt-surface:#fffcf3;--nt-surface-container:#faf1e1;--nt-text:#282f27;--nt-text-variant:#5f655a;--nt-outline:#867968;--nt-outline-variant:#dcd7c9;--nt-surface-high:#fff;--nt-surface-low:#f7f7e9;--nt-inverse-surface:#242725;--nt-on-inverse-surface:white;--nt-on-warn:#362302;--nt-warning:#c37a29}body{background:var(--nt-surface)}#toast-stack{display:none}.plot-event{animation:none!important}'});
const act=a=>p.locator('button[data-action="'+a+'"]').first().click(),shot=async name=>{await p.waitForTimeout(320);await p.screenshot({path:'screenshots/'+name+'.png'})}
await p.waitForSelector('.plot');await p.waitForFunction(()=>window.saved?.version===6)
const badges=await p.locator('.plot-grade').allInnerTexts();assert.equal(badges.length,8);
for(const t of ['Lv.1 普通土地','Lv.2 红土地','Lv.3 黑土地','Lv.4 金土地'])assert(badges.includes(t),t);
const upGold=await p.innerText('.plot[data-plot="5"] .plot-btn.upgrade');
assert.match(upGold,/升级金土地/);assert.match(upGold,/产量\+100%/);assert.match(upGold,/时间-20%/);assert.match(upGold,/经验\+20%/);assert.match(upGold,/30000/);
const growArt=await p.locator('.plot.growing .plot-emoji .farm-art').first().evaluate(el=>({tag:el.tagName,filter:getComputedStyle(el).filter,opacity:getComputedStyle(el).opacity}));
assert.equal(growArt.tag,'IMG');assert.match(growArt.filter,/grayscale\(1\)/);assert.equal(growArt.opacity,'0.8');
assert.equal(await p.locator('.plot.mature .plot-emoji.preview').count(),0);
assert.equal(await p.locator('.plot.mature .plot-emoji .farm-art').first().evaluate(el=>getComputedStyle(el).filter),'none');
await shot('phone-farm');await p.locator('.plot.empty').first().click();await shot('phone-seeds');
assert.equal(await p.locator('.seed-card').count(),24);
await p.fill('.seed-search','水仙');assert.equal(await p.locator('.seed-card').count(),1);
const flowerSeedCard=await p.innerText('.seed-card.c-god_narcissus');
assert.match(flowerSeedCard,/十二花神/);assert.match(flowerSeedCard,/十二月水仙花/);assert.match(flowerSeedCard,/等级：活动/);assert.match(flowerSeedCard,/\d+ 小时/);assert.match(flowerSeedCard,/\+\d+ 经验/);assert.match(flowerSeedCard,/成熟可卖 \d+ 金币/);assert.match(flowerSeedCard,/本月上线 1\/10 天解锁/);assert(!/Lv\./.test(flowerSeedCard));
await p.fill('.seed-search','');assert.equal(await p.locator('.seed-card').count(),24);
await act('festival-list');assert.equal(await p.locator('.seed-card').count(),1);
assert.equal(await p.locator('.seed-card').filter({hasText:/Lv\./}).count(),0);assert.match(await p.innerText('.seed-card'),/圣诞树/);
await shot('phone-festivals');
await p.clock.setFixedTime(now+1000);
await p.waitForSelector('.festival-link:not(.flower-link)',{state:'detached'});
assert.equal(await p.locator('option[value="fest"], .seed-tag.fest').count(),0);
assert.equal(await p.inputValue('.seed-level'),'all');
await p.fill('.seed-search','圣诞树');
assert.equal(await p.locator('.seed-card').count(),0);
await p.fill('.seed-search','');
await shot('phone-offseason');
await act('flower-list');await shot('phone-flowers');
assert.equal(await p.locator('.seed-card').count(),12);
const flowerSheet=await p.innerText('.sheet');
assert.match(flowerSheet,/十二花神/);assert.match(flowerSheet,/等级：活动/);assert.match(flowerSheet,/正月上线 10 天解锁/);
assert.match(await p.innerText('.seed-card.c-god_plum'),/正月梅花/);assert.match(await p.innerText('.seed-card.c-god_plum'),/正月上线 10 天解锁/);
const currentFlower=await p.innerText('.seed-card.c-god_narcissus');
assert.match(currentFlower,/等级：活动/);assert.match(currentFlower,/本月上线 1\/10 天解锁/);assert.match(currentFlower,/今日还可种 10\/10/);
assert.equal(await p.locator('.seed-card.locked').count(),12);
await act('flower-list');
await act('next-page');assert.match(await p.innerText('.seed-pages'),/2 \/ /);
await p.selectOption('.seed-sort','price-desc');
assert.match(await p.innerText('.seed-pages'),/1 \/ /);
await p.fill('.seed-search','白萝卜');assert.equal(await p.locator('.seed-card').count(),1);
const radish=g.CROP_BY_ID.radish,seedText=await p.innerText('.seed-card');
assert.match(seedText,new RegExp('\\+'+Math.round(radish.xp*1.2)+' 经验'));assert.match(seedText,new RegExp('成熟可卖 '+Math.round(radish.price*2)+' 金币'));
await act('plant');await act('water');await act('harvest');await act('open-stats');await shot('phone-stats');
const statSheet=await p.innerText('.sheet');
assert.match(statSheet,/生涯总览/);assert.match(statSheet,/收集进度/);assert.match(statSheet,/活跃统计/);
assert(!/熟练度/.test(statSheet));
assert.match(await p.innerText('[data-stat="planted"]'),/428/);
assert.match(await p.innerText('[data-stat="watered"]'),/301/);
assert.match(await p.innerText('[data-stat="harvested"]'),/3711/);
assert.match(await p.innerText('[data-stat="big"]'),/概率 2\.7%/);
assert.match(await p.innerText('[data-stat="crops"]'),/20 \/ 158 种/);
assert.match(await p.innerText('[data-stat="specimens"]'),/2 \/ 5 种 · 共 5 只/);
assert.equal(await p.locator('.specimen-chip.got').count(),2);
assert.match(await p.innerText('[data-stat="days"]'),/12/);
assert.match(await p.innerText('[data-stat="streak"]'),/最长 7 天/);
assert.match(await p.innerText('[data-stat="duration"]'),/3 小时 25 分钟/);
await act('close-stats');
// 害虫弹层：蝗虫用快捷杀虫剂拿完整标本，蚊子直接驱逐也有 1 只标本
assert.equal(await p.locator('.plot[data-plot="4"] .plot-event.e-pest').count(),1);
await p.locator('.plot[data-plot="4"] .plot-event').click();
await p.waitForSelector('.pest-sheet');
let pestTxt=await p.innerText('.pest-sheet');
assert.match(pestTxt,/蝗虫来了/);assert.match(pestTxt,/标本 ×3/);assert.match(pestTxt,/库存 1/);assert.match(pestTxt,/驱逐蝗虫/);assert.match(pestTxt,/用杀虫剂/);
await shot('phone-pest');
await act('pest-spray');
await p.waitForFunction(()=>window.saved?.stats?.specimens?.locust===3);
assert.equal(await p.locator('.plot[data-plot="4"] .plot-event').count(),0);
assert.equal(await p.evaluate(()=>window.saved?.props?.pestkill??0),0);
const beforeEvict=await p.evaluate(()=>({coins:window.saved?.coins??0,mosq:window.saved?.stats?.specimens?.mosquito??0}));
await p.locator('.plot[data-plot="6"] .plot-event').click();
await p.waitForSelector('.pest-sheet');
pestTxt=await p.innerText('.pest-sheet');
assert.match(pestTxt,/蚊子来了/);assert.match(pestTxt,/标本 ×1/);assert.match(pestTxt,/去道具商店买杀虫剂/);
await act('pest-evict');
await p.waitForFunction(v=>window.saved?.coins>v,beforeEvict.coins);
await p.waitForFunction(v=>(window.saved?.stats?.specimens?.mosquito??0)===v+1,beforeEvict.mosq);
assert.equal(await p.locator('.plot[data-plot="6"] .plot-event').count(),0);
assert.match(await p.locator('.toast').last().textContent(),/蚊子标本×1/);
await act('open-dex');await shot('phone-dex');
const tabTexts=await p.locator('.dex-tab').allInnerTexts();
assert.equal(tabTexts.length,4);
assert(!tabTexts.some(t=>/全部|已解锁|未解锁/.test(t)));assert(tabTexts.some(t=>/已点亮/.test(t)));assert(tabTexts.some(t=>/未点亮/.test(t)));assert(tabTexts.some(t=>/节日限定/.test(t)));assert(tabTexts.some(t=>/十二花神/.test(t)));
assert.equal(await p.locator('.dex-tab[data-filter="all"]').count(),0);
assert.equal(await p.locator('.dex-tab.active').getAttribute('data-filter'),'unlocked');
const unlocked=await p.locator('.dex-card').count();
assert.equal(unlocked,20); // 与农场统计「作物收集 20/158」同口径，只算实际收获过的
assert(unlocked>0&&unlocked<158);assert.equal(await p.locator('.dex-card.locked').count(),0);
assert.match(await p.locator('.dex-tab[data-filter="unlocked"]').innerText(),new RegExp('^已点亮\\s*'+unlocked+'$'));
assert.match(await p.locator('.dex-tab[data-filter="locked"]').innerText(),new RegExp('^未点亮\\s*'+(158-unlocked)+'$'));
assert.equal(await p.locator('.dex-card:not(.locked) .dex-pic').first().evaluate(el=>getComputedStyle(el).filter),'none');
await p.locator('.dex-tab[data-filter="locked"]').click();
assert.equal(await p.locator('.dex-card').count(),158-unlocked);assert.equal(await p.locator('.dex-card:not(.locked)').count(),0);
assert.match(await p.locator('.dex-card.locked .dex-pic').first().evaluate(el=>getComputedStyle(el).filter),/grayscale/);
await shot('phone-dex-unlit');
assert.match(await p.locator('.dex-card').filter({hasText:/Lv\.\d+ · 未收获/}).first().innerText(),/未收获/);
const unlitNames=await p.locator('.dex-card .dex-name').allInnerTexts();
assert.equal(unlitNames[0],'狗尾草');
const firstFest=unlitNames.indexOf('圣诞树'),firstFlower=unlitNames.indexOf('正月梅花');
assert(firstFest>0&&firstFest<firstFlower);assert.equal(firstFlower,unlitNames.length-12);
assert.equal(unlitNames[unlitNames.length-1],'十二月水仙花');
assert.match(await p.innerText('.dex-hint'),/不是等级不够/);
await p.locator('.dex-tab[data-filter="fest"]').click();
assert.equal(await p.locator('.dex-card').count(),13);
assert((await p.locator('.dex-card .dex-name').allInnerTexts()).includes('圣诞树'));
await p.locator('.dex-tab[data-filter="flower"]').click();await shot('phone-dex-flowers');
assert.equal(await p.locator('.dex-card').count(),12);
assert.equal(await p.locator('.dex-card.clickable').count(),12);
assert.match(await p.locator('.dex-card', {hasText:'十二月水仙花'}).innerText(),/本月1\/10天/);
assert.match(await p.locator('.dex-card', {hasText:'正月梅花'}).innerText(),/正月10天解锁/);
await p.locator('.dex-card[data-crop="god_narcissus"]').click();
await p.waitForSelector('.flower-rule-sheet');
const rule=await p.innerText('.flower-rule-sheet');
assert.match(rule,/十二花神规则/);assert.match(rule,/当月累计上线满 10 天/);assert.match(rule,/十二月/);assert.match(rule,/1\/10 天/);assert.match(rule,/还差 9 天/);
await shot('phone-flower-rule');
await act('close-flower-rule');
await p.locator('.dex-card[data-crop="god_plum"]').click();
await p.waitForSelector('.flower-rule-sheet');
const plumRule=await p.innerText('.flower-rule-sheet');
assert.match(plumRule,/正月花神/);assert.match(plumRule,/正月当月累计上线满 10 天/);assert.match(plumRule,/1\/10 天/);
await act('close-flower-rule');
await p.locator('.dex-tab[data-filter="unlocked"]').click();
assert.equal(await p.locator('.dex-card').count(),unlocked);
assert.equal(await p.locator('.dex-card:not(.locked)').count(),unlocked);
await act('close-dex');
await act('open-grades');await shot('phone-grades');assert.equal(await p.locator('.grade-card').count(),4);
assert.match(await p.innerText('.grade-card.g1'),/产量加成[\s\S]*\+20%/);
assert.match(await p.innerText('.grade-card.g2'),/时间缩减[\s\S]*-10%/);
assert.match(await p.innerText('.grade-card.g3'),/经验加成[\s\S]*\+20%/);
assert.match(await p.innerText('.grade-card.g3'),/升级费用 30000 金币/);
assert.equal(await p.locator('.grade-card.current').count(),4);
await act('close-grades');
await act('open-props');await shot('phone-props');await act('buy-prop');await p.waitForFunction(()=>window.saved?.props?.water2===1);for(let i=1;i<10;i++){await p.locator('.buy[data-prop="water2"]').click()}
await p.waitForFunction(()=>window.saved?.props?.water2===10);
assert(await p.locator('.buy[data-prop="water2"]').isDisabled());
for(let i=0;i<5;i++){await p.locator('.buy[data-prop="fert1"]').click()}
await p.waitForFunction(()=>window.saved?.props?.fert1===5);
assert(await p.locator('.buy[data-prop="fert1"]').isDisabled());
assert.equal(await p.locator('.prop-item').count(),4);
assert.equal(await p.locator('[data-prop="sprinkler"]').count(),0);
assert.equal(await p.locator('.prop-item', {hasText:'自动喷灌'}).count(),0);
// 模拟宿主抛 too_fast：不弹失败提示，自动退避重试后仍能把最新进度存上
const pestBefore=await p.evaluate(()=>window.saved?.props?.pestkill??0);
const callsBefore=await p.evaluate(()=>window.setCalls||0);
await p.evaluate(()=>{window.failNext=1});
await p.locator('.buy[data-prop="pestkill"]').click();
await p.waitForFunction(v=>(window.saved?.props?.pestkill??0)===v+1,pestBefore,{timeout:6000});
assert.equal(await p.locator('.toast', {hasText:'没存上'}).count(),0);
assert((await p.evaluate(()=>window.setCalls||0))>=callsBefore+2);
await act('close-props');
await p.setViewportSize({width:1200,height:940});await shot('desktop-farm');await p.addStyleTag({content:':root{--nt-surface:#19271f;--nt-text:#f2f8f2;--nt-primary:#8bd6ac;--nt-surface-container:#25322b;--nt-text-variant:#c2cfcc;--nt-surface-high:#34473b;--nt-surface-low:#1e3229}'});await shot('desktop-dark');console.log('Browser OK')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
