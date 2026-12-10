const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({});vm.runInContext(fs.readFileSync(require('path').join(__dirname,'../apps-script/Code.gs'),'utf8'),ctx);
vm.runInContext(`
const pool=uniqueNames_([' Alice ', 'ALICE', 'Bob', 'Cara', ' Dan ', 'Eve','  ','Ａｌｉｃｅ']);
if(pool.length!==5)throw Error('Deduplication failed');
const first=choose_(pool,[],1,()=>0);
const rest=choose_(pool,first,4,()=>0.99);
if(first.length!==1||rest.length!==3||new Set([...first,...rest].map(x=>x.key)).size!==4)throw Error('Unique draws failed');
if(choose_(pool,[...first,...rest],4,Math.random).length!==0)throw Error('Winner cap failed');
if(choose_(pool,[],4,()=>0).length!==4)throw Error('Batch draw failed');
if(sheetText_('=1+1')!=="'=1+1")throw Error('Text escaping failed');
`,ctx);assert.ok(true);console.log('PASS: duplicate normalization, unique draws, four-winner cap, batch selection, text escaping');
