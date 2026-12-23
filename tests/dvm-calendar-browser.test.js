'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {readFileSync}=require('node:fs');
const tools=process.env.PAWS_UI_PLAYWRIGHT_MODULE;
test('Owner switches between Original PAWS and Lab/DVM with two buttons, keeps PAWS filters, and signs out safely',{skip:!tools},async t=>{
 const {chromium}=require(tools);
 const b=await chromium.launch(process.env.PAWS_UI_BROWSER_PATH?{executablePath:process.env.PAWS_UI_BROWSER_PATH,args:['--no-sandbox']}:{channel:'chrome'});
 t.after(()=>b.close());const page=await b.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const html=readFileSync(resolve(__dirname,'../frontend/pages/index.html'),'utf8');
 const sourceControls=html.match(/<div id="paws-calendar-source-bar"[^]*?<\/div>\s*<section id="paws-dvm-calendar"[^]*?<\/section>/)?.[0];
 assert.ok(sourceControls,'PAWS must include the two source buttons and the Lab/DVM status panel');
 await page.setContent(sourceControls+`<div class="cal-toolbar"><label>Original filter <input value="Working"></label></div>
  <div id="cal-card">Original PAWS row</div><aside id="workspace-tasks">Original PAWS task</aside>`);
 await page.addStyleTag({path:resolve(__dirname,'../frontend/styles/workspace.css')});
 const original=page.locator('#cal-card'), tasks=page.locator('#workspace-tasks'), filter=page.getByLabel('Original filter');
 await filter.fill('My Teaching');
 assert.equal(await original.isVisible(),true);
 await page.evaluate(()=>{
  window.requests=[];window.fails=false;window.PAWS_SUPPORT={contextId:()=>''};
  const date=new Date().toLocaleDateString('en-CA',{timeZone:'America/Edmonton'});
  const y=Number(date.slice(0,4))-(Number(date.slice(5,7))<5?1:0);
  window.fake={checkedAt:new Date().toISOString(),rows:[{id:'1',date,academicYear:y+'-'+String(y+1).slice(-2),start:'09:00',end:'10:00',timeValid:true,course:'Synthetic',type:'LEC',topic:'Example',suggestions:['Suggested Demo']} ]};
  window.UCVM_PAWS_DATA={dvmCalendar:async p=>{window.requests.push(Boolean(p?.refresh));if(window.fails)throw Error('offline');return window.fake;}};
 });
 await page.addScriptTag({path:resolve(__dirname,'../frontend/scripts/dvm-calendar.js')});
 await page.evaluate(()=>window.PAWS_DVM_CALENDAR.sync({uid:'f1',role:'faculty'}));assert.deepEqual(await page.evaluate(()=>window.requests),[]);
 const panel=page.locator('#paws-dvm-calendar');
 const pawsButton=page.getByRole('button',{name:'Original PAWS'}), dvmButton=page.getByRole('button',{name:'Lab/DVM'});
 const pressed=async()=>page.locator('#paws-calendar-source [aria-pressed="true"]').getAttribute('data-calendar-source');
 const snapshotRows=()=>page.evaluate(()=>window.PAWS_DVM_CALENDAR.snapshot()?.rows.map(r=>r.suggestions.join())||null);
 await page.evaluate(()=>window.PAWS_DVM_CALENDAR.sync({uid:'a1',role:'adfa_general'}));
 await dvmButton.waitFor({state:'visible'});assert.equal(await pressed(),'paws','Original PAWS is the default');
 assert.equal(await panel.isVisible(),false);assert.equal(await original.isVisible(),true);assert.equal(await snapshotRows(),null);
 await dvmButton.click();
 await panel.waitFor({state:'visible'});assert.equal(await pressed(),'dvm');assert.equal(await dvmButton.getAttribute('aria-pressed'),'true');
 assert.match(await panel.innerText(),/Last successful sync/);assert.deepEqual(await snapshotRows(),['Suggested Demo']);
 // The shared calendar stays; PAWS-only tools are hidden.
 assert.equal(await original.isVisible(),true);assert.equal(await tasks.isVisible(),false);
 await pawsButton.click();assert.equal(await panel.isVisible(),false);assert.equal(await snapshotRows(),null);
 assert.equal(await original.isVisible(),true);assert.equal(await tasks.isVisible(),true);assert.equal(await filter.inputValue(),'My Teaching');
 await dvmButton.click();assert.equal(await panel.isVisible(),true);
 await page.evaluate(()=>{window.fails=true;});await page.getByRole('button',{name:'Refresh source'}).click();
 await page.getByText(/Could not refresh/).waitFor();assert.match(await panel.innerText(),/Data may be outdated/);assert.deepEqual(await snapshotRows(),['Suggested Demo']);
 await page.evaluate(()=>window.PAWS_DVM_CALENDAR.sync(null));assert.equal(await panel.isVisible(),false);assert.equal(await page.evaluate(()=>window.PAWS_DVM_CALENDAR.snapshot()),null);
 // Initial read, a fresh read on each opening of Lab/DVM, then the forced refresh.
 assert.deepEqual(await page.evaluate(()=>window.requests),[false,false,false,true]);assert.deepEqual(errors,[]);
});
