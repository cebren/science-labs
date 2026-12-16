const fs=require('fs'),vm=require('vm');
const path=require('path');const root=process.argv[2]||process.cwd();const dirs=require('child_process').execSync('ls -d '+root+'/science-starter-pack/labs/grade-*/*/').toString().trim().split('\n');
function grab(src,i){let d=0,q=null,esc=false;for(let j=i;j<src.length;j++){const c=src[j];
 if(q){if(esc){esc=false;continue}if(c==='\\'){esc=true;continue}if(c===q)q=null;continue}
 if(c==='"'||c==="'"||c==='`'){q=c;continue}
 if(c==='/'&&src[j+1]==='/'){j=src.indexOf('\n',j);if(j<0)return null;continue}
 if(c==='/'&&src[j+1]==='*'){j=src.indexOf('*/',j)+1;continue}
 if('[{('.includes(c))d++;else if(']})'.includes(c)){d--;if(d===0)return src.slice(i,j+1)}}return null}
const isStrArr=a=>Array.isArray(a)&&a.length>=2&&a.length<=6&&a.every(x=>typeof x==='string');
function norm(x){
 if(Array.isArray(x)){
   if(typeof x[0]!=='string'||!isStrArr(x[1]))return null;
   if(typeof x[2]==='number')return {q:x[0],o:x[1],a:x[2],ex:typeof x[3]==='string'?x[3]:''};
   return {q:x[0],o:x[1],a:0,ex:typeof x[2]==='string'?x[2]:''};
 }
 if(x&&typeof x==='object'){
   const q=['q','question','stem','f','prompt'].map(k=>x[k]).find(v=>typeof v==='string');
   const o=['o','opts','options','choices','c'].map(k=>x[k]).find(isStrArr);
   if(!q||!o)return null;
   let a=['a','ans','answer','correct','k'].map(k=>x[k]).find(v=>typeof v==='number');
   if(a===undefined){const s=['a','ans','answer','correct'].map(k=>x[k]).find(v=>typeof v==='string');a=s?o.indexOf(s):0;}
   if(a<0||a>=o.length)return null;
   const ex=['ex','e','w','why','exp','explain','explanation','t'].map(k=>x[k]).find(v=>typeof v==='string')||'';
   return {q,o,a,ex};
 }return null}
const out={},report=[];
for(const d of dirs){const rel=d.split('/labs/')[1].replace(/\/$/,'');const src=fs.readFileSync(d+'index.html','utf8');let best=null;
 for(const m of src.matchAll(/(?:var|const|let)\s+([A-Za-z_$][\w$]*)\s*=\s*\[/g)){
  const txt=grab(src,m.index+m[0].length-1);if(!txt||txt.length<300)continue;
  let v;try{v=vm.runInNewContext('('+txt+')',{},{timeout:300})}catch(e){continue}
  if(!Array.isArray(v)||v.length<5)continue;
  const n=v.map(norm);if(n.filter(Boolean).length<v.length*0.9)continue;
  const score=n.filter(Boolean).length+(/quiz|^qb$|^qs?$|bank/i.test(m[1])?100:0);
  if(!best||score>best.score)best={name:m[1],score,items:n.filter(Boolean)};
 }
 out[rel]=best?best.items:[];report.push(rel.padEnd(42)+(best?best.name+':'+best.items.length:'NONE'));}
fs.writeFileSync(process.argv[3]||'/dev/stdout',JSON.stringify(out));console.error(report.length+' labs read');
console.error('TOTAL',Object.values(out).reduce((s,a)=>s+a.length,0));
