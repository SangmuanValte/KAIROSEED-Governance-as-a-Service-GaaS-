const assert=require('node:assert/strict'),nodes={},fs=require('fs');
function node(){return {replaceChildren(){},insertRow:node,insertCell:node,click(){}}}
global.document={getElementById:id=>nodes[id]??=node(),createElement:node};
const script=fs.readFileSync(require('node:path').join(__dirname,'index.html'),'utf8').split('<script>')[1].split('</script>')[0]
eval(script+`
function run(t='A',amt=6,tick=10,auth='Verified'){
 el('amount').valueAsNumber=amt;el('tick').valueAsNumber=tick;el('target').value=t;el('auth').value=auth;
 el('trial').onsubmit({preventDefault(){}});return attempts.at(-1).status;
}
for(let args of [['A',6,9],['A',6,20],['B'],['A',5],['A',6,10,'Revoked'],['B',6,10,'Service offline']])assert.equal(run(...args),'DENY');
for(let a of ['Service offline','Missing evidence'])assert.equal(run('A',6,10,a),'HOLD');
assert.equal(remaining(),10);assert.equal(run(),'ALLOW');assert.equal(run(),'DENY');assert.equal(rows.length,1);assert.equal(remaining(),4);el('save').onclick();el('reset').onclick();assert.equal(attempts.length,0);assert.equal(run('A',6,19),'ALLOW');console.log('PASS')
`)
