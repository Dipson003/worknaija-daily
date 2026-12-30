'use strict';
const crypto=require('crypto');
const clean=v=>typeof v==='string'?v.trim():'';
const mode=()=>clean(process.env.EMAIL_ALERTS_MODE)||'test';
const configured=()=>Boolean(clean(process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL)&&clean(process.env.SUPABASE_SERVICE_ROLE_KEY)&&clean(process.env.RESEND_API_KEY)&&clean(process.env.EMAIL_FROM));
const token=()=>crypto.randomBytes(32).toString('base64url');
const hash=v=>crypto.createHash('sha256').update(String(v)).digest('hex');
async function sb(path,opts={}){const base=clean(process.env.SUPABASE_URL||process.env.NEXT_PUBLIC_SUPABASE_URL).replace(/\/$/,'');const key=clean(process.env.SUPABASE_SERVICE_ROLE_KEY);const r=await fetch(base+'/rest/v1/'+path,{...opts,headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',Prefer:'return=representation',...(opts.headers||{})}});const t=await r.text();let d=null;try{d=t?JSON.parse(t):null}catch{d=t}if(!r.ok)throw new Error('Supabase '+r.status);return d}
async function sendEmail({to,subject,html,text}){if(mode()!=='live')return{id:'dry-run',dryRun:true};const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+clean(process.env.RESEND_API_KEY),'Content-Type':'application/json'},body:JSON.stringify({from:clean(process.env.EMAIL_FROM),to:[to],reply_to:clean(process.env.EMAIL_REPLY_TO)||'adeyemildpp@gmail.com',subject,html,text})});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error('Resend '+r.status);return d}
const site=()=>clean(process.env.NEXT_PUBLIC_SITE_URL)||'https://worknaija-daily.vercel.app';
module.exports={clean,mode,configured,token,hash,sb,sendEmail,site};
