/* Shared Firebase identity and faculty portal helpers for Spark Basic Mode. */
window.UCVM=(()=>{
 const config={apiKey:'AIzaSyDS9VE2zTXv0656_Mh0uDXB67-mZ5Y_LkY',authDomain:'tester-teaching.firebaseapp.com',projectId:'tester-teaching',storageBucket:'tester-teaching.firebasestorage.app',messagingSenderId:'566638053186',appId:'1:566638053186:web:90e04b52251c4b859baadb'};
 const rawRole=r=>String((r&&typeof r==='object'?r.role:r)||'').toLowerCase();
 const role=r=>({owner:'adfa_general',administrator:'adfa_regular',other_office:'other_office',adfa_general:'adfa_general',adfa_regular:'adfa_regular',admin:'adfa_regular',editor:'faculty',viewer:'faculty'}[rawRole(r)]||rawRole(r));
 const admin=p=>['developer','adfa_general','adfa_regular'].includes(role(p?.role));
 const general=p=>['developer','adfa_general'].includes(role(p?.role));
 // BETA-R4D-12B2A1: Dashboard navigation capability. Administrators reach the
 // administrative Dashboard; faculty/hicc/visc reach the same page in its
 // server-authorized self-service form ("My Faculty Profile"). Server authorization
 // stays authoritative - this is navigation convenience only.
 // `other_office` is retired in the current PAWS architecture and must fail closed
 // at this explicit capability boundary even though legacy UCVM.admin() still knows it.
 const DASHBOARD_ROLES=['developer','adfa_general','adfa_regular','faculty','hicc','visc'];
 function canOpenFacultyDashboard(p){const shared=typeof window!=='undefined'&&window.PAWS_FACULTY_ROUTE_ACCESS;return shared?shared.canOpenFacultyDashboard(p):DASHBOARD_ROLES.includes(role(p?.role));}
 // Match the Teaching Assignments route and its office contribution access.
 function canOpenTeachingAssignments(p){const shared=typeof window!=='undefined'&&window.PAWS_FACULTY_ROUTE_ACCESS;return shared?shared.canOpenTeachingAssignments(p):['developer','owner','administrator','admin','adfa_general','adfa_regular','hicc','visc','faculty','adc','lab'].includes(rawRole(p?.role||p?.baseRole).trim());}
 const label=r=>({developer:'Developer',owner:'ADFAD Owner',adfa_general:'ADFAD Owner',administrator:'ADFAD Admin',adfa_regular:'ADFAD Admin',admin:'ADFAD Admin',other_office:'Other Office',published_office_reader:'Other Office',hicc:'HICC',visc:'VISC',faculty:'Faculty',editor:'Faculty',viewer:'Faculty'}[rawRole(r)]||rawRole(r));
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const number=v=>{if(v===undefined||v===null||v==='')return null;const n=Number(v);return Number.isFinite(n)?n:null};
 function installWeekTimeAlignmentFix(){if(document.getElementById('ucvm-week-time-alignment-fix'))return;const style=document.createElement('style');style.id='ucvm-week-time-alignment-fix';style.textContent='.tg-track{top:0!important;bottom:0!important}.tg-block{position:absolute!important}';document.head.appendChild(style)}
 function installStableWeekLanes(){
  const keyFor=b=>(b.querySelector('.tg-block-l1')?.textContent||b.dataset.sessionId||'').trim().toLowerCase();
  const alignColumn=col=>{
   const items=[...col.querySelectorAll('.tg-block')].map(block=>{const start=parseFloat(block.style.top),height=parseFloat(block.style.height);return{block,key:keyFor(block),start,end:start+height,lane:0}}).filter(x=>Number.isFinite(x.start)&&Number.isFinite(x.end)).sort((a,b)=>a.start-b.start||a.end-b.end);
   if(!items.length)return;
   const preferred=new Map();let group=[],groupMaxEnd=-Infinity;
   const flush=()=>{
    if(!group.length)return;
    if(group.length===1){const x=group[0];x.block.style.left='2px';x.block.style.right='auto';x.block.style.width='calc(100% - 4px)';group=[];groupMaxEnd=-Infinity;return}
    const laneEnds=[];
    group.forEach(x=>{let lane=-1,p=preferred.get(x.key);if(Number.isInteger(p)&&(laneEnds[p]??-Infinity)<=x.start+0.0001)lane=p;if(lane<0)lane=laneEnds.findIndex(end=>end<=x.start+0.0001);if(lane<0)lane=laneEnds.length;laneEnds[lane]=x.end;x.lane=lane;if(!preferred.has(x.key))preferred.set(x.key,lane)});
    const laneCount=Math.max(1,laneEnds.length),laneWidth=100/laneCount;
    group.forEach(x=>{x.block.style.left=`calc(${x.lane*laneWidth}% + 2px)`;x.block.style.right='auto';x.block.style.width=`calc(${laneWidth}% - 4px)`});
    group=[];groupMaxEnd=-Infinity;
   };
   items.forEach(x=>{if(group.length&&x.start>=groupMaxEnd-0.0001)flush();group.push(x);groupMaxEnd=Math.max(groupMaxEnd,x.end)});flush();
  };
  let queued=false;const align=()=>document.querySelectorAll('.tg-day-col').forEach(alignColumn);const queue=()=>{if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;align()})};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',queue,{once:true});else queue();
  new MutationObserver(m=>{if(m.some(x=>[...x.addedNodes].some(n=>n.nodeType===1&&(n.matches?.('.tg-day-col,.tg-block')||n.querySelector?.('.tg-day-col,.tg-block')))))queue()}).observe(document.documentElement,{childList:true,subtree:true});
 }
 // Office pages import the same role helpers without installing Calendar observers.
 if(typeof document!=='undefined'&&document.getElementById('calendar-body')){installWeekTimeAlignmentFix();installStableWeekLanes();}
 let persistenceStarted=false;
 function sharedDatabase(){
  const db=firebase.firestore();
  if(!persistenceStarted){
   persistenceStarted=true;
   db.enablePersistence({synchronizeTabs:true}).catch(e=>{
    if(!['failed-precondition','unimplemented'].includes(e?.code))console.warn('[firestore persistence]',e);
   });
  }
  return db;
 }
 function init(){
  if(!firebase.apps.length)firebase.initializeApp(config);
  const auth=firebase.auth();
  if(window.UCVMSessionGuard)window.UCVMSessionGuard.start(auth);
  if(window.UCVM_EFFECTIVE_ACCESS)window.UCVM_EFFECTIVE_ACCESS.start(auth);
  return {auth,get db(){return sharedDatabase();}};
 }
 // BETA-R4D-9H: the landing-reset hook existed only to clear the retired automatic-landing
 // marker on sign-out. It is neutered rather than deleted so no auth-state listener can
 // re-arm or re-trigger a redirect. Legacy sessionStorage is cleared directly by
 // clearLegacyAdminLanding() on every ready() call instead.
 function installLandingReset(){}
 async function enrichFacultyIdentity(user,p){
  if(admin(p))return null;
  const facultyId=String(p?.facultyId||'').trim();
  if(!facultyId)return null;
  try{
   if(!window.UCVM_PAWS_DATA)return null;
   const detail=await window.UCVM_PAWS_DATA.dashboardFacultyById(facultyId),f=detail?.faculty;
   if(!f)return null;
   const name=String(f.displayName||p.instructor||p.name||'').trim();
   if(name)p.instructor=name;
   p.facultyDirectoryMatch={id:facultyId,email:String(f.email||'').trim(),name};
   return p.facultyDirectoryMatch;
  }catch(_){return null}
 }
 function clearLegacyAdminLanding(){
  try{
   if(typeof sessionStorage!=='undefined'&&typeof sessionStorage.removeItem==='function')sessionStorage.removeItem('ucvm-admin-default-landing');
  }catch(_){}
  if(typeof window!=='undefined')window.__ucvmAdminLandingScheduled=false;
 }
 // BETA-R4D-9H: administrators keep the Timetable as their landing page. Dashboard is an
 // explicit, user-initiated destination (faculty-dashboard-btn / UCVM.admin()), never an
 // automatic redirect. Automatic admin landing was retired because it aborted timetable
 // initialization (ready() returned false) and left the gate stuck on "Checking your
 // timetable access..." before bouncing the user to faculty-admin.html.
 // Retained as a no-op so any stale/session-restored caller cannot schedule a redirect,
 // and to clear legacy sessionStorage left behind by older releases.
 function scheduleAdminLanding(){clearLegacyAdminLanding();return false}
 async function ready(user,p){if(window.__ucvmSessionGuard?.blocked)return false;if(!p?.active){const error=new Error('This account is inactive.');error.code='ACCOUNT_INACTIVE';throw error}if(p.mustChangePassword){location.replace('password.html');return false}installLandingReset();clearLegacyAdminLanding();return true}
 return {config,role,admin,general,canOpenFacultyDashboard,canOpenTeachingAssignments,label,esc,number,init,ready,enrichFacultyIdentity};
})();

// W1D authority containment: legacy Firestore approval and Faculty/DOE writers
// are not dynamically loaded on any Beta entry point. Keep these modules only as
// dormant compatibility artifacts until the trusted API replacement ships.
