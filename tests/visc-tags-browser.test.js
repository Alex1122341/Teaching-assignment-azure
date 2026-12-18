'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const engine=process.env.PAWS_UI_PLAYWRIGHT_MODULE;
test('VISC directory membership on mobile and desktop',{skip:!engine},async()=>{
 const browser=await require(engine).chromium.launch(process.env.PAWS_UI_BROWSER_PATH?{executablePath:process.env.PAWS_UI_BROWSER_PATH}:{channel:'chrome'});
 try{
  for(const width of [390,1440]){
   const page=await browser.newPage({viewport:{width,height:840}});
   const html=fs.readFileSync('frontend/pages/index.html','utf8');
   const panel=html.match(/<section[^>]*id="leadership-directory-overlay"[\s\S]*?<\/section>/);
   assert.ok(panel);
   await page.setContent(panel[0]);
   await page.addStyleTag({path:'frontend/styles/leadership-directory.css'});
   await page.evaluate(()=>{
    window.firebase={auth:()=>({currentUser:{uid:'demo'}})};
    const row={facultyId:'one',tag:'synthetic',label:'Sample',name:'Example, Sam',member:false,version:null};
    window.UCVM_PAWS_DATA={
     leadershipDirectory:async academicYear=>({academicYear,asOfDate:'2026-12-01',visc:[],hiccCc:[]}),
     viscTags:async(year,change)=>{
      if(change){row.member=change.active;row.version='0123456789abcdef';}
      return {rows:[{...row}]};
     }
    };
   });
   await page.addScriptTag({path:'frontend/scripts/leadership-directory.js'});
   await page.evaluate(()=>window.PAWS_LEADERSHIP_DIRECTORY.open('visc','2026-27',true));
   page.setDefaultTimeout(2500);
   await page.getByText('Sample · Manage faculty tag (0)').click();
   await page.getByLabel('Faculty for Sample').selectOption('one');
   await page.getByRole('button',{name:'Add',exact:true}).click();
   await page.getByText('Sample · Manage faculty tag (1)').click();
   await page.getByRole('button',{name:'Remove'}).click();
   await page.getByText('Sample · Manage faculty tag (0)').waitFor();
   await page.close();
  }
 }finally{await browser.close();}
});
