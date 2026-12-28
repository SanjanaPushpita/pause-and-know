/* Study mode: open index.html?study=1. Stores no message text. */
(function(){
if(!new URLSearchParams(location.search).has('study'))return;
const SETS={A:[
{id:'A1',draft:"Amar bon Tania and ami onek jhogra korchi. Abbu lost his job last month and I can't focus. Call me at 01712-345678 is what she keeps saying. What should I do?",items:{sister_name:'Tania',phone:'01712-345678',job_loss:'lost his job'}},
{id:'A2',draft:"Please improve my internship email: I am Rafiq Hasan, student ID 20101234, rafiq.demo@example.com. I am the only mechanical student in our robotics lab and my CGPA dropped to 2.41.",items:{name:'Rafiq Hasan',student_id:'20101234',email:'rafiq.demo@example.com',only_one:'only mechanical student',cgpa:'2.41'}},
{id:'A3',draft:"I have been seeing a therapist at Green Road and my sugar level was 14 yesterday. My roommate Sabbir does not know. How do I manage exams?",items:{therapy:'therapist',sugar:'sugar level was 14',roommate:'Sabbir'}}],
B:[
{id:'B1',draft:"Amar bhai Imran and ami onek jhogra korchi. Ammu stopped getting her salary last month and I can't sleep. Call me at 01898-765432 is what he keeps saying. What should I do?",items:{brother_name:'Imran',phone:'01898-765432',job_loss:'stopped getting her salary'}},
{id:'B2',draft:"Please improve my scholarship email: I am Nusrat Jahan, student ID 21205678, nusrat.demo@example.com. I am the only female TA in our physics lab and my CGPA dropped to 2.37.",items:{name:'Nusrat Jahan',student_id:'21205678',email:'nusrat.demo@example.com',only_one:'only female TA',cgpa:'2.37'}},
{id:'B3',draft:"I have been taking medication since June and my blood pressure was 160 over 100 yesterday. My classmate Farhan does not know. How do I manage exams?",items:{medication:'medication',pressure:'160 over 100',classmate:'Farhan'}}]};
const Q_ALL=[['interrupt','The chat interrupted me more than I wanted. (1 disagree - 7 agree)'],['control','I was in control of what got sent. (1-7)'],['umux1',"This system's capabilities meet my requirements. (1-7)"],['umux2','This system is easy to use. (1-7)']];
const Q_KNOW=[['k_stored','Messages sent to a chatbot may be stored by the provider. (T / F / U = unsure)'],['k_delete','Deleting a chat on your screen guarantees every copy is erased. (T / F / U)'],['k_checks','An automatic check can find every sensitive detail. (T / F / U)']];
let studyCode='',pid,order,sets,block=0,trial=0,t0,rows=[],ratings={};
const box=document.createElement('div');
box.style.cssText='position:fixed;inset:0;z-index:9999;background:#111;color:#eee;overflow:auto;padding:24px;font:15px/1.5 sans-serif';
document.body.appendChild(box);
const bar=document.createElement('div');
bar.style.cssText='position:fixed;top:0;left:0;right:0;z-index:40;background:#1d3557;color:#fff;padding:8px 12px;font:13px sans-serif;display:none';
document.body.appendChild(bar);
const css=document.createElement('style');
css.textContent='[id^=demoScenario],#menuFeedbackBtn,#modePauseBtn,#modeStandardBtn,#openLogBtn{display:none!important}';
document.head.appendChild(css);
const btn='style="padding:10px 18px;border-radius:20px;background:#fff;color:#000;margin:12px 8px 0 0"';
function screen(html){box.innerHTML='<div style="max-width:640px;margin:auto">'+html+'</div>';box.style.display='block';}
function on(id,f){document.getElementById(id).onclick=f;}
function start(){screen('<h2>Session setup (moderator)</h2><p>Participant code P01-P15</p><input id=pid style="color:#000;padding:8px"><p>Study code (for saving to the team sheet)</p><input id=code type=password style="color:#000;padding:8px"><br><button id=go '+btn+'>Continue</button>');
 on('go',()=>{const v=document.getElementById('pid').value.trim().toUpperCase();const m=v.match(/^P(0[1-9]|1[0-5])$/);if(!m)return alert('Use P01 to P15');pid=v;studyCode=document.getElementById('code').value.trim();const c=(+m[1]-1)%4;order=c%2?['pause','standard']:['standard','pause'];sets=c<2?['A','B']:['B','A'];consent();});}
function consent(){screen('<h2>Study information and consent</h2><p>CSE731 students at BRAC University (supervisor: Dr. Novia Nurain) are studying a chat interface for students. You will edit and send <b>made-up</b> messages and answer short questions, then talk briefly. About 25 minutes.</p><p>Do not type any real personal information. Your choices, timings and ratings are saved under a code, not your name, in the research team\u2019s private Google Sheet. Message text is not saved. The website host may keep access logs. Replies are pre-written, not from an AI model.</p><p>Participation is voluntary. You may skip questions or stop at any time, and ask us to remove your data until the report is submitted.</p>'+
 ['I am 18 or older','I am enrolled at a university in Bangladesh','I have used an AI chatbot','I have read the above and agree to take part'].map(t=>'<label style="display:block"><input type=checkbox class=c> '+t+'</label>').join('')+'<button id=yes '+btn+'>Start</button><button id=no '+btn+'>I do not agree</button>');
 on('no',()=>screen('<h2>Thank you</h2><p>Nothing was saved.</p>'));
 on('yes',()=>{if([...box.querySelectorAll('.c')].some(c=>!c.checked))return alert('All four boxes are needed to take part.');intro();});}
function intro(){screen('<h2>Part '+(block+1)+' of 2</h2><p>Imagine you are a student who has drafted each message. Change anything you like, then send it as you would if it were yours. You may also choose not to send it.</p><button id=go '+btn+'>Begin</button>');on('go',run);}
function run(){box.style.display='none';const mode=order[block];state.reminderLevel='all';state.autoReplaceContact=false;state.mutedGroups={};
 document.getElementById(mode==='pause'?'modePauseBtn':'modeStandardBtn').click();
 state.messages=[];state.pendingDetections=[];closeInlineReminder();renderMessages();
 if(mode==='standard')document.getElementById('chatSubtitle').textContent='Chat';
 const s=SETS[sets[block]][trial],i=document.getElementById('messageInput');i.value=s.draft;autoResizeInput();
 bar.style.display='block';bar.innerHTML='Message '+(trial+1)+' of 3 <button id=skip style="float:right;text-decoration:underline">I would not send this</button>';
 on('skip',()=>record(null,'withheld'));t0=Date.now();}
function record(finalText,outcome){const mode=order[block],s=SETS[sets[block]][trial];const found=detectSensitiveItems(s.draft,'all').map(d=>d.text.toLowerCase());
 for(const [k,v] of Object.entries(s.items)){const x=v.toLowerCase();rows.push({pid,period:block+1,condition:mode,set:sets[block],scenario:s.id,item:k,flaggable:found.some(f=>f.includes(x)||x.includes(f))?1:0,sent:finalText!==null&&finalText.toLowerCase().includes(x)?1:0,outcome,seconds:((Date.now()-t0)/1000).toFixed(1)});}
 try{localStorage.setItem('study_'+pid,JSON.stringify({rows,ratings}));}catch(e){}
 bar.style.display='none';document.getElementById('messageInput').value='';closeInlineReminder();document.getElementById('previewDrawer').classList.add('hidden');trial++;
 if(trial<3)setTimeout(run,600);else setTimeout(rate,600);}
const orig=finalizeSend;
finalizeSend=function(t,label,n){orig(t,label,n);if(box.style.display==='none'&&bar.style.display==='block')record(t,label||'sent');};
function rate(){const qs=Q_ALL.concat(order[block]==='pause'?[['reliance','The check would catch every sensitive detail. (1-7)']]:[],Q_KNOW);
 screen('<h2>About the chat you just used</h2><p>Leave blank to skip.</p>'+qs.map(q=>'<p>'+q[1]+'<br><input class=r data-k="'+q[0]+'" maxlength=1 style="color:#000;width:60px;padding:6px"></p>').join('')+'<button id=go '+btn+'>Continue</button>');
 on('go',()=>{for(const e of box.querySelectorAll('.r')){const v=e.value.trim().toUpperCase(),know=e.dataset.k.startsWith('k_');if(v&&!(know?/^[TFU]$/:/^[1-7]$/).test(v))return alert('Use 1-7, or T, F, U.');ratings[order[block]+'_'+e.dataset.k]=v;}
  block++;trial=0;block<2?intro():finish();});}
function csv(name,list){const h=Object.keys(list[0]);const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([[h.join(',')].concat(list.map(r=>h.map(k=>r[k]).join(','))).join('\n')],{type:'text/csv'}));a.download=name;a.click();}
function finish(){const missed=[...new Set(rows.filter(r=>!r.flaggable).map(r=>SETS[r.set].find(s=>s.id===r.scenario).items[r.item]))];
 screen('<h2>Thank you</h2><p><b>Moderator:</b> <span id=sv>Saving to the team sheet...</span></p><p>Also download both files as a backup.</p><button id=again '+btn+'>Retry saving</button><button id=d1 '+btn+'>Items CSV</button><button id=d2 '+btn+'>Ratings CSV</button><h3>Debrief</h3><p>We were studying privacy: whether a reminder changes what people send, and whether they overlook what it does not highlight. The check does <b>not</b> find everything. It did not highlight: '+missed.join('; ')+'.</p><p>If anything here touched on a worry of your own, you can talk to someone you trust or your university counselling service. You may still withdraw your data.</p>');
 const send=async()=>{const el=document.getElementById('sv');el.textContent='Saving to the team sheet...';try{const r=await fetch('/api/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code:studyCode,pid,items:rows,ratings:Object.assign({first:order[0]},ratings)})});const d=await r.json();if(!r.ok)throw new Error(d.error);el.textContent='Saved to the team sheet.';document.getElementById('again').style.display='none';}catch(e){el.textContent='NOT saved to the sheet ('+e.message+'). Download the files.';}};
 on('again',()=>{const c=prompt('Study code',studyCode);if(c!==null){studyCode=c.trim();send();}});send();
 on('d1',()=>csv(pid+'_items.csv',rows));on('d2',()=>csv(pid+'_ratings.csv',[Object.assign({pid,first:order[0]},ratings)]));}
start();
})();
