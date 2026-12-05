/* Audit rules. Kept identical to the "Evaluate checks" node in workflows/sentinel-demo.n8n.json (test/audit.test.js checks this). */
function audit(rows) {
 const incidents=[]; let passed=0, total=0;
 for(const c of rows){
  const add=(check,level,evidence,action)=>{total++;if(level==='pass')passed++;else incidents.push({id:c.id+':'+check,campaign:c.name,owner:c.owner,check,level,evidence,action});};
  const valid=Number.isInteger(c.status)&&c.status>=100&&c.status<=599;
  add('Landing page',!valid?'unknown':c.status>=200&&c.status<400?'pass':'critical',valid?'HTTP '+c.status:'No HTTP result','Verify destination and restore service; review campaign pause.');
  let u;try{u=new URL(c.url)}catch{}
  const missing=['utm_source','utm_medium','utm_campaign'].filter(k=>!u?.searchParams.get(k)?.trim());
  add('Attribution',missing.length?'warning':'pass',missing.length?'Missing: '+missing.join(', '):'Required UTMs present','Repair destination URL and verify attribution.');
  add('Conversion event',c.event===true?'pass':c.event===false?'critical':'unknown',c.event===true?'Synthetic event observed':c.event===false?'Synthetic event absent':'No synthetic test result','Inspect consent, tag configuration and event delivery.');
  add('CRM delivery',c.crm===true?'pass':c.crm===false?'critical':'unknown',c.crm===true?'Test record received':c.crm===false?'Test record missing':'No CRM test result','Check form integration and CRM ingestion.');
  const known=Number.isFinite(c.spend)&&c.spend>=0&&Number.isFinite(c.target)&&c.target>0;
  add('Budget pacing',!known?'unknown':c.spend>c.target*1.2?'warning':'pass',known?`€${c.spend} vs €${c.target} expected to date`:'No comparable spend data','Review pacing and approved budget.');
 }
 const rank={critical:0,warning:1,unknown:2}; incidents.sort((a,b)=>rank[a.level]-rank[b.level]);
 return {total,passed,critical:incidents.filter(i=>i.level==='critical').length,warning:incidents.filter(i=>i.level==='warning').length,unknown:incidents.filter(i=>i.level==='unknown').length,incidents};
}
const fixture=[{id:'DE-042',name:'Search / Demo',owner:'Paid Search',url:'https://example.com/?utm_source=google&utm_medium=cpc&utm_campaign=demo',status:200,event:true,crm:true,spend:420,target:450},{id:'DE-043',name:'Meta / Prospecting',owner:'Paid Social',url:'https://example.com/?utm_source=meta&utm_medium=paid&utm_campaign=prospecting',status:200,event:true,crm:true,spend:580,target:600},{id:'DE-044',name:'LinkedIn / Launch',owner:'Demand Gen',url:'https://example.com/?utm_source=linkedin&utm_medium=paid&utm_campaign=launch',status:200,event:true,crm:true,spend:310,target:350}];

if (typeof module !== "undefined") module.exports = { audit, fixture };
