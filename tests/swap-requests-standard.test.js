'use strict';
// Faculty UX PR 2 (S01–S19): the Swap Requests presentation for every role except the Developer.
// The Developer presentation is covered, unchanged, by swap-approval-ui.test.js.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const startYear=2026;
const year=offset=>`${startYear+offset}-${String((startYear+offset+1)%100).padStart(2,'0')}`;
const base={revision:1,isMine:false,canDecide:false,requiresOverride:false,createdAtUtc:'2026-10-24T05:30:00Z',changes:{topic:'New topic'}};
function rowsFixture(){return [
 {...base,requestId:'mine',courseCode:'VTMD 306',topic:'Cardiology',date:`${startYear}-11-05`,startTime:'09:00:00',endTime:'10:50:00',academicYear:year(0),status:'pending',nextStage:'lab',isMine:true,requesterName:'de la Cruz, Mary Jane'},
 {...base,requestId:'decide',courseCode:'VTMD 410',topic:'Surgery',date:`${startYear}-11-06`,startTime:'13:00',endTime:'14:00',academicYear:year(0),status:'pending',nextStage:'adfa',canDecide:true,requesterName:'Hall, David'},
 {...base,requestId:'override',courseCode:'VTMD 205',topic:'Anatomy',date:`${startYear}-11-07`,academicYear:year(0),status:'pending',nextStage:'adc',canDecide:true,requiresOverride:true,requesterName:'Petrov, Rowan'},
 {...base,requestId:'returned',courseCode:'VTMD 207',topic:'Returned topic',date:`${startYear}-11-08`,academicYear:year(0),status:'changes_requested',requesterName:'Hall, David'},
 {...base,requestId:'done',courseCode:'VTMD 208',topic:'Done topic',date:`${startYear}-11-09`,academicYear:year(0),status:'applied',requesterName:'Hall, David'},
 {...base,requestId:'refused',courseCode:'VTMD 209',topic:'Refused topic',date:`${startYear}-11-10`,academicYear:year(0),status:'rejected',requesterName:'Hall, David'},
 {...base,requestId:'cancelled',courseCode:'VTMD 210',topic:'Withdrawn topic',date:`${startYear}-11-11`,academicYear:year(0),status:'withdrawn',isMine:true,requesterName:'de la Cruz, Mary Jane'},
 {...base,requestId:'next-year',courseCode:'VTMD 211',topic:'Next year topic',date:`${startYear+1}-09-01`,academicYear:year(1),status:'pending',nextStage:'target',requesterName:'Hall, David'},
 {...base,requestId:'old',courseCode:'VTMD 101',topic:'Old topic',date:`${startYear-1}-10-01`,academicYear:year(-1),status:'applied',requesterName:'Hall, David'},
 {...base,requestId:'old-decide',courseCode:'VTMD 102',topic:'Old awaiting me',date:`${startYear-1}-10-02`,academicYear:year(-1),status:'pending',nextStage:'adfa',canDecide:true,requesterName:'Hall, David'},
 {...base,requestId:'no-year-old',courseCode:'VTMD 104',topic:'Derived earlier year',date:`${startYear}-04-30`,status:'applied',requesterName:'Hall, David'},
 {...base,requestId:'no-year-now',courseCode:'VTMD 105',topic:'Derived current year',date:`${startYear}-05-01`,status:'applied',requesterName:'Hall, David'},
 {...base,requestId:'old-override',courseCode:'VTMD 106',topic:'Old override only',date:`${startYear-1}-10-04`,academicYear:year(-1),status:'pending',nextStage:'adc',canDecide:true,requiresOverride:true,requesterName:'Hall, David'},
 {...base,requestId:'older',courseCode:'VTMD 103',topic:'Older topic',date:`${startYear-2}-10-03`,academicYear:year(-2),status:'rejected',requesterName:'Hall, David'}
];}
function harness({standard=true,rows=rowsFixture(),detail,now='2026-12-09T19:00:00Z',slashDates=false}={}){
 class FixedDate extends Date {constructor(...args){super(...(args.length?args:[now]));}}
 const dateIntl=slashDates?{DateTimeFormat:class extends Intl.DateTimeFormat {
  constructor(locale,options){super(locale==='en-CA'?'en-US':locale,options);}
 }}:Intl;
 const nodes=new Map(),content={innerHTML:'',append(){}},dialog={open:false,innerHTML:'',className:'',setAttribute(){},addEventListener(){},showModal(){this.open=true;},close(){this.open=false;},replaceChildren(){content.innerHTML='';}};
 function node(selector){if(selector==='.sql-swap-content')return content;if(!nodes.has(selector))nodes.set(selector,{value:'',checked:false,disabled:false,hidden:true,textContent:'',innerHTML:'',setAttribute(){},focus(){}});return nodes.get(selector);}
 dialog.querySelector=node;dialog.querySelectorAll=selector=>{
  const controls=['approve','reject','push_back'].filter(key=>content.innerHTML.includes(`data-decision="${key}"`)).map(key=>{const value=node(`[data-decision="${key}"]`);value.dataset={decision:key};return value;});
  return selector==='[data-decision]'?controls:selector.includes('[data-decision]')?[...controls,node('[data-confirm-action]')]:[];
 };content.querySelector=node;content.querySelectorAll=dialog.querySelectorAll;
 const value=detail||{request:{...rowsFixture()[1],requestId:'request',sessionId:'session',note:'Covering a conference.',original:{courseCode:'VTMD 410',date:`${startYear}-11-06`,startTime:'13:00:00',endTime:'14:00:00',topic:'Surgery'},changes:{room:'Room A'}},capabilities:{canDecide:true,canRevise:false,canWithdraw:false,decisions:['approve','reject','push_back']},
  workflow:{available:true,verified:true,currentStage:'adfa',finalStage:'adfa',complete:false,stages:[{key:'target',label:'Replacement consent',status:'approved',actorName:'Petrov, Rowan',decidedAtUtc:'2026-10-25T23:30:00Z',comment:'Happy to cover'},{key:'adc',label:'ADC / DVM review',status:'changes_requested',actorName:'Hall, David',decidedAtUtc:'2026-10-26T16:00:00Z',comment:'Pick another <room>'},{key:'lab',label:'LAB review',status:'bypassed'},{key:'adfa',label:'ADFA final approval',status:'current'}]},history:[],revisions:[]};
 let presentationListener=null;
 const window={PAWS_FACULTY_NAME:require('../frontend/scripts/faculty-name'),PAWS_ADFA_SWAP:require('../frontend/scripts/adfa-swap-panel'),
  PAWS_PRESENTATION:{isStandard:()=>standard,onChange(listener){presentationListener=listener;}},
  UCVM_PAWS_DATA:{swapQueue:async()=>({requests:rows}),swapDetail:async()=>value,swapCapabilities:async()=>({canPreviewDoe:false,writeCapabilities:{swapRequest:true,swapDecision:true,swapApply:true}}),swapContext:async()=>({session:{}})}};
 const navLabel={textContent:'SWAP & Approvals'},navButton={hasAttribute:name=>name==='aria-label',setAttribute(name,text){this[name]=text;},title:'SWAP & Approvals',querySelector:selector=>selector==='.paws-navigation-label'?navLabel:null};
 vm.runInNewContext(fs.readFileSync(require('../tools/build/frontend-paths').repositoryPath(__dirname,'../swap-workflow-sql.js'),'utf8'),{window,Date:FixedDate,Intl:dateIntl,document:{createElement:()=>dialog,body:{append(){}},getElementById:id=>id==='swap-inbox-btn'?navButton:null},crypto:{randomUUID:()=> 'request'}});
 window.PAWS_SWAP.configure({getUser:()=>({uid:'synthetic'})});
 return {window,dialog,content,node,navLabel,navButton,presentationChanged:()=>presentationListener?.()};
}
const results=h=>h.node('[data-queue-results]').innerHTML;
const select=(h,selector,value)=>{h.node(selector).value=value;(h.node(selector).onchange||h.node(selector).oninput)();};


