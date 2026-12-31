// Admin-managed public resume. Stored separately from page copy to avoid loading
// PDF bytes with the portfolio's profile settings. Existing admin RLS protects writes.
export const RESUME_KEY='portfolio_resume_pdf_v1';
export const RESUME_ROUTE='/resume/';
export const RESUME_FILENAME='Shahin_Alam_CV_Bangladesh.pdf';
export const BUNDLED_RESUME='/'+RESUME_FILENAME;
export const MAX_PDF_BYTES=2*1024*1024;
export const PROFILE_KEY='portfolio_profile_links_v1';

export function validatePdfBytes(bytes){
 if(!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>MAX_PDF_BYTES)throw Error('Choose a PDF under 2 MB.');
 const header=String.fromCharCode(...bytes.subarray(0,5));
 const tail=new TextDecoder().decode(bytes.subarray(Math.max(0,bytes.length-1024)));
 if(header!=='%PDF-'||!tail.includes('%%EOF'))throw Error('This file is not a valid PDF document.');
 return bytes;
}
export async function prepareResume(file){
 if(!file||!file.size||file.size>MAX_PDF_BYTES||!(/\.pdf$/i.test(file.name))||
    (file.type&&file.type!=='application/pdf'&&file.type!=='application/octet-stream'))throw Error('Choose a PDF file up to 2 MB.');
 const bytes=validatePdfBytes(new Uint8Array(await file.arrayBuffer()));
 let binary='';for(let i=0;i<bytes.length;i+=16384)binary+=String.fromCharCode(...bytes.subarray(i,i+16384));
 return {filename:RESUME_FILENAME,bytes:bytes.length,base64:btoa(binary)};
}
export function parseResume(value){
 let record;try{record=JSON.parse(value);}catch{throw Error('Published CV is unavailable.');}
 if(!record||typeof record.base64!=='string'||!Number.isInteger(record.bytes)||record.bytes<1||
    record.bytes>MAX_PDF_BYTES||record.base64.length>Math.ceil(MAX_PDF_BYTES/3)*4)throw Error('Published CV is invalid.');
 let raw;try{raw=atob(record.base64);}catch{throw Error('Published CV is invalid.');}
 if(raw.length!==record.bytes)throw Error('Published CV is incomplete.');
 return validatePdfBytes(Uint8Array.from(raw,c=>c.charCodeAt(0)));
}
export function isManagedResume(value){
 try{const u=new URL(value,'https://shahin4l.github.io/');return ['https://shahin4l.github.io','https://shahin4l.pages.dev'].includes(u.origin)&&u.pathname===RESUME_ROUTE;}catch{return false;}
}
export function publicResumeURL(value){
 if(!value)return BUNDLED_RESUME;
 try{const u=new URL(value,'https://shahin4l.github.io/');
 if(u.username||u.password||u.protocol!=='https:')return BUNDLED_RESUME;
 const own=['https://shahin4l.github.io','https://shahin4l.pages.dev'].includes(u.origin);
 if(own&&decodeURIComponent(u.pathname)==='/Shahin_Alam resume .pdf')return BUNDLED_RESUME;
 return own?u.pathname+u.search+u.hash:u.href;
 }catch{return BUNDLED_RESUME;}
}
export async function readPublishedResume(rows){
 const records=await rows('site_content','select=value_en&key=eq.'+RESUME_KEY);
 if(!records.length)throw Error('No uploaded CV is available.');
 return parseResume(records[0].value_en);
}
export function downloadResumeBytes(bytes){
 const link=document.createElement('a'),objectURL=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}));
 link.href=objectURL;link.download=RESUME_FILENAME;document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(objectURL),60000);
}
