import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareResume,parseResume,isManagedResume,publicResumeURL,readPublishedResume,RESUME_KEY,RESUME_FILENAME,RESUME_ROUTE,BUNDLED_RESUME,MAX_PDF_BYTES} from '../js/profile-resume.js';
const pdf=new TextEncoder().encode('%PDF-1.7\n1 0 obj\n<<>>\nendobj\n%%EOF\n');
const file=(bytes,name='updated-cv.pdf',type='application/pdf')=>({name,type,size:bytes.length,arrayBuffer:async()=>bytes.buffer});
test('valid PDF round trips with a stable filename',async()=>{
 const record=await prepareResume(file(pdf));assert.equal(record.filename,RESUME_FILENAME);assert.equal(record.bytes,pdf.length);assert.deepEqual(parseResume(JSON.stringify(record)),pdf);
});
test('rejects fake, truncated, oversized and non-PDF files',async()=>{
 await assert.rejects(prepareResume(file(new TextEncoder().encode('not a PDF'))),/valid PDF/);
 await assert.rejects(prepareResume(file(new TextEncoder().encode('%PDF-1.7'))),/valid PDF/);
 await assert.rejects(prepareResume(file(pdf,'cv.png','image/png')),/PDF file/);
 await assert.rejects(prepareResume({name:'big.pdf',type:'application/pdf',size:MAX_PDF_BYTES+1}),/2 MB/);
});
test('validates database payload before downloading',async()=>{
 const record=await prepareResume(file(pdf));
 for(const value of ['{}','not JSON',JSON.stringify({...record,base64:'invalid!!!'}),JSON.stringify({...record,bytes:pdf.length+1})])assert.throws(()=>parseResume(value));
 const rows=async(table,query)=>{assert.equal(table,'site_content');assert.ok(query.endsWith(RESUME_KEY));return [{value_en:JSON.stringify(record)}];};
 assert.deepEqual(await readPublishedResume(rows),pdf);await assert.rejects(readPublishedResume(async()=>[]),/No uploaded/);
});
test('stable share URL, old filename migration and custom URLs',()=>{
 for(const value of [RESUME_ROUTE,'https://shahin4l.pages.dev/resume/','https://shahin4l.github.io/resume/'])assert.equal(isManagedResume(value),true);
 for(const value of ['/Shahin_Alam%20resume%20.pdf','https://shahin4l.pages.dev/Shahin_Alam%20resume%20.pdf','', 'javascript:alert(1)'])assert.equal(publicResumeURL(value),BUNDLED_RESUME);
 assert.equal(publicResumeURL('https://example.com/new-cv.pdf'),'https://example.com/new-cv.pdf');assert.equal(isManagedResume('https://example.com/resume/'),false);
});
