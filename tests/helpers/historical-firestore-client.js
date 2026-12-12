'use strict';
const {execFileSync}=require('node:child_process');
const path=require('node:path');
const {compileFunction}=require('node:vm');

// Historical regression fixtures only. Never fall back to a mutable working-tree
// writer if the original commit isn't available (CI already fetches full history).
const product='4cff1327224dadc4fa8787fbc9dea0644f45d9a8';
const retired=['approval-workflow.js','faculty-swap-safe.js','faculty-swap-handoff.js','index-maintenance.js','derived-index-health.js'];
const sources=new Map();
function historicalClient(file){
 if(!retired.includes(file))throw Error('Unexpected historical fixture: '+file);
 if(!sources.has(file))sources.set(file,execFileSync('git',['show',product+':frontend/scripts/'+file],{
  cwd:path.resolve(__dirname,'../..'),encoding:'utf8'
 }));
 return sources.get(file);
}
function historicalIndex(file){
 if(!['index-maintenance.js','derived-index-health.js'].includes(file))throw Error('Not a legacy index module');
 const fixture={exports:{}};
 compileFunction(historicalClient(file),['module','require'],{filename:'historical/'+file})(fixture,name=>{
  if(name!=='./data-index.js')throw Error('Unknown legacy index dependency: '+name);
  return require('../../frontend/scripts/data-index.js');
 });
 return fixture.exports;
}
module.exports={retired,historicalClient,historicalIndex};
