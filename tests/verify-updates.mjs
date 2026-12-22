import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
const read=f=>readFile(new URL('../'+f,import.meta.url),'utf8');
const ctx={window:{},URLSearchParams,AbortController,setTimeout,clearTimeout};
for(const name of ['config.js','content.js','form.js','connect-form.js']) vm.runInNewContext(await read(name),ctx);
const config=ctx.window.VYB_CONFIG, h=ctx.window.VYB_CONNECT_HELPERS;
assert.equal(config.defaultLanguage,'en');
assert.equal(config.projects.length,11);
assert.equal(ctx.window.VYB_FORM_HELPERS.getEndpoint(config),'https://formspree.io/f/mjyyzaly');
const plain=x=>JSON.parse(JSON.stringify(x));
assert.deepEqual(plain(h.campaign('?utm_source=linkedin&utm_medium=outreach&utm_campaign=connect-us&utm_content=private@example.com')),{
 utm_source:'linkedin',utm_medium:'outreach',utm_campaign:'connect-us'
});
assert.deepEqual(plain(h.campaign('?utm_source=personal@example.com&utm_campaign=unknown')), {});
const valid={name:'Test User',company:'Test Company',email:'sample@example.com',country:'Argentina',industry:'Construction',company_size:'SME',employees:'25',need:'Checking the form validation',inquiry:'demo',language:'es'};
assert.equal(Object.keys(h.validate(valid)).length,0);
assert.ok(h.validate({...valid,email:'bad',employees:'-4',need:'short'}).email);
assert.ok(h.validate({...valid,employees:'-4'}).employees);
assert.ok(h.validate({...valid,inquiry:'bad'}).inquiry);
assert.ok(h.validate({...valid,company:'x'.repeat(121)}).company);
let sent;
const result=await h.send(config,valid,'?utm_source=email&utm_medium=outreach&utm_campaign=connect-ar&utm_term=private',{fetchImpl:async(url,options)=>{
 sent={url,...JSON.parse(options.body)};
 assert.equal(options.referrerPolicy,'no-referrer');
 return {ok:true,status:200,json:async()=>({ok:true})};
}});
assert.equal(result.status,'success');
assert.equal(sent.product,'VYB Connect');
assert.equal(sent._subject,'VYB Connect — Demo request');
assert.equal(sent.utm_campaign,'connect-ar');
assert.ok(!('utm_term' in sent));
assert.equal((await h.send(config,{...valid,_gotcha:'bot'},'',{fetchImpl:()=>{throw Error('should not send')}})).status,'error');
assert.equal((await h.send(config,{...valid,inquiry:'bad'})).status,'invalid');
assert.equal((await h.send(config,valid,'',{fetchImpl:async()=>({ok:false,status:429,json:async()=>({})})})).status,'ratelimit');
for(const lang of ['es','en']){
 const html=await read(lang+'/connect/index.html');
 for(const name of [...Object.keys(valid).filter(x=>x!=='language'),'_gotcha']) assert.ok(html.includes('name="'+name+'"'),lang+' missing '+name);
 assert.ok(html.includes('id="connect-form"'));
 assert.ok(html.includes('data-connect-action="implementation"'));
 assert.ok(html.includes('data-connect-action="quote"'));
 assert.ok(html.includes('id="connect-gallery-dialog"'));
 assert.ok(html.includes('connect-social-'+lang+'.jpg'));
 assert.ok(!/Agendar una demostración|Schedule a demo/.test(html));
}
console.log('PASS: current config, bilingual Connect form, validation and spam protection, allow-listed attribution, product-specific payload and 429 (mock transport).');
