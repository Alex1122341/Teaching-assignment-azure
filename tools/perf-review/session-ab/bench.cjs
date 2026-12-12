'use strict';
const fs=require('node:fs'), assert=require('node:assert/strict'), cp=require('node:child_process');
const beta='ac4f9c35e758b22fb351ffd555b5a0d04e278c4f';
assert.equal(cp.execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),beta);
const root=process.cwd()+'/server/';
const {createSqlSessionRepository}=require(root+'src/data/sql-session-repository');
const {facultyDisplayNameSql}=require(root+'src/data/faculty-display-name');
const candidateRoot=process.env.AB_PRODUCT_ROOT;
const candidateRepo=candidateRoot?require(candidateRoot+'/server/src/data/sql-session-repository').createSqlSessionRepository:null;
const normalized=sql=>[sql.replace(/\s+/g,' ').trim(),sql.match(/N?'(?:''|[^'])*'/g)];

const read=file=>fs.readFileSync('database/azure-sql/'+file,'utf8');
const base=read('001_foundation.sql');
function table(src,name){
 const at=src.indexOf('CREATE TABLE paws.'+name+' '),end=src.indexOf('\n);',at);
 assert(at>=0&&end>at);
 return src.slice(at,end+3).replace(/,\n +CONSTRAINT FK_(Faculty_ImportBatch|Session_Course) [^\n]+/g,'');
}
const source=read('066_sessional_and_doe_summary_source.sql');
const schema=['CREATE SCHEMA paws AUTHORIZATION dbo;',...['Faculty','Session','SessionAssignment'].map(t=>table(base,t)),
 source.match(/CREATE UNIQUE INDEX UX_SessionAssignment[^;]*;/)[0],
 source.match(/CREATE TABLE paws\.SessionalAssignment\([\s\S]*?\n \);/)[0],
 read('002_calendar_view.sql'),fs.readFileSync(__dirname+'/fixture.sql','utf8')];
