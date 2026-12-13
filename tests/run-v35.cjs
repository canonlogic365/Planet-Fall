// Built-in Node only. Bounded local suite; only v32 opens temporary loopback HTTP.
'use strict';
const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const cases=[['core-rush.cjs'],['core-rush.cjs','?touch=1'],['v29.cjs'],['v30.cjs'],['v30.cjs','?touch=1'],['v30-layout.cjs'],['v31.cjs'],['v31.cjs','?touch=1'],['v32.cjs'],['v33.cjs'],['v33.cjs','?touch=1'],['v34.cjs'],['v34.cjs','?touch=1'],['v35.cjs'],['v35.cjs','?touch=1']];
const started=new Date().toISOString(),results=Array(cases.length);let next=0;
async function worker(){
 while(next<cases.length){
  const i=next++,args=['tests/'+cases[i][0],...cases[i].slice(1)],command='node '+args.map(s=>s.includes('?')?"'"+s+"'":s).join(' '),time=Date.now();
  results[i]=await new Promise(resolve=>{
   const child=spawn(process.execPath,args,{cwd:root,stdio:['ignore','pipe','pipe']});let stdout='',stderr='';
   child.stdout.on('data',b=>stdout+=b);child.stderr.on('data',b=>stderr+=b);
   child.on('error',e=>resolve({command,exit:1,stdout,stderr:stderr+e.message}));
   child.on('close',(exit,signal)=>resolve({command,exit,signal,elapsedMs:Date.now()-time,stdout,stderr}));
  });
  console.log((results[i].exit===0?'PASS':'FAIL')+' / '+command+' / exit '+results[i].exit);
  if(results[i].exit!==0)process.stderr.write(results[i].stderr+results[i].stdout);
 }
}
Promise.all([worker(),worker(),worker()]).then(()=>{
 const passed=results.filter(r=>r.exit===0).length;
 fs.writeFileSync(path.join(__dirname,'v35-results.json'),JSON.stringify({build:'35.0.0-beta.3',started,finished:new Date().toISOString(),environment:'Node; mocked DOM/WebGL. v32 temporary IPv4 loopback HTTP/SSE with two Node clients. No browser/human/device test.',passed,total:cases.length,results},null,2)+'\n');
 console.log(passed+'/'+cases.length+' commands passed; evidence: tests/v35-results.json');
 if(passed!==cases.length)process.exitCode=1;
}).catch(e=>{console.error(e);process.exitCode=1});
