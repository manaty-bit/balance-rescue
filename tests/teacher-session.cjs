const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const html=read('index.html'),practice=read('practice-v2.js')+read('growth.js');
const source=html.match(/const balanceSession=[\s\S]*?\n\}\)\(\);/)[0];
assert.doesNotMatch(html.replace(source,'')+practice,/\b(?:localStorage|sessionStorage)\b/);
const keys=['balance-lab-growth-v2','balance-rescue-record-v1','balance-lab-stage-recent-v2','balance-lab-stage7-recent-v1','balance-rescue-practice-v2','balance-lab-practice-recent-v2','balance-rescue-theme-v2'];
const saved=new Map(keys.map(k=>[k,'original']));let accesses=0;
const window={get localStorage(){accesses++;return {getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)}}};
const open=search=>vm.runInNewContext(source+'\nbalanceSession',{window,location:{search},URLSearchParams});
const teacher=open('?teacher=1');assert.equal(teacher.teacher,true);
for(const key of keys){
 assert.ok((html+practice).includes(key));assert.equal(teacher.storage.getItem(key),null);
 teacher.storage.setItem(key,'demo');assert.equal(teacher.storage.getItem(key),'demo');
 assert.equal(open('?teacher=1').storage.getItem(key),null);
 teacher.storage.removeItem(key);assert.equal(teacher.storage.getItem(key),null);
}
assert.equal(accesses,0);
const normal=open('');assert.equal(normal.teacher,false);
for(const key of keys)assert.equal(normal.storage.getItem(key),'original');
normal.storage.setItem(keys[0],'new');assert.equal(saved.get(keys[0]),'new');
normal.storage.removeItem(keys[1]);assert.equal(saved.has(keys[1]),false);
console.log('PASS teacher storage: 7 keys, zero shared reads/writes, reload and normal mode');