test('S03: preserve authorized year, change type, legacy labels and status aliases without candidate keys',async()=>{
 const row={...rowsFixture()[2],topic:'Anatomy',changes:{topic:'Neurology'}};
 const h=harness({rows:[row,{...rowsFixture()[6],topic:'Pathology',changes:{replacementCandidateKey:'private-key-854'}}]});
 await h.window.PAWS_SWAP.openQueue();
 for(const [search,id] of [[year(0),'override'],['topic change','override'],['DVM','override'],['ADC approval','override'],['withdrawn','cancelled'],['cancelled','cancelled']]){
  select(h,'[data-queue-search]',search);
  assert.ok(results(h).includes('data-request="'+id+'"'),search);
 }
 select(h,'[data-queue-search]','private-key-854');
 assert.equal(h.node('[data-queue-count]').textContent,'0 results');
});

test('S06: Calgary May 1 rollover is independent of locale punctuation and respects the snapshot year',async()=>{
 const rows=[
  {...rowsFixture()[0],academicYear:'2025-26',date:'2026-06-01'},
  {...rowsFixture()[1],academicYear:'2025-26',date:'2026-04-30'},
  {...rowsFixture()[2],academicYear:'2026-27',date:'2026-04-30'}
 ];
 for(const [now,heading,count] of [['2026-05-01T05:59:59Z','2025-26','3 results'],['2026-05-01T06:00:00Z','2026-27','2 results']]){
  const h=harness({rows,now,slashDates:true});await h.window.PAWS_SWAP.openQueue();
  assert.equal(h.node('[data-queue-heading]').textContent,'Academic year '+heading);
  assert.equal(h.node('[data-queue-count]').textContent,count);
  assert.match(results(h),/VTMD 410/);assert.match(results(h),/VTMD 205/);
 }
});

