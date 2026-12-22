const {chromium}=require('playwright'), assert=require('node:assert/strict');
(async()=>{
const g=await import('../src/game.ts'), now=new Date(2026,11,27,23,59,59).getTime(), s=g.defaultState(now);
s.version=4;s.xp=60000;s.coins=58000;s.unlocked=8;s.grades[1]=2;s.grades[2]=1;s.grades[3]=3;
for(let [i,c] of g.CROPS.filter(c=>!c.tag).slice(0,20).entries()){
s.stats.perCrop[c.id]={harvests:i?150-i:1050,big:5};s.stats.harvested+=s.stats.perCrop[c.id].harvests
}
for(let i of [1,2,3,4,6]){
const c=g.CROPS.find(c=>c.nameZh===['','白萝卜','草莓','向日葵','玉米','','苹果'][i]);
s.plots[i]={crop:c.id,plantedAt:now-600000,readyAt:i<4?now-100:now+(i===4?400000:2000000),watered:false}
}
const b=await chromium.launch({executablePath:process.env.CHROME||await (await import('@sparticuz/chromium')).default.executablePath(),args:['--no-sandbox']});
try{
const p=await b.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(3500);
p.on('pageerror',e=>console.log(e.message));
await p.addInitScript(state=>{window.nt={context:{language:'zh',can:{}},storage:{get:async()=>state,set:async(k,v)=>window.saved=v},on(){},ui:{confirm:async()=>false}}},s)
await p.clock.setFixedTime(now);
await p.goto('file://'+process.cwd()+'/dist/plugin/index.html');
await p.addStyleTag({content:':root{--nt-primary:#368455;--nt-warn:#e9a333;--nt-error:#d94d49;--nt-surface:#fffcf3;--nt-surface-container:#faf1e1;--nt-text:#282f27;--nt-text-variant:#5f655a;--nt-outline:#867968;--nt-outline-variant:#dcd7c9;--nt-surface-high:#fff;--nt-surface-low:#f7f7e9;--nt-inverse-surface:#242725;--nt-on-inverse-surface:white;--nt-on-warn:#362302;--nt-warning:#c37a29}body{background:var(--nt-surface)}#toast-stack{display:none}'});
const act=a=>p.locator('button[data-action="'+a+'"]').first().click(),shot=async name=>{await p.waitForTimeout(320);await p.screenshot({path:'screenshots/'+name+'.png'})}
await p.waitForSelector('.plot');assert.equal(await p.evaluate(()=>saved.version),6)
await shot('phone-farm');await p.locator('.plot.empty').first().click();await shot('phone-seeds');
assert.equal(await p.locator('.seed-card').count(),24);
await act('festival-list');assert.equal(await p.locator('.seed-card').count(),1);
assert.equal(await p.locator('.seed-card').filter({hasText:/Lv\./}).count(),0);assert.match(await p.innerText('.seed-card'),/圣诞树/);
await shot('phone-festivals');
await p.clock.setFixedTime(now+1000);
await p.waitForSelector('.festival-link',{state:'detached'});
assert.equal(await p.locator('option[value="fest"], .seed-tag.fest').count(),0);
assert.equal(await p.inputValue('.seed-level'),'all');
await p.fill('.seed-search','圣诞树');
assert.equal(await p.locator('.seed-card').count(),0);
await p.fill('.seed-search','');
await shot('phone-offseason');
await act('next-page');assert.match(await p.innerText('.seed-pages'),/2 \/ /);
await p.selectOption('.seed-sort','price-desc');
assert.match(await p.innerText('.seed-pages'),/1 \/ /);
await p.fill('.seed-search','白萝卜');assert.equal(await p.locator('.seed-card').count(),1);
await act('plant');await act('water');await act('harvest');await act('open-stats');await shot('phone-stats');assert.match(await p.innerText('.sheet'),/已封顶/);await act('close-stats');
await act('open-props');await shot('phone-props');await act('buy-prop');assert.equal(await p.evaluate(()=>saved.props.water2),1);for(let i=1;i<10;i++){await p.locator('.buy[data-prop="water2"]').click()}
assert.equal(await p.evaluate(()=>saved.props.water2),10);
assert(await p.locator('.buy[data-prop="water2"]').isDisabled());
for(let i=0;i<10;i++){await p.locator('.buy[data-prop="fert1"]').click()}
assert.equal(await p.evaluate(()=>saved.props.fert1),10);
assert(await p.locator('.buy[data-prop="fert1"]').isDisabled());
assert.match(await p.innerText('.buy[data-prop="sprinkler"]'),/100000/);
await act('close-props');
await p.setViewportSize({width:1200,height:940});await shot('desktop-farm');await p.addStyleTag({content:':root{--nt-surface:#19271f;--nt-text:#f2f8f2;--nt-primary:#8bd6ac;--nt-surface-container:#25322b;--nt-text-variant:#c2cfcc;--nt-surface-high:#34473b;--nt-surface-low:#1e3229}'});await shot('desktop-dark');console.log('Browser OK')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
