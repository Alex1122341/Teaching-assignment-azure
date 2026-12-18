'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const {resolve}=require('node:path');
const tools=process.env.PAWS_UI_PLAYWRIGHT_MODULE;
test('Owner gets new default, can switch back, refresh safely, and loses private rows at sign-out',{skip:!tools},async t=>{
 const {chromium}=require(tools);
 const b=await chromium.launch(process.env.PAWS_UI_BROWSER_PATH?{executablePath:process.env.PAWS_UI_BROWSER_PATH,args:['--no-sandbox']}:{channel:'chrome'});
 t.after(()=>b.close());const page=await b.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setContent('<div id="paws-calendar-source-bar" hidden><label for="paws-calendar-source">Calendar</label><select id="paws-calendar-source"><option value="dvm">Lab / DVM Schedule</option><option value="paws">Original PAWS Calendar</option></select></div><section id="paws-dvm-calendar" hidden></section>');
 await page.evaluate(()=>{
  window.requests=[];window.fails=false;window.PAWS_SUPPORT={contextId:()=>''};
  const date=new Date().toLocaleDateString('en-CA',{timeZone:'America/Edmonton'});
  const y=Number(date.slice(0,4))-(Number(date.slice(5,7))<5?1:0);
  window.fake={checkedAt:new Date().toISOString(),rows:[{id:'1',date,academicYear:y+'-'+String(y+1).slice(-2),start:'09:00',end:'10:00',timeValid:true,course:'Synthetic',type:'LEC',topic:'Example',suggestions:['Suggested Demo']} ]};
  window.UCVM_PAWS_DATA={dvmCalendar:async p=>{window.requests.push(Boolean(p?.refresh));if(window.fails)throw Error('offline');return window.fake;}};
 });
 await page.addScriptTag({path:resolve(__dirname,'../frontend/scripts/dvm-calendar.js')});
 await page.evaluate(()=>window.PAWS_DVM_CALENDAR.sync({uid:'f1',role:'faculty'}));assert.deepEqual(await page.evaluate(()=>window.requests),[]);
 const panel=page.locator('#paws-dvm-calendar'), select=page.getByLabel('Calendar',{exact:true});
 await page.evaluate(()=>window.PAWS_DVM_CALENDAR.sync({uid:'a1',role:'adfa_general'}));
 await panel.waitFor({state:'visible'});assert.equal(await select.inputValue(),'dvm');assert.match(await panel.innerText(),/Suggested Demo/);
 await select.selectOption('paws');assert.equal(await panel.isVisible(),false);
 await select.selectOption('dvm');assert.equal(await panel.isVisible(),true);
 await page.evaluate(()=>{window.fails=true;});await page.getByRole('button',{name:'Refresh source'}).click();
 await page.getByText(/Could not refresh/).waitFor();assert.match(await panel.innerText(),/Suggested Demo/);
 await page.evaluate(()=>window.PAWS_DVM_CALENDAR.sync(null));assert.equal(await panel.isVisible(),false);assert.equal(await panel.locator('tbody tr').count(),0);
 assert.deepEqual(await page.evaluate(()=>window.requests),[false,true]);assert.deepEqual(errors,[]);
});
