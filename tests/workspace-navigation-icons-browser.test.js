'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const sourceFunction=require('../test-support/source-function');
const engine=process.env.PAWS_UI_PLAYWRIGHT_MODULE;
for(const [surface,file,count] of [['Schedule','index',10],['Dashboard','faculty-admin',7]]){
 for(const [width,theme] of [[1920,'light'],[1440,'dark'],[390,'dark']]){
  test(surface+' sidebar icons at '+width+'px ('+theme+')',{skip:!engine},async()=>{
   const executable=process.env.PAWS_UI_BROWSER_PATH;
   const browser=await require(engine).chromium.launch(executable?{executablePath:executable}:{channel:'chrome'});
   try{
    const page=await browser.newPage({viewport:{width,height:950}});
    page.setDefaultTimeout(5000);
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    const html=fs.readFileSync('frontend/pages/'+file+'.html','utf8');
    await page.setContent(html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'').replace(/<link\b[^>]*>/gi,''));
    await page.addStyleTag({path:'frontend/styles/workspace.css'});
    await page.addScriptTag({path:'frontend/scripts/workspace-navigation.js'});
    if(surface==='Schedule'){
     await page.addScriptTag({content:'const $=id=>document.getElementById(id);let scheduleWorkspace;\n'+
       sourceFunction('timetable.js','initializeWorkspaceNavigation')+
       "\ndocument.body.classList.remove('auth-locked'); initializeWorkspaceNavigation(); document.querySelectorAll('.paws-navigation-section [aria-label]').forEach(node=>{node.hidden=false;node.classList.remove('hidden');}); scheduleWorkspace.sync(true);"});
    }else{
     await page.addScriptTag({path:'frontend/scripts/office-workspace.js'});
     await page.evaluate(()=>{
      for(const id of ['user-management-link','doe-rules-tab','reports-tab'])document.getElementById(id).classList.remove('hidden');
      window.PAWS_FACULTY_ROUTE_ACCESS={canOpenTeachingAssignments:()=>true,canOpenFacultyDashboard:()=>true};
      window.PAWS_OFFICE_WORKSPACE.mount({document,window,page:'faculty'}).sync({active:true,role:'adfa_general'});
     });
    }
    await page.evaluate(dark=>document.documentElement.classList.toggle('dark',dark),theme==='dark');
    const menu=page.locator('.paws-navigation-toggle'),nav=page.locator('#paws-navigation');
    if(await menu.getAttribute('aria-expanded')==='false')await menu.click();
    await nav.waitFor({state:'visible'});
    const icons=nav.locator('.paws-navigation-section [aria-label]:visible svg');
    const check=async()=>{
     const seen=await icons.evaluateAll(nodes=>nodes.map(svg=>{
      const a=svg.closest('[aria-label]'),rect=svg.getBoundingClientRect();
      return {label:a.getAttribute('aria-label'),signature:[...svg.children].map(path=>path.getAttribute('d')).join('|'),
       hidden:svg.parentElement.getAttribute('aria-hidden'),width:rect.width,height:rect.height,
       stroke:getComputedStyle(svg).stroke,color:getComputedStyle(a).color};
     }));
     assert.equal(seen.length,count,JSON.stringify(seen.map(x=>x.label)));
     assert.equal(new Set(seen.map(x=>x.signature)).size,count);
     assert.ok(seen.every(x=>x.label&&x.hidden==='true'&&x.width>=18&&x.height>=18&&x.stroke===x.color),JSON.stringify(seen));
    };
    await check();
    if(process.env.PAWS_ICON_SCREENSHOTS)await nav.screenshot({path:[process.env.PAWS_ICON_SCREENSHOTS,surface+'-'+width+'-'+theme+'.png'].join('/')});
    await nav.locator('.paws-navigation-close').click();
    assert.equal(await menu.getAttribute('aria-expanded'),'false');
    if(width>=1100)await check();else await nav.waitFor({state:'hidden'});
    assert.deepEqual(errors,[]);
   }finally{await browser.close();}
  });
 }
}