const index='CREATE INDEX IX_AB_Cover ON paws.SessionAssignment(SessionId,SessionAssignmentId) INCLUDE(FacultyId,SourceFacultyName,TeachingRole);';
const office={includeAssignmentTargets:true,includeBatchEditToken:true},year={academicYear:'2026-27'};
const cases={
 office,year:{...year,...office},report:{...year,includeAssignmentTargets:true,includeUnresolvedAssignmentLabels:true},
 basic:year,date:{...office,start:'2026-05-02',end:'2026-05-03'},
 faculty:{facultyId:'00000000-0000-0000-0000-000000000001'},
 snapshot:{...office,sessionId:'00000000-0000-0000-0000-000000002711'}
};
function rewrite(sql,o){
 if(o.sessionId||o.facultyId||o.start||o.end)return sql;
 const start=sql.indexOf('COALESCE((SELECT STRING_AGG('),stop=sql.indexOf('CASE WHEN EXISTS(SELECT 1 FROM paws.SessionalAssignment contributor',start);
 assert(start>=0&&stop>start);
 const count='(SELECT COUNT_BIG(*) FROM paws.SessionAssignment unresolved WHERE unresolved.SessionId = c.SessionId AND unresolved.FacultyId IS NULL)';
 assert.equal(sql.includes(count),Boolean(o.includeAssignmentTargets));
 const join=`FROM paws.vCalendarSession c
 LEFT JOIN (
   SELECT sn.SessionId,
    STRING_AGG(CASE WHEN matched.SessionAssignmentId IS NULL THEN CONVERT(nvarchar(max),
     COALESCE(NULLIF(${facultyDisplayNameSql()},N''),LTRIM(RTRIM(REPLACE(sn.SourceFacultyName,N',',N' '))))) END,N'; ')
     WITHIN GROUP (ORDER BY sn.SessionAssignmentId) AS InstructorNames,
    COUNT_BIG(CASE WHEN sn.FacultyId IS NULL THEN 1 END) AS UnresolvedCount
   FROM paws.SessionAssignment sn
   LEFT JOIN paws.Faculty f ON f.FacultyId=sn.FacultyId
   LEFT JOIN (SELECT DISTINCT SessionId,SessionAssignmentId FROM paws.SessionalAssignment
              WHERE SessionAssignmentId IS NOT NULL) matched
     ON matched.SessionId=sn.SessionId AND matched.SessionAssignmentId=sn.SessionAssignmentId
   GROUP BY sn.SessionId
 ) projected ON projected.SessionId=c.SessionId`;
 return (sql.slice(0,start)+'COALESCE(projected.InstructorNames, '+sql.slice(stop))
  .replace(count,'COALESCE(projected.UnresolvedCount,CONVERT(bigint,0))').replace('FROM paws.vCalendarSession c',join);
}
async function generate(){
 const queries={};
 for(const [key,o] of Object.entries(cases)){
  await createSqlSessionRepository({query:async(A,params)=>{
   const B=rewrite(A,o);
   assert.equal(A!==B,['office','year','report','basic'].includes(key));
   for(const sql of [A,B]){
    assert.match(sql,/FROM paws\.vCalendarSession c/);
    assert(!sql.includes('FROM paws.Session '));
    assert.equal(sql.slice(sql.indexOf('(SELECT contributor.ContributorName'),sql.indexOf(' AS assignmentsJson,')),A.slice(A.indexOf('(SELECT contributor.ContributorName'),A.indexOf(' AS assignmentsJson,')));
    assert.equal(sql.slice(sql.lastIndexOf('ORDER BY c.SessionDate')),A.slice(A.lastIndexOf('ORDER BY c.SessionDate')));
   }
   queries[key]={A,B,params};return [];
  }}).list(o);
 }
 return queries;
}
async function run(queries){
 const sql=require(root+'node_modules/mssql');
 assert(/^\d+$/.test(process.env.AB_PORT)&&/^Synthetic-[a-f0-9-]+!Aa1$/.test(process.env.AB_PASSWORD));
 const pool=await new sql.ConnectionPool({server:'127.0.0.1',port:Number(process.env.AB_PORT),database:'SyntheticSessionAB',
 user:'sa',password:process.env.AB_PASSWORD,options:{trustServerCertificate:true},pool:{max:1,min:0}}).connect();
 try{
  for(const stmt of schema)await pool.request().batch(stmt);
  const refs={};
  for(const indexed of [false,true]){
   if(indexed)await pool.request().batch(index);
   for(const [key,o] of Object.entries(cases)){
    const {A,B,params}=queries[key];
    const order=A===B?['A','A','A','A','A','A','A']:['A','B','A','B','B','A','A','B','B','A','A','B','B','A'];
    for(const [i,arm] of order.entries()){
     const req=pool.request(),messages=[];
     req.on('info',m=>messages.push(m.message));
     for(const [k,v] of Object.entries(params))req.input(k,k==='academicYear'?sql.NVarChar(32):k.endsWith('Id')?sql.UniqueIdentifier:sql.Date,v);
     let raw,wall;
     const runner=arm==='B'&&candidateRepo?candidateRepo:createSqlSessionRepository;
     const result=await runner({query:async(q,p)=>{
      if(arm==='B'&&candidateRepo)assert.deepEqual(normalized(q),normalized(B));else assert.equal(q,A);assert.deepEqual(p,params);
      const t=performance.now();
      raw=(await req.query("EXECUTE AS USER='FixtureReader'; SET STATISTICS IO ON; SET STATISTICS TIME ON;\n"+
       (arm==='A'?A:candidateRepo?q:B)+";\nSET STATISTICS TIME OFF; SET STATISTICS IO OFF; REVERT;")).recordset.map(x=>({...x}));
      wall=performance.now()-t;
      return raw;
     }}).list(o);
     assert(raw.length>0,key+' has empty fixture');
     const expected={office:1960,year:1951,basic:1951,report:1951,date:15,snapshot:1};
     if(expected[key])assert.equal(raw.length,expected[key],key+' unexpected fixture count');
     if(!refs[key])refs[key]={raw,result};
     assert.deepEqual(raw,refs[key].raw,key+' raw SQL row/order/JSON mismatch '+arm);
     assert.deepEqual(result,refs[key].result,key+' DTO/token mismatch '+arm);
     const reads=messages.flatMap(s=>[...s.matchAll(/\blogical reads (\d+)/g)].map(x=>Number(x[1])));
     assert(reads.length,'No SQL IO evidence');
     console.log(JSON.stringify({key,indexed,arm,warmup:i<(A===B?1:2),rows:raw.length,wall,reads:reads.reduce((a,b)=>a+b),messages}));
    }
   }
  }
 }finally{await pool.close();}
}
generate().then(async queries=>{
 if(process.argv[2]==='--run')return run(queries);
 const all=[...schema,index,...Object.values(queries).flatMap(({A,B})=>[A,B])];
 fs.writeFileSync(__dirname+'/generated.sql',all.join('\nGO\n'));
 console.log('Static-only capture: '+Object.keys(queries).length+' shapes, '+all.length+' batches; no SQL executed.');
}).catch(e=>{console.error(e);process.exitCode=1;});
