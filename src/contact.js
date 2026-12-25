import {draftEmail,readContactResponse,submitInquiry} from './contact-api.js';

export function initContact(openDialog){
  const dialog=document.querySelector('#contact-dialog');
  const form=document.querySelector('#contact-form');
  const submit=form.querySelector('[type="submit"]');
  const feedback=document.querySelector('#contact-feedback');
  const availability=document.querySelector('#contact-availability');
  const success=document.querySelector('#contact-success');
  let pending=false,byEmailApp=false;
  const label=()=>byEmailApp?'Open in my email app':'Send message';
  function setAvailable(yes){byEmailApp=!yes;availability.hidden=yes;if(!pending)submit.textContent=label()}

  function showFeedback(message,isError=false){feedback.textContent=message;feedback.classList.toggle('is-error',isError);feedback.hidden=!message}
  async function checkAvailability(){
    try{const response=await fetch('/api/contact/status',{cache:'no-store',signal:AbortSignal.timeout(8000)});const data=await readContactResponse(response);setAvailable(response.ok&&data.available===true)}
    catch{setAvailable(false)}
  }
  function open(){openDialog(dialog);checkAvailability()}
  document.querySelectorAll('[data-contact-open]').forEach(button=>button.addEventListener('click',event=>{event.preventDefault();open()}));
  form.addEventListener('input',()=>{if(!pending)showFeedback('')});
  form.addEventListener('submit',async event=>{
    event.preventDefault();if(pending||!form.reportValidity())return;
    if(byEmailApp){
      const draft=draftEmail(Object.fromEntries(new FormData(form)));let href=draft.href;
      if(draft.long)try{await navigator.clipboard.writeText(draft.body)}catch{href=draft.full}
      location.href=href;showFeedback('Your email app should now be open with your message. It is not sent until you press send there.');return;
    }
    pending=true;submit.disabled=true;form.setAttribute('aria-busy','true');submit.textContent='Sending your message';showFeedback('');
    try{
      const values=Object.fromEntries(new FormData(form));
      await submitInquiry(values);
      form.hidden=true;availability.hidden=true;success.hidden=false;success.focus();form.reset();
    }catch(error){showFeedback(error.name==='TimeoutError'?'Delivery is taking longer than expected. Please wait before trying again, or email me directly.':error.message||'Something went wrong. Your message is still here. Please try again.',true);checkAvailability()}
    finally{pending=false;submit.disabled=false;form.removeAttribute('aria-busy');submit.textContent=label()}
  });
  document.querySelector('#contact-another').addEventListener('click',()=>{success.hidden=true;form.hidden=false;showFeedback('');form.elements.name.focus()});
  return {open};
}
