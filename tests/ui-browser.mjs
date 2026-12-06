// Isolated browser regression data; never shipped as production route content.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
const browser=await chromium.launch({headless:true});
await mkdir('test-results',{recursive:true});
const route='http://127.0.0.1:4173/';
try{
 for(const [label,width,height]of [['desktop',1440,1000],['mobile',390,844],['small-mobile',320,740]]){
  const context=await browser.newContext({viewport:{width,height},reducedMotion:'no-preference'});
  const page=await context.newPage();const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(route);await page.locator('body.wenye-redesign').waitFor();
  assert.equal(await page.locator('.bottom-tabs a').count(),4);
  await page.getByRole('heading',{name:'今天想去哪里？',exact:true}).waitFor();
  assert.equal(await page.locator('#planner').isVisible(),false);
  assert.equal(await page.locator('.ui-hero-companion .ks-launch img').isVisible(),true);
  assert.match(await page.locator('.ui-hero-companion .ks-launch img').getAttribute('src'),/gif$/);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'homepage must not overflow '+label);
  await page.screenshot({path:'test-results/'+label+'-home.png',fullPage:true});
  const palette={dawn:'#8fb8e0',day:'#0e8f6e',dusk:'#8eb7ff',night:'#062a4a',blue:'#1e2a5a'};
  for(const [phase,color]of Object.entries(palette))assert.equal(await page.evaluate(({phase})=>{document.body.dataset.sky=phase;return getComputedStyle(document.body).getPropertyValue('--sky-a').trim();},{phase}),color);
  await page.locator('.bottom-tabs [data-ui-nav=explore]').click();
  await page.getByRole('heading',{name:'你的第一片山野，等你发现。',exact:true}).waitFor();
  assert.equal(await page.locator('#trail-insights').isVisible(),true);
  await page.locator('.bottom-tabs [data-ui-nav=itinerary]').click();
  await page.locator('#destination').fill('测试目的地（自动化隔离数据）');
  const before=await page.evaluate(()=>JSON.parse(localStorage.getItem('little-trail-trips-v2')));
  assert.equal(before.trips[0].fields.destination,'测试目的地（自动化隔离数据）');
  await page.locator('.bottom-tabs [data-ui-nav=home]').click();
  await page.locator('.ui-continue-card').waitFor();
  // The homepage input hands off to the existing chat, preserving confirmation logic.
  await page.getByRole('button',{name:'装备准备',exact:true}).click();
  assert.equal(await page.locator('#ks-panel').isVisible(),true);
  assert.equal(await page.getByRole('textbox',{name:'给看山留言',exact:true}).inputValue(),'我想检查这次徒步需要准备的装备。');
  await page.getByRole('button',{name:'收起聊天',exact:true}).click();
  const fixture={id:'ui-regression-trip',title:'自动化测试行程',status:'preparing',created:Date.now(),fields:{destination:'自动化测试目的地',preferred_route:'自动化测试路线',hike_date:'2026-12-22',available_hours:'4'},departure:{expectedHours:3.5},gpx:{key:"ui-test-gpx",distanceKm:8.5},checklists:[],trailNotes:[{id:'ui-note',time:Date.now(),text:'自动化测试随记，不是生产内容',photo:''}]};
  await page.evaluate(fixture=>{const data=JSON.parse(localStorage.getItem('little-trail-trips-v2'));data.trips.push(fixture);localStorage.setItem('little-trail-trips-v2',JSON.stringify(data));},fixture);
  await page.locator('.bottom-tabs [data-ui-nav=explore]').click();
  await page.getByRole('heading',{name:'自动化测试行程',exact:true}).waitFor();
  assert.ok((await page.locator('.ui-route-grid').innerText()).includes('8.5 km · GPX'));
  assert.ok((await page.locator('.ui-route-grid').innerText()).includes('难度待确认'));
  await page.getByRole('searchbox',{name:'搜索已保存路线',exact:true}).fill('无此路线');
  await page.getByRole('heading',{name:'还没找到这条路线',exact:true}).waitFor();
  await page.getByRole('searchbox',{name:'搜索已保存路线',exact:true}).fill('自动化');
  await page.locator('.ui-route-card').filter({hasText:'自动化测试行程'}).click();
  await page.locator('#departure-content:not([hidden])').waitFor();
  assert.ok(await page.locator('.ui-trip-module').count()>2);
  const module=page.locator('.ui-trip-module').filter({has:page.locator('#departure-progress')});
  await module.locator('summary').click();assert.equal(await page.locator('#departure-progress').isVisible(),true);
  await module.locator('summary').click();assert.equal(await page.locator('#departure-progress').isVisible(),false);
  await page.locator('.bottom-tabs [data-ui-nav=archive]').click();
  await page.getByText('自动化测试随记，不是生产内容',{exact:true}).waitFor();
  assert.equal(await page.locator('#wenye-passport').count(),1);
  assert.equal(await page.locator('#record').count(),1);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('little-trail-trips-v2')).trips[0].fields.destination),'测试目的地（自动化隔离数据）');
  await page.getByRole('button',{name:/已完成/}).click();
  await page.locator('#new-walk').click();
  await page.getByRole('dialog').waitFor();
  assert.equal(await page.locator('#record input[name=route]').isVisible(),true);
  await page.locator('#close-record').click();
  assert.equal(await page.locator('#record-section').evaluate(n=>n.classList.contains('is-open')),false);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,'archive must not overflow '+label);
  assert.deepEqual(errors,[],label+' browser errors');
  console.log(label+': navigation, real-data views, planner persistence, chat handoff, trip modules, archive and unchanged sky palettes passed');
  await context.close();
 }
}finally{await browser.close();}
