/* Live AI replies, saved chat history, better name detection. All OFF in ?study=1. */
(function(){
if(new URLSearchParams(location.search).has('study'))return;

/* 1. AI replies (only the text actually sent, after any redaction) */
window.liveReply=async function(){
  try{
    const r=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:state.messages.filter(m=>m.text&&!m.streaming&&!m.failed).map(m=>({role:m.role,content:m.text}))})});
    const d=await r.json(); if(!r.ok)throw new Error(d.error);
    return d.reply;
  }catch(e){return '⚠️ AI is not connected ('+e.message+').';}
};

/* 2. History, stored only in this browser */
const KEY='pk_chats'; let current=Date.now();
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||[];}catch(e){return [];}};
const store=l=>{try{localStorage.setItem(KEY,JSON.stringify(l.slice(0,30)));}catch(e){}};
const holder=document.createElement('div');
document.querySelector('#sidebar .overflow-y-auto').prepend(holder);
function draw(){holder.innerHTML='<div class="px-2 mb-1.5 text-[11px] text-[#8e8e8e] uppercase">Chats</div>';
  load().forEach(c=>{const b=document.createElement('button');b.className='w-full text-left px-2.5 py-2 rounded-lg text-xs text-[#d4d4d4] hover:bg-[#212121] truncate'+(c.id===current?' bg-[#212121]':'');b.textContent=c.title;
    b.onclick=()=>{if(state.streamTimer){clearInterval(state.streamTimer);state.streamTimer=null;}current=c.id;closeInlineReminder();state.messages=JSON.parse(JSON.stringify(c.messages));renderMessages();closeMobileSidebar();draw();};holder.appendChild(b);});}
function save(){if(state.tempChat||!state.messages.length||state.messages.some(m=>m.streaming))return;
  const first=state.messages.find(m=>m.role==='user');if(!first)return;
  const l=load(),i=l.findIndex(c=>c.id===current),c={id:current,title:first.text.slice(0,40),messages:state.messages};
  if(i<0)l.unshift(c);else l[i]=c;store(l);draw();}
const render=renderMessages; renderMessages=function(){render();save();};
document.getElementById('menuResetBtn').addEventListener('click',()=>{current=Date.now();draw();});
els.deleteHistoryBtn.addEventListener('click',()=>{store(load().filter(c=>c.id!==current));current=Date.now();draw();});
draw();

/* 3. Name detection */
const COMMON=new Set(('kind sort bit lot little going trying looking thinking feeling doing getting worried sure not so very just also still really actually now here there fine okay good bad sad happy tired stressed confused anxious scared upset angry lonely '+
'the this that these those what when where why how who which can could would should will may might must do does did is are was were be been have has had i you he she it we they me him her us them my your his our their '+
'and but or if because then than as at by for from in into of on to with about after before please help thanks thank hello hi hey yes no maybe sometimes always never today tomorrow yesterday tonight '+
'monday tuesday wednesday thursday friday saturday sunday january february march april june july august september october november december eid ramadan puja '+
'english bangla banglish bangladesh dhaka chittagong chattogram sylhet rajshahi khulna google facebook youtube whatsapp messenger instagram gmail chatgpt gemini claude excel word python java '+
'allah god sir madam dear abbu ammu baba maa bhai vai apu friend family mom dad call write make give tell send fix explain plan study exam class university college job office home green road lab cgpa gpa '+
'ami amar amake tumi tomar apni apnar she se tar kintu ebong karon tai ekhon akhon keno ki kisu kichu onek khub aro ar na ha hae accha thik bujhtesi parchi korte hobe holo ache nai amra ora eta oita').split(' '));
const orig=detectSensitiveItems;
detectSensitiveItems=function(text,level){
  if(level==='off')return [];
  let found=orig(text,level).filter(d=>{if(d.category!=='name')return true;
    const w=d.text.split(/\s+/)[0];
    if(/[\u0980-\u09FF]/.test(w)){if(d.text==='এমন')return false;
      const x=d.text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');return new RegExp('(^|[^\\u0980-\\u09FF])'+x+'(ের|কে|র|ও)?($|[^\\u0980-\\u09FF])').test(text);}
    if(COMMON.has(w.toLowerCase()))return false;
    if(/^[a-z]/.test(w)){const known=BD_FIRST_NAMES.some(n=>n.toLowerCase()===w.toLowerCase());
      return known||new RegExp('(name is|amar naa?m|call me)\\s+'+w,'i').test(text);}
    return true;});
  if(state.mutedGroups.name)return found;
  const add=t=>{if(!COMMON.has(t.toLowerCase())&&!found.some(f=>f.text.toLowerCase().includes(t.toLowerCase())))found.push({id:'det_x'+found.length,text:t,category:'name',replacement:'[Name]',isIdentifier:true});};
  /* unlisted names: capitalised word mid-sentence, or before a kinship title */
  for(const m of text.matchAll(/(?<=[a-z0-9,;:] )([A-Z][a-z]{2,})\b/g))add(m[1]);
  for(const m of text.matchAll(/\b([A-Z][a-z]{2,})\s+(?:bhai|vai|vaiya|apu|sir|miss|madam|mam)\b/g))add(m[1]);
  return found;
};
})();
