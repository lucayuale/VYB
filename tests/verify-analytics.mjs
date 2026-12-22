import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const source=await readFile(new URL('../analytics.js',import.meta.url),'utf8');
const connect=await readFile(new URL('../connect-form.js',import.meta.url),'utf8');
function run({enabled=false,dnt=false,host='vyb.vybstudydesign.workers.dev',domain=host,path='/',search=''}={}){
 const events={},sent=[],scripts=[];
 const window={location:{origin:'https://'+host,pathname:path,search}};
 window.VYB_CONFIG={seo:{canonicalUrl:'https://vyb.vybstudydesign.workers.dev/'},projects:[{id:'obsidian'}],categories:[{id:'barber'}],analytics:{plausible:{enabled,domain},cloudflare:{enabled:false}}};
 const doc={getElementById:()=>({hidden:true}),addEventListener:(name,fn)=>events[name]=fn};
 vm.runInNewContext(connect,{window,URLSearchParams});
 const context={URL,window,document:doc,navigator:{doNotTrack:dnt?'1':'0'},location:{protocol:'https:',hostname:host},fetch:(url,options)=>{sent.push({url,...JSON.parse(options.body)});return Promise.resolve({ok:true});}};
 vm.runInNewContext(source,context);return {helper:window.VYB_ANALYTICS_HELPERS,events,sent,scripts};
}
let r=run();assert.equal(r.sent.length,0);assert.equal(run({enabled:true,dnt:true}).sent.length,0);
assert.equal(run({enabled:true,host:'preview.example'}).sent.length,0);
assert.equal(run({enabled:true,domain:'other.example'}).sent.length,0);
r=run({enabled:true});assert.equal(r.sent[0].name,'pageview');
assert.equal(r.helper.payload('unknown'),null);
const p=r.helper.payload('Quote accepted',{service:'basic',email:'private@example.test',description:'private',section:'contacto',project:'unknown'});
assert.equal(p.props.service,'basic');assert.ok(!('email' in p.props)&&!('description' in p.props)&&!('project' in p.props));
r.events['vyb:quote-success']({detail:{service:'booking',email:'private@example.test'}});
assert.equal(r.sent.at(-1).name,'Quote accepted');assert.equal(r.sent.at(-1).props.service,'booking');
assert.ok(!JSON.stringify(r.sent).includes('private'));
assert.equal(p.url,'https://vyb.vybstudydesign.workers.dev/');
console.log('PASS: analytics disabled by default, DNT/preview/domain gates, event allow-list, no enquiry PII, success event (mock transport only).');

r=run({enabled:true,path:'/es/connect/',search:'?utm_source=linkedin&utm_medium=outreach&utm_campaign=connect-ar&utm_content=private@example.test'});
assert.equal(r.sent[0].url,'https://vyb.vybstudydesign.workers.dev/es/connect/');
assert.equal(r.sent[0].props.language,'es');assert.equal(r.sent[0].props.utm_source,'linkedin');
r.events['click']({target:{closest:()=>({dataset:{connectAction:'demo'}})}});
assert.equal(r.sent.at(-1).name,'Connect CTA');assert.equal(r.sent.at(-1).props.inquiry,'demo');
r.events['vyb:connect-success']({detail:{inquiry:'implementation',email:'private@example.test'}});
assert.equal(r.sent.at(-1).name,'Connect accepted');assert.equal(r.sent.at(-1).props.inquiry,'implementation');
assert.ok(!JSON.stringify(r.sent).includes('private'));
const rejected=run({enabled:true,path:'/en/connect/',search:'?utm_source=private@example.test&utm_medium=unknown'});
assert.deepEqual(Object.keys(rejected.sent[0].props),['language']);
console.log('PASS: Connect campaign allow-list, language and commercial events (mock transport only).');
