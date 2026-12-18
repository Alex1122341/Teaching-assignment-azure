(function(root,factory){
 'use strict';const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.PAWS_WORKSPACE_NAVIGATION=api;
})(typeof window==='undefined'?null:window,function(){
 'use strict';
 const mounted=new WeakMap();
 // Decorative, monochrome outlines inherit the link's light/dark/active color.
 const iconPaths=Object.freeze({
  calendar:['M4 5h16v15H4zM8 3v4m8-4v4M4 10h16m-11 5h2m3 0h2'],
  assignments:['M8 5H5v16h14V5h-3M9 3h6v4H9zM8 12l1.5 1.5L12 11m2 2h2m-8 4h8'],
  ccc:['M4 8h16v11H4zM9 8V5h6v3m-3 3v5m-2.5-2.5h5'],
  hicc:['M9 3h6v5H9zM3 16h6v5H3zm12 0h6v5h-6zM12 8v4m-6 4v-4h12v4'],
  visc:['M12 3l6 4v7l-6 4-6-4V7zM9 11l2 2 4-4m-3 9v3'],
  faculty:['M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM5 21v-2a7 5 0 0 1 14 0v2'],
  swap:['M4 8h15m-4-4 4 4-4 4m5 4H5m4-4-4 4 4 4'],
  afc:['M10 5H4v14h6m3-7h8m-4-4 4 4-4 4'],
  history:['M4 6v5h5M4.5 10A8 8 0 1 1 5 17m7-9v5l3 2'],
  users:['M9 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm-6 16v-2a6 5 0 0 1 12 0v2M16 4a3 3 0 0 1 0 6m2 3a5 4 0 0 1 3 4v3'],
  rules:['M3 5c4-1 7 0 9 2 2-2 5-3 9-2v14c-4-1-7 0-9 2-2-2-5-3-9-2zM12 7v14'],
  reports:['M3 4v16h18M7 16v-4m5 4V8m5 8V5'],
  password:['M14 3a5 5 0 1 1-3 9l-6 7H3v-3l6-6a5 5 0 0 1 5-7zm2 4h.01']
 });
 function drawIcon(doc,key){
  const paths=Object.hasOwn(iconPaths,key)?iconPaths[key]:null;
  if(!paths)return null;
  const svg=doc.createElementNS('http://www.w3.org/2000/svg','svg');
  for(const [attr,value] of Object.entries({viewBox:'0 0 24 24',width:'21',height:'21',fill:'none',stroke:'currentColor','stroke-width':'1.7','stroke-linecap':'round','stroke-linejoin':'round',focusable:'false'}))svg.setAttribute(attr,value);
  for(const outline of paths){
   const path=doc.createElementNS('http://www.w3.org/2000/svg','path');
   path.setAttribute('d',outline);
   svg.append(path);
  }
  return svg;
 }
 function layoutFor(width,expanded,tasksOpen){
  const drawer=expanded&&width<1600,rail=width<1100?0:expanded&&!drawer?224:64;
  return {rail,drawer,tasksOverlay:width<1600||(tasksOpen&&width-rail-320<1000)};
 }
 // Presentation only: the caller owns permitted entry nodes and their handlers.
 function mount({document:doc,window:win,groups,header,globalNodes,pageTitle='Teaching Schedule',shellClass='paws-calendar-shell',backgroundSelector='.ucalgary-masthead,.test-banner,.filter-bar-wrap,.main-content,.bottom-bar,.workspace-tasks',measureHeader=false}){
  if(mounted.has(doc))return mounted.get(doc);
  const body=doc.body,create=(tag,className,text)=>{const n=doc.createElement(tag);n.className=className;if(text)n.textContent=text;return n;};
  let expanded=win.innerWidth>=1600,signedIn=false,lastTasks=false,inertNodes=[];
  const nav=create('aside','paws-navigation');nav.id='paws-navigation';nav.setAttribute('aria-label','PAWS navigation');nav.hidden=true;
  const brand=create('div','paws-navigation-brand','PAWS');brand.append(create('small','','UCVM workspace'));nav.append(brand);
  const close=create('button','paws-navigation-close','Close navigation');close.type='button';close.setAttribute('aria-label','Close navigation');nav.append(close);
  const menu=create('button','paws-navigation-toggle','☰');menu.type='button';menu.setAttribute('aria-label','Open navigation');menu.setAttribute('aria-controls',nav.id);menu.disabled=true;header.prepend(menu);
  const sections=[],destinations=create('nav','paws-navigation-destinations');destinations.setAttribute('aria-label','Main');nav.append(destinations);
  for(const {label,entries} of groups){
   const section=create('section','paws-navigation-section'),heading=create('h2','',label);section.append(heading);
   for(const {node,icon} of entries){
    const text=node.textContent.trim();node.title=text;node.setAttribute('aria-label',text);
    const symbol=create('span','paws-navigation-icon');symbol.setAttribute('aria-hidden','true');
    const svg=drawIcon(doc,icon);if(svg)symbol.append(svg);else symbol.textContent=icon;
    const name=create('span','paws-navigation-label',text);node.replaceChildren(symbol,name);
    // Existing dialog handlers capture the focused element as their return target.
    // Focus the surviving trigger before a narrow drawer hides its launcher.
    node.addEventListener('click',()=>{if(body.classList.contains('paws-navigation-drawer'))setExpanded(false);menu.focus();},true);
    section.append(node);
   }
   destinations.append(section);sections.push({section,entries});
  }
  const global=create('div','paws-global-actions');for(const node of globalNodes)if(node)global.append(node);header.append(global);
  const title=create('h1','paws-page-title',pageTitle);header.insertBefore(title,global);
  const scrim=create('button','paws-navigation-scrim');scrim.type='button';scrim.hidden=true;scrim.setAttribute('aria-label','Close navigation');body.append(nav,scrim);
  body.classList.add(shellClass);
  function restoreBackground(){for(const [node,wasInert] of inertNodes)node.inert=wasInert;inertNodes=[];}
  function layout(){
   // Business dialogs keep their existing modal controller and focus ownership.
   if(doc.querySelector('.modal-container.open,.afc-timetable-panel:not([hidden]),.leadership-directory-overlay:not([hidden]),.ccc-schedule-overlay:not([hidden]),dialog[open]'))expanded=false;
   const taskOpen=body.classList.contains('workspace-tasks-open'),state=layoutFor(win.innerWidth,expanded,taskOpen);
   lastTasks=taskOpen;restoreBackground();
   body.classList.toggle('paws-navigation-expanded',expanded&&signedIn);
   body.classList.toggle('paws-navigation-drawer',state.drawer&&signedIn);
   body.classList.toggle('paws-tasks-overlay',state.tasksOverlay);
   nav.hidden=!signedIn||(state.rail===0&&!expanded);scrim.hidden=!(signedIn&&state.drawer);
   close.hidden=!(signedIn&&expanded);menu.setAttribute('aria-expanded',String(expanded&&signedIn));menu.setAttribute('aria-label',expanded?'Collapse navigation':'Open navigation');
   if(signedIn&&state.drawer){
    nav.setAttribute('role','dialog');nav.setAttribute('aria-modal','true');
    for(const node of doc.querySelectorAll(backgroundSelector)){inertNodes.push([node,node.inert]);node.inert=true;}
    if(!nav.contains(doc.activeElement))close.focus();
   }else{nav.removeAttribute('role');nav.removeAttribute('aria-modal');}
   body.style.setProperty('--paws-header-height',(measureHeader?header:header.parentElement).getBoundingClientRect().height+'px');
  }
  function setExpanded(value,restore=true){expanded=value;layout();if(value&&body.classList.contains('paws-navigation-drawer'))close.focus();else if(restore)menu.focus();}
  menu.onclick=()=>setExpanded(!expanded);close.onclick=()=>setExpanded(false);scrim.onclick=()=>setExpanded(false);
  nav.addEventListener('keydown',event=>{
   if(event.key==='Escape'){event.preventDefault();setExpanded(false);}
   if(event.key==='Tab'&&body.classList.contains('paws-navigation-drawer')){
    const items=[...nav.querySelectorAll('button:not([disabled]),a[href]')].filter(n=>n.getClientRects().length),first=items[0],last=items.at(-1);
    if(event.shiftKey&&doc.activeElement===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&doc.activeElement===last){event.preventDefault();first.focus();}
   }
  });
  win.addEventListener('resize',layout);
  const observer=new win.MutationObserver(()=>{if(lastTasks!==body.classList.contains('workspace-tasks-open'))layout();});observer.observe(body,{attributes:true,attributeFilter:['class']});
  if(win.ResizeObserver)new win.ResizeObserver(layout).observe(header);
  const api=Object.freeze({sync(active){signedIn=Boolean(active);menu.disabled=!signedIn;if(!signedIn)expanded=false;for(const {section,entries} of sections)section.hidden=entries.every(({node})=>node.hidden||node.classList.contains('hidden'));layout();}});
  mounted.set(doc,api);layout();return api;
 }
 return Object.freeze({layoutFor,mount});
});
