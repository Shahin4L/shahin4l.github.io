import {rows} from './core.js?v=flow-4';
import {PROFILE_KEY,RESUME_ROUTE,BUNDLED_RESUME,RESUME_FILENAME,isManagedResume,publicResumeURL,readPublishedResume,downloadResumeBytes} from './profile-resume.js?v=admin-cv-1';
const link=document.getElementById('resume-download'),status=document.getElementById('resume-status'),backup=document.getElementById('resume-backup');
let loading=true,managed=false,busy=false;
link.addEventListener('click',async event=>{
 if(loading){event.preventDefault();return;}
 if(!managed)return;
 event.preventDefault();if(busy)return;busy=true;link.setAttribute('aria-busy','true');status.textContent='Preparing your PDF…';
 try{downloadResumeBytes(await readPublishedResume(rows));status.textContent='Your current CV is ready.';}
 catch{status.textContent='The latest CV could not be retrieved. Please try again or use the original CV below.';backup.hidden=false;}
 finally{busy=false;link.removeAttribute('aria-busy');}
});
try{
 const results=await rows('site_content','select=value_en&key=eq.'+PROFILE_KEY);
 const data=results.length?JSON.parse(results[0].value_en||'{}'):{};
 const value=publicResumeURL(data.resume);
 managed=isManagedResume(value);
 if(managed){link.href=RESUME_ROUTE;link.removeAttribute('download');status.textContent='Download the latest CV published by the portfolio owner.';}
 else{link.href=value;if(value.startsWith('/'))link.download=RESUME_FILENAME;else link.removeAttribute('download');status.textContent='Download the current professional CV.';}
}catch{
 link.href=BUNDLED_RESUME;link.download=RESUME_FILENAME;status.textContent='The latest settings could not be checked. The original site CV is available.';
}finally{loading=false;link.removeAttribute('aria-busy');}
