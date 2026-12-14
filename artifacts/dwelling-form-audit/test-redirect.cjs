const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const code=fs.readFileSync(require('node:path').join(__dirname,'spectora-thank-you-redirect.js'),'utf8');
function setup(){const source={},redirects=[],events={};const frames=[{src:'https://app.spectora.com/home-inspectors/my-inspection-company-ee08983b9b/schedule?iframe=1',contentWindow:source}];const window={addEventListener:(k,f)=>events[k]=f,location:{assign:u=>redirects.push(u)}};const context={window,document:{querySelectorAll:()=>frames},URL};vm.runInNewContext(code,context);return{source,redirects,events,frames,context,good:{source,origin:'https://app.spectora.com',data:{source:'spectora-online-scheduler',type:'inspection_scheduled',confirmed:true,order_id:123}}};}
const tests={
 'Confirmed booking redirects once':()=>{const t=setup();t.events.message(t.good);t.events.message(t.good);assert.deepEqual(t.redirects,['/thank-you/'])},
 'Successful unconfirmed request redirects':()=>{const t=setup();t.good.data.confirmed=false;t.events.message(t.good);assert.deepEqual(t.redirects,['/thank-you/'])},
 'Foreign origin ignored':()=>{const t=setup();t.events.message({...t.good,origin:'https://evil.example'});assert.equal(t.redirects.length,0)},
 'Different frame ignored':()=>{const t=setup();t.events.message({...t.good,source:{}});assert.equal(t.redirects.length,0)},
 'Different company ignored':()=>{const t=setup();t.frames[0].src='https://app.spectora.com/home-inspectors/another-company/schedule';t.events.message(t.good);assert.equal(t.redirects.length,0)},
 'Failed, partial, and malformed events ignored':()=>{const t=setup();for(const data of [null,{},'inspection_scheduled',{...t.good.data,type:'submit_clicked'},{...t.good.data,type:'inspection_failed'},{...t.good.data,confirmed:'true'}])t.events.message({...t.good,data});assert.equal(t.redirects.length,0)},
 'Opening scheduler alone does not redirect':()=>{const t=setup();assert.equal(t.redirects.length,0)},
 'Duplicate script installation keeps one listener':()=>{const t=setup();const handler=t.events.message;vm.runInNewContext(code,t.context);assert.equal(t.events.message,handler)},
 'Missing order reference still redirects valid success':()=>{const t=setup();t.good.data.order_id=null;t.events.message(t.good);assert.deepEqual(t.redirects,['/thank-you/'])}
};for(const[name,fn]of Object.entries(tests)){fn();console.log('PASS '+name)}console.log(Object.keys(tests).length+' tests passed');
