'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const engine=process.env.PAWS_UI_PLAYWRIGHT_MODULE;
test('AFC End sorting preserves the open editor and personal read-only scope',{skip:!engine},async()=>{
 const browser=await require(engine).chromium.launch(process.env.PAWS_UI_BROWSER_PATH?{executablePath:process.env.PAWS_UI_BROWSER_PATH}:{channel:'chrome'});
 try{
  for(const width of [390,1440]){
   const page=await browser.newPage({viewport:{width,height:850}});
   page.setDefaultTimeout(2500);
   await page.setContent('<table><thead></thead><tbody></tbody></table>');
   for(const file of ['faculty-role-periods','office-workspace','faculty-admin-afc-records'])await page.addScriptTag({path:'frontend/scripts/'+file+'.js'});
   await page.evaluate(()=>{
    const body=document.querySelector('tbody');
    window.rows=['01','02'].map((day,i)=>({startDate:'2026-01-'+day,endDate:i?'2026-01-03':'2026-01-10',sourceKind:'manual',afcRecordId:day,versionToken:'0000000000000001'}));
    body.innerHTML=window.UCVM_AFC_RECORDS.renderRows(rows,{body,developer:false,facultyName:()=> 'Fixture',canEdit:true,editingKey:'manual:01'});
   });
   const first=()=>page.locator('tbody tr').first().getAttribute('data-end');
   const end=page.locator('[data-end-sort]');
   await page.locator('[data-afc-edit-end]').fill('2026-01-09');
   await end.click();
   assert.equal(await first(),'2026-01-03');
   await end.click();
   assert.equal(await first(),'2026-01-10');
   assert.equal(await page.locator('tbody tr:nth-child(2) [data-afc-edit-end]').inputValue(),'2026-01-09');
   await page.locator('[data-start-sort]').click();
   assert.equal(await page.locator('th[aria-sort]').count(),1);
   await page.evaluate(()=>document.body.innerHTML=window.UCVM_AFC_RECORDS.profileAfc(rows,{developer:false,selfMode:true}));
   await end.click();
   assert.equal(await first(),'2026-01-03');
   await end.click();
   assert.equal(await first(),'2026-01-10');
   assert.equal(await page.locator('[data-afc-edit]').count(),0);
   await page.close();
  }
 }finally{await browser.close();}
});
