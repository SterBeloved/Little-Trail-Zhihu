// Browser task walkthroughs in isolated local contexts; not a substitute for human usability research.
import assert from 'node:assert/strict';import {chromium} from 'playwright';import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH}:{})});
await mkdir('test-results',{recursive:true});
const rgba=s=>{const a=s.match(/[\d.]+/g).map(Number);return [a[0]/255,a[1]/255,a[2]/255,a[3]??1]};
const hex=s=>rgba('rgb('+[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)).join(',')+')');
const blend=(top,bottom)=>top.slice(0,3).map((c,i)=>c*top[3]+bottom[i]*(1-top[3]));
const luminance=c=>c.slice(0,3).reduce((sum,v,i)=>sum+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4),0);
const ratio=(a,b)=>(Math.max(luminance(a),luminance(b))+.05)/(Math.min(luminance(a),luminance(b))+.05);

try{for(const width of [1440,390,320]){
 const ctx=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
 await p.goto('http://127.0.0.1:4173/');await p.locator('.ux-tour[open]').waitFor();
 assert.equal(await p.getByRole('button',{name:'上一步',exact:true}).isDisabled(),true);
 await p.getByRole('button',{name:'下一步',exact:true}).click();await p.getByRole('heading',{name:'探索路线',exact:true}).waitFor();
 await p.getByRole('button',{name:'上一步',exact:true}).click();await p.getByRole('heading',{name:'和刘看山聊聊',exact:true}).waitFor();
 await p.getByRole('button',{name:'下一步',exact:true}).click();await p.getByRole('button',{name:'下一步',exact:true}).click();
 const panel=await p.locator('.ux-tour-panel').boundingBox();assert.ok(panel.x>=0&&panel.x+panel.width<=width+1&&panel.y>=0&&panel.y+panel.height<=900);
 await p.getByRole('button',{name:'完成',exact:true}).click();assert.equal(await p.evaluate(()=>WenyeOnboarding.progress().count),0);
 await p.reload();assert.equal(await p.locator('.ux-tour[open]').count(),0);assert.equal(await p.locator('#ux-getting-started progress').getAttribute('value'),'0');
 // Task destinations perform actions; page visits alone leave completion unchanged.
 await p.getByRole('button',{name:'探索徒步路线',exact:true}).click();await p.locator('#ux-explore-routes').getByRole('button',{name:'查看武功山金顶步道路线详情',exact:true}).click();
 await p.getByRole('button',{name:'应用到行程',exact:true}).click();await p.getByRole('button',{name:'确认应用',exact:true}).click();await p.locator('#trip-workspace').waitFor();
 assert.equal(await p.evaluate(()=>WenyeOnboarding.progress().count),2);assert.match(await p.evaluate(()=>TrailTrips.active().workflow.route.name),/武功山/);
 assert.ok((await p.evaluate(()=>TrailTrips.active().workflow.route.sources)).length>0);
 for(const [index,name]of [[0,'自动化隔离测试路餐'],[1,'自动化隔离测试背包']]){await p.getByRole('button',{name:'添加物资',exact:true}).nth(index).click();await p.getByLabel('名称',{exact:true}).fill(name);await p.getByRole('button',{name:'保存物品',exact:true}).click()}
 assert.equal(await p.evaluate(()=>WenyeOnboarding.progress().count),3);
 if(width<700){const action=await p.locator('.wf-stage-action').boundingBox(),nav=await p.locator('.bottom-tabs').boundingBox();assert.ok(action.y+action.height<=nav.y,'stage action must sit above navigation');assert.equal(await p.locator('.wf-stage-action').evaluate(e=>getComputedStyle(e).position),'fixed')}
 await p.getByRole('button',{name:'下一步：行前检查',exact:true}).click();await p.getByRole('button',{name:'开始徒步',exact:true}).click();
 assert.equal(await p.evaluate(()=>TrailTrips.active().workflow.stage),'during');assert.equal(await p.evaluate(()=>WenyeOnboarding.progress().count),4);
 await p.getByRole('button',{name:'结束徒步',exact:true}).click();await p.getByLabel('物资与补给复盘').fill('自动化测试反馈，不是生产内容');await p.getByRole('button',{name:'保存总结',exact:true}).click();assert.equal(await p.evaluate(()=>TrailTrips.active().workflow.feedback),'自动化测试反馈，不是生产内容');
 await p.getByRole('link',{name:'首页',exact:true}).click();await p.getByRole('button',{name:'隐藏开始使用卡片',exact:true}).click();assert.equal(await p.locator('#ux-getting-started').isVisible(),false);
 await p.getByRole('link',{name:'我的资料管理',exact:true}).click();await p.locator('#ui-profile-dialog[open]').waitFor();await p.getByRole('button',{name:'显示开始使用卡片',exact:true}).click();await p.locator('#ux-getting-started').waitFor();
 await p.getByRole('link',{name:'我的资料管理',exact:true}).click();await p.getByRole('button',{name:'重新开启新手引导',exact:true}).click();await p.locator('.ux-tour[open]').waitFor();await p.keyboard.press('Escape');await p.reload();assert.equal(await p.locator('.ux-tour[open]').count(),0);
 // All five palettes remain in place. Opaque controls maintain AA contrast independent of sky pixels.
 for(const phase of ['dawn','day','dusk','night','blue']){await p.evaluate(phase=>document.body.dataset.sky=phase,phase);const colors=await p.locator('#ux-getting-started .ux-task-next').evaluate(e=>({bg:getComputedStyle(e).backgroundColor,fg:getComputedStyle(e).color}));assert.equal(colors.bg,'rgb(20, 89, 184)');assert.equal(colors.fg,'rgb(255, 255, 255)');const heading=await p.locator('#wenye-title').evaluate(e=>({border:getComputedStyle(e).borderTopWidth,bg:getComputedStyle(e).backgroundColor}));assert.equal(heading.border,'0px');assert.equal(heading.bg,'rgba(0, 0, 0, 0)');const palette=await p.evaluate(()=>{const body=getComputedStyle(document.body),heading=getComputedStyle(document.querySelector('#wenye-title')),panel=getComputedStyle(document.querySelector('#ux-getting-started'));return {stops:['a','b','c','d'].map(x=>body.getPropertyValue('--sky-'+x).trim()),ink:heading.color,panel:panel.backgroundColor,panelInk:panel.color,overlay:getComputedStyle(document.querySelector('#wenye-global-sky'),'::after').backgroundColor}});for(const stop of palette.stops){const sky=blend(rgba(palette.overlay),hex(stop));assert.ok(ratio(rgba(palette.ink),sky)>=4.5,'sky body contrast '+phase);assert.ok(ratio(rgba(palette.panelInk),blend(rgba(palette.panel),sky))>=4.5,'task panel contrast '+phase)}assert.ok(ratio(rgba(colors.fg),rgba(colors.bg))>=4.5,'primary button AA contrast')}

 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(errors,[]);await p.screenshot({path:'test-results/onboarding-'+width+'.png',fullPage:true});await ctx.close();console.log(width+': fresh tour, back/skip/reopen, evidence-only tasks, route adoption, supply entry, staged actions, summary and five-sky affordances passed');
}
 const ctx=await browser.newContext(),p=await ctx.newPage();await ctx.addInitScript(()=>{localStorage.setItem('wenye-onboarding-v1',JSON.stringify({tour:'completed'}));localStorage.setItem('little-trail-trips-v2',JSON.stringify({version:2,active:'legacy',trips:[{id:'legacy',title:'历史行程',fields:{destination:'历史目的地'},status:'completed',food:'旧路餐',gear:'旧背包',workflow:{route:{community:'已有知乎经验'}}}]}))});await p.goto('http://127.0.0.1:4173/');await p.locator('html[data-workflow-ready=true]').waitFor({state:'attached'});assert.equal(await p.locator('#planner').isVisible(),false);assert.equal(await p.evaluate(()=>WenyeOnboarding.progress().count),5);assert.equal(await p.locator('#ux-getting-started').isVisible(),false);assert.equal(await p.evaluate(()=>TrailTrips.read().trips.filter(t=>t.id==='legacy').length),1);await ctx.close();console.log('Legacy progress: all completed tasks hide the card and retain historical data');
}finally{await browser.close()}