test('S06/S19: only Back and Refresh retain archive filters, never a fresh open or identity reset',async()=>{
 const h=harness();await h.window.PAWS_SWAP.openQueue();
 h.node('[data-queue-archive]').onclick();select(h,'[data-queue-year]',year(-1));select(h,'[data-queue-filter]','completed');select(h,'[data-queue-search]','VTMD 101');
 await h.node('[data-queue-refresh]').onclick();
 await h.window.PAWS_SWAP.openDetail('request');await h.node('[data-queue]').onclick();
 assert.equal(h.node('[data-queue-year]').value,year(-1));assert.equal(h.node('[data-queue-search]').value,'VTMD 101');
 assert.equal(h.node('[data-queue-filter]').value,'completed');assert.match(results(h),/VTMD 101/);
 h.node('[data-close]').onclick();await h.window.PAWS_SWAP.openQueue();
 assert.equal(h.node('[data-queue-year-field]').hidden,true);assert.equal(h.node('[data-queue-search]').value,'');
 assert.equal(h.node('[data-queue-filter]').value,'all');assert.match(results(h),/Old awaiting me/);
 select(h,'[data-queue-search]','Cardiology');h.window.PAWS_SWAP.reset();
 await h.window.PAWS_SWAP.openDetail('request');await h.node('[data-queue]').onclick();
 assert.equal(h.node('[data-queue-search]').value,'');assert.match(results(h),/Old awaiting me/);
});

test('S12/S19: Back retains the loaded rows so the last viewed request remains reachable',async()=>{
 const rows=Array.from({length:53},(_,i)=>({...rowsFixture()[0],requestId:'load'+i}));
 const h=harness({rows});await h.window.PAWS_SWAP.openQueue();
 h.node('[data-queue-more]').onclick();h.node('[data-queue-more]').onclick();
 await h.window.PAWS_SWAP.openDetail('request');await h.node('[data-queue]').onclick();
 assert.match(results(h),/data-request="load52"/);assert.equal(h.node('[data-queue-more]').hidden,true);
});

test('S05/S19: override-only requires a reason, confirmation, and the apply gate',async()=>{
 const detail={request:{...rowsFixture()[2],original:{}},capabilities:{canDecide:true,requiresOverride:true,canOverride:true,decisions:['approve','reject','push_back']},workflow:{available:true,verified:true,stages:[]}};
 const h=harness({detail});const calls=[];h.window.UCVM_PAWS_DATA.decideSwap=async(id,payload)=>calls.push({id,...payload});
 await h.window.PAWS_SWAP.openDetail('override');
 const approve=h.node('[data-decision="approve"]');await approve.onclick();
 assert.match(h.node('[data-error]').textContent,/override reason is required/i);
 h.node('[data-override]').value='Synthetic exception';await approve.onclick();
 assert.equal(calls.length,0);assert.match(h.node('[data-action-review]').innerHTML,/Confirm Override &amp; apply/);
 await h.node('[data-confirm-action]').onclick();assert.equal(calls.length,1);
 assert.equal(calls[0].overrideReason,'Synthetic exception');assert.equal(calls[0].expectedRevision,1);
 h.window.UCVM_PAWS_DATA.swapCapabilities=async()=>({writeCapabilities:{swapRequest:true,swapDecision:true,swapApply:false}});
 await h.window.PAWS_SWAP.openDetail('override');
 assert.match(h.content.innerHTML,/data-decision="approve" disabled/);
 await approve.onclick();assert.equal(calls.length,1);
});

test('S01–S03: Swap Requests title, introduction, search label and placeholder',async()=>{
 const h=harness();await h.window.PAWS_SWAP.openQueue();
 assert.match(h.dialog.innerHTML,/<h2 id="sql-swap-title">Swap Requests<\/h2>/);assert.doesNotMatch(h.dialog.innerHTML,/SWAP &amp; Approvals/);
 assert.ok(h.content.innerHTML.includes('View swap request details and their approval status. Note that changes will not be reflected in the timetable until the approval process is complete.'));
 assert.match(h.content.innerHTML,/<span>Find a Swap Request<\/span><input type="search" data-queue-search placeholder="Search by Course Code, Topic, or Date">/);
 h.node('[data-queue-search]').value='cardiology';h.node('[data-queue-search]').oninput();assert.match(results(h),/VTMD 306/);assert.doesNotMatch(results(h),/VTMD 410/);
 h.node('[data-queue-search]').value='Nov 6';h.node('[data-queue-search]').oninput();assert.match(results(h),/VTMD 410/);assert.doesNotMatch(results(h),/VTMD 306/);
 h.node('[data-queue-search]').value='de la cruz';h.node('[data-queue-search]').oninput();assert.match(results(h),/VTMD 306/,'requester names stay searchable');
 for(const [query,course] of [['306','VTMD 306'],['cardio','VTMD 306'],['vtmd 410','VTMD 410'],[`${startYear}-11-06`,'VTMD 410']]){h.node('[data-queue-search]').value=query;h.node('[data-queue-search]').oninput();assert.match(results(h),new RegExp(course),query);}
});
test('S04–S05: one "Filter by Status" selector with exactly the seven options, driven by server state',async()=>{
 const h=harness();await h.window.PAWS_SWAP.openQueue();
 const options=[...h.content.innerHTML.matchAll(/<option value="([a-z_]+)">([^<]+)<\/option>/g)].map(m=>[m[1],m[2]]);
 assert.deepEqual(options,[['all','All Requests'],['pending_mine','Pending My Approval'],['changes_requested','Changes Requested'],['rejected','Rejected'],['completed','Completed'],['cancelled','Cancelled'],['mine','Submitted by Me']]);
 assert.match(h.content.innerHTML,/<span>Filter by Status<\/span>/);assert.doesNotMatch(h.content.innerHTML,/data-queue-view|data-queue-status/);
 const ids=filter=>{select(h,'[data-queue-filter]',filter);return [...results(h).matchAll(/data-request="([^"]+)"/g)].map(m=>m[1]).sort();};
 assert.deepEqual(ids('pending_mine'),['decide','old-decide'],'only normal decision actions; never all pending, never override-only');
 assert.deepEqual(ids('changes_requested'),['returned']);assert.deepEqual(ids('rejected'),['refused']);
 assert.deepEqual(ids('completed'),['done','no-year-now']);assert.deepEqual(ids('cancelled'),['cancelled']);assert.deepEqual(ids('mine'),['cancelled','mine']);
});
test('S06: current academic year by default (session year), later years included, earlier years in the Archive',async()=>{
 const h=harness();await h.window.PAWS_SWAP.openQueue();
 assert.equal(h.node('[data-queue-heading]').textContent,`Academic year ${year(0)}`);
 assert.match(results(h),/VTMD 211/,'a later academic year is not history');assert.doesNotMatch(results(h),/Old topic|Older topic/);
 assert.match(results(h),/Old awaiting me/,'an earlier-year request awaiting my decision stays visible');
 assert.match(results(h),/Derived current year/,'no snapshot year: May 1 starts the academic year');assert.doesNotMatch(results(h),/Derived earlier year|Old override only/,'override-only is not pending my approval');
 assert.equal(h.node('[data-queue-year-field]').hidden,true);
 h.node('[data-queue-archive]').onclick();
 assert.equal(h.node('[data-queue-year-field]').hidden,false);assert.equal(h.node('[data-queue-archive]').textContent,'Back to Current Requests');
 assert.match(results(h),/Old topic/);assert.match(results(h),/Older topic/);assert.doesNotMatch(results(h),/VTMD 306/);
 assert.match(results(h),/Derived earlier year/);assert.match(results(h),/Old override only/,'override-only earlier requests remain reachable in the Archive');
 select(h,'[data-queue-year]',year(-1));assert.match(results(h),/Derived earlier year/,'archive year selection uses the derived year');select(h,'[data-queue-year]','');
 select(h,'[data-queue-year]',year(-2));assert.match(results(h),/Older topic/);assert.doesNotMatch(results(h),/Old topic/);assert.equal(h.node('[data-queue-count]').textContent,'1 result');
 h.node('[data-queue-reset]').onclick();assert.equal(h.node('[data-queue-heading]').textContent,`Academic year ${year(0)}`);
});
test('S07–S10: plain result count and the four-column table with original session date and time',async()=>{
 const h=harness();await h.window.PAWS_SWAP.openQueue();
 assert.equal(h.node('[data-queue-count]').textContent,'10 results');
 select(h,'[data-queue-filter]','rejected');assert.equal(h.node('[data-queue-count]').textContent,'1 result');
 h.node('[data-queue-search]').value='no such request';h.node('[data-queue-search]').oninput();assert.equal(h.node('[data-queue-count]').textContent,'0 results');
 h.node('[data-queue-reset]').onclick();
 const table=results(h);
 assert.match(table,/<th scope="col">Session Details<\/th><th scope="col">Status<\/th><th scope="col">Requested By<\/th><th scope="col">Submission Date<\/th><th scope="col"><span class="sql-swap-visually-hidden">Details<\/span><\/th>/);
 assert.doesNotMatch(table,/>Action</);assert.doesNotMatch(table,/>Open</);assert.match(table,/>View Full Details</);
 assert.ok(table.includes(`<strong>VTMD 306</strong><span>Cardiology</span><small>${new Intl.DateTimeFormat('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(startYear,10,5)))} · 09:00–10:50</small>`));
 assert.match(table,/09:00–10:50/);assert.match(table,/Time not available/,'missing snapshot times are never invented');
 assert.match(table,/<td>Oct 23, 2026<\/td>/,'submission date only, in Calgary time (05:30 UTC is the previous evening)');
 assert.doesNotMatch(table,/\d{1,2}:\d{2} (AM|PM)/);
});
test('S11: one meaningful status badge per actual stage, with no redundant secondary text',async()=>{
 const h=harness();await h.window.PAWS_SWAP.openQueue();const table=results(h);
 for(const text of ['Pending LAB Approval','Pending ADFAD Approval','Pending ADC Approval','Pending Instructor Review','Changes Requested','Completed','Rejected','Cancelled'])assert.ok(table.includes(`>${text}</span>`),text);
 assert.doesNotMatch(table,/Pending review|Awaiting |HICC\/Course Coordinator/);
 assert.match(table,/<small>Override only<\/small>/);
});
test('S12: Load More replaces Previous/Next, and the count covers every matching request',async()=>{
 const rows=Array.from({length:30},(_,i)=>({...base,requestId:'r'+i,courseCode:'VTMD '+(500+i),topic:'Topic '+i,date:`${startYear}-11-05`,academicYear:year(0),status:'pending',nextStage:'adfa',requesterName:'Hall, David'}));
 const h=harness({rows});await h.window.PAWS_SWAP.openQueue();
 assert.doesNotMatch(h.content.innerHTML,/data-queue-previous|data-queue-next/);
 assert.equal(h.node('[data-queue-count]').textContent,'30 results');assert.equal((results(h).match(/data-request=/g)||[]).length,25);assert.equal(h.node('[data-queue-more]').hidden,false);
 h.node('[data-queue-more]').onclick();assert.equal((results(h).match(/data-request=/g)||[]).length,30);assert.equal(h.node('[data-queue-more]').hidden,true);
 const few=harness();await few.window.PAWS_SWAP.openQueue();assert.equal(few.node('[data-queue-more]').hidden,true,'hidden when everything fits');
});
test('S13–S18: Swap Request Details with the approval progress indicator and Requester Notes',async()=>{
 const h=harness();await h.window.PAWS_SWAP.openDetail('request');const html=h.content.innerHTML;
 assert.match(h.dialog.innerHTML,/<h2 id="sql-swap-title">Swap Request Details<\/h2>/);assert.doesNotMatch(h.dialog.innerHTML+html,/SWAP request &amp; approvals|SWAP & Approvals/);
 assert.ok(html.includes(`${new Intl.DateTimeFormat('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(startYear,10,6)))} · 13:00–14:00`));assert.match(html,/>Pending ADFAD Approval<\/span>/);
 assert.match(html,/aria-label="Approval progress"/);
 assert.match(html,/data-stage="target" data-state="approved"[^]*?<strong>Instructor Review<\/strong><span class="sql-swap-step-state">Approved<\/span><small>Petrov, Rowan · Oct 25, 2026<\/small>/);
 assert.match(html,/data-stage="adc" data-state="changes_requested"[^]*?Changes requested<\/span>[^]*?<b>Changes requested:<\/b> Pick another &lt;room&gt;/);
 assert.match(html,/data-stage="lab" data-state="bypassed"[^]*?>Bypassed</);assert.doesNotMatch(html,/data-stage="lab" data-state="bypassed"[^<]*<span[^>]*>[^<]*<\/span><div><strong>LAB Approval<\/strong><span class="sql-swap-step-state">Approved/);
 assert.match(html,/data-stage="adfa" data-state="current" aria-current="step"[^]*?Awaiting approval/);
 assert.ok(html.indexOf('aria-label="Approval progress"')<html.indexOf('<h3>Requester Notes</h3>'),'notes sit below the progress indicator');
 assert.match(html,/<h3>Requester Notes<\/h3><p class="sql-swap-request-note">Covering a conference\.<\/p>/);
 assert.match(html,/<h3>Requested changes<\/h3>/);assert.doesNotMatch(html,/<strong>Requester note:<\/strong>/);
 assert.match(html,/<details class="sql-swap-history">/);
});
test('S18 empty state and S19 actions: Back to All Swap Requests, Close, authorized decisions preserved',async()=>{
 const h=harness();await h.window.PAWS_SWAP.openDetail('request');const html=h.content.innerHTML;
 assert.match(html,/<button type="button" data-queue>Back to All Swap Requests<\/button><button type="button" data-close-detail>Close<\/button><button type="button" class="sql-swap-quiet" data-detail-refresh>Refresh<\/button>/);
 for(const decision of ['approve','reject','push_back'])assert.match(html,new RegExp(`data-decision="${decision}"`));
 h.node('[data-close-detail]').onclick();assert.equal(h.dialog.open,false,'Close returns to the PAWS workspace');
 const empty=harness();const detail={request:{status:'pending',nextStage:'adfa',note:'',changes:{room:'A'},original:{}},capabilities:{},workflow:{available:false},history:[],revisions:[]};
 const e=harness({detail});await e.window.PAWS_SWAP.openDetail('request');assert.match(e.content.innerHTML,/No notes were provided\./);
});
test('S19: Back restores the request list with its filters',async()=>{
 const h=harness();await h.window.PAWS_SWAP.openQueue();
 h.node('[data-queue-search]').value='VTMD';h.node('[data-queue-search]').oninput();select(h,'[data-queue-filter]','completed');
 await h.window.PAWS_SWAP.openDetail('request');await h.node('[data-queue]').onclick();
 assert.equal(h.node('[data-queue-filter]').value,'completed');assert.equal(h.node('[data-queue-search]').value,'VTMD');assert.match(results(h),/VTMD 208/);assert.doesNotMatch(results(h),/VTMD 306/);
});
test('S01: the Workflows entry reads Swap Requests only in the standard presentation, keeping the navigation icon',async()=>{
 const h=harness();h.presentationChanged();
 assert.equal(h.navLabel.textContent,'Swap Requests');assert.equal(h.navButton['aria-label'],'Swap Requests');assert.equal(h.navButton.title,'Swap Requests');
 const d=harness({standard:false});d.presentationChanged();assert.equal(d.navLabel.textContent,'SWAP & Approvals');
});
test('the Developer presentation keeps the original queue and detail exactly',async()=>{
 const h=harness({standard:false});await h.window.PAWS_SWAP.openQueue();
 assert.match(h.dialog.innerHTML,/SWAP &amp; Approvals/);assert.match(h.content.innerHTML,/data-queue-view/);assert.match(h.content.innerHTML,/data-queue-previous/);assert.doesNotMatch(h.content.innerHTML,/Find a Swap Request/);
 await h.window.PAWS_SWAP.openDetail('request');assert.match(h.dialog.innerHTML,/SWAP request &amp; approvals/);assert.match(h.content.innerHTML,/aria-label="Approval flow"/);assert.match(h.content.innerHTML,/>SWAP & Approvals<\/button>/);assert.doesNotMatch(h.content.innerHTML,/Requester Notes|Back to All Swap Requests/);
});
