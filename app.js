
const $=(s,e=document)=>e.querySelector(s);
function h(t,p={},...c){const e=document.createElement(t);for(const k in p){if(k==='class')e.className=p[k];else if(k.startsWith('on'))e.addEventListener(k.slice(2),p[k]);else e.setAttribute(k,p[k])}c.flat().forEach(x=>e.append(x==null?'':x));return e}
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(t._);t._=setTimeout(()=>t.classList.remove('on'),2200)}
const I={cm:'<svg viewBox="0 0 24 24"><path d="M21 12a8 8 0 0 1-11.600 7.100L3 20.500l1.500-5.200A8 8 0 1 1 21 12z"/></svg>',heart:'<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.600-9-9.300C1.700 7 4 4 7 4c2 0 3.700 1.100 5 3 1.300-1.900 3-3 5-3 3 0 5.300 3 4 6.700C19 15.400 12 20 12 20z"/></svg>',
 msg:'<svg viewBox="0 0 24 24"><path d="M22 3 2 10.500l7.500 3L12 21z"/><path d="M22 3 9.500 13.500"/></svg>'};
const svg=s=>{const t=document.createElement('template');t.innerHTML=s;return t.content.firstChild};
let db=null,user=null,assets=null,uid=null,view='home',viewArg=null,chatUnsub=null,ready=false;
const S={profiles:{},names:{},videos:[],likes:[],follows:[],stories:[],comments:[],inbox:[],reads:[],clikes:[]};
const me=()=>S.profiles[uid];
const avatar=(p,l)=>h('div',{class:'av'+(l?' l':'')},h('i',{},p&&p.photo?h('img',{src:p.photo,alt:''}):(p&&p.name?p.name:'?').trim().charAt(0).toUpperCase()));
const isF=(a,b)=>S.follows.some(f=>f.from===a&&f.to===b);
const nL=vid=>S.likes.filter(l=>l.vid===vid).length;
const fmt=n=>n>=1000?(n/1000).toFixed(1).replace('.0','')+' ming':String(n);

// ---------- ma'lumot ----------
function listen(path,fn,order){
  let q=db.collection(path);if(order)q=q.orderBy(order[0],order[1]);
  q.onSnapshot(s=>{fn(s.docs.map(d=>({id:d.id,...d.data()})));onData(path)},e=>console.error(path,e));
}
function onData(path){
  if((path==='comments'||path==='clikes')&&onData.cm)onData.cm();setNav();if(!ready)return;
  if(view==='feed'||view==='reels'){ if(path==='videos'){if(sig(S.videos)!==onData.sig)go(view,viewArg,true)} else paint(); return }
  if(['home','people','me','profile','chat'].includes(view)&&['profiles','follows','videos','stories','inbox','reads'].includes(path)&&!(view==='chat'&&viewArg))draw();
}
const sig=a=>a.map(v=>v.id).join();
function need(){
  if(!db||!uid){toast('Avval akkauntga kiring');return false}
  if(!me()){signup();return false}
  return true;
}
async function toggleLike(vid){
  if(!need())return;const r=db.doc('likes/'+vid+'_'+uid);
  try{S.likes.some(l=>l.vid===vid&&l.uid===uid)?await r.delete():await r.set({vid,uid,ts:Date.now()})}catch(e){toast('Xatolik, qayta urinib ko\'ring')}
}
async function toggleFollow(to){
  if(!need())return;if(to===uid)return;const r=db.doc('follows/'+uid+'_'+to);
  try{isF(uid,to)?await r.delete():await r.set({from:uid,to,ts:Date.now()})}catch(e){toast('Xatolik, qayta urinib ko\'ring')}
}

// ---------- ro'yxatdan o'tish ----------
function signup(){
  if($('.onb'))return;
  let file=null,okName=null,tm;
  const norm=v=>v.trim().toLowerCase(),valid=v=>/^[a-z0-9._]{3,20}$/.test(v);
  const fld=(l,el)=>h('div',{class:'fld'},h('label',{},l),el);
  const nm=h('input',{placeholder:'Ismingiz',maxlength:'40'}),un=h('input',{placeholder:'username',maxlength:'20',autocapitalize:'none',autocomplete:'off'}),bio=h('textarea',{rows:'3',maxlength:'150',placeholder:'O\'zingiz haqingizda yozing'}),city=h('input',{placeholder:'Shahar',maxlength:'40'}),link=h('input',{placeholder:'https://',maxlength:'100'});
  const G=['Aytmaslikni afzal ko\'raman','Erkak','Ayol'],gen=h('select',{},G.map(x=>h('option',{},x)));
  const hint=h('div',{class:'hint'}),btn=h('button',{class:'btn',disabled:''},'Akkaunt yaratish');
  const inp=h('input',{type:'file',accept:'image/*',hidden:''}),prev=h('div',{style:'display:flex;justify-content:center'},avatar({name:'?'},1));
  const chk=()=>{btn.disabled=!(okName&&nm.value.trim())};
  inp.onchange=()=>{const f=inp.files[0];if(!f)return;if(!f.type.startsWith('image/')){toast('Faqat rasm tanlang');return}if(f.size>20*1024*1024){toast('Rasm 20 MB dan oshmasin');return}file=f;prev.replaceChildren(avatar({photo:URL.createObjectURL(f),name:'?'},1))};
  un.addEventListener('input',()=>{okName=null;chk();clearTimeout(tm);const v=norm(un.value);
    if(!v){hint.textContent='';return}
    if(!valid(v)){hint.className='hint bad';hint.textContent='3-20 belgi: lotin harflari, raqam, nuqta, pastki chiziq';return}
    hint.className='hint mut';hint.textContent='Tekshirilmoqda...';
    tm=setTimeout(async()=>{try{const s=await db.doc('usernames/'+v).get();
      if(s.exists&&s.data().uid!==uid){hint.className='hint bad';hint.textContent='Bu nom band';return}
      okName=v;hint.className='hint ok';hint.textContent='Bu nom bo\'sh';chk()}catch(e){hint.textContent='Tekshirib bo\'lmadi'}},350)});
  nm.addEventListener('input',chk);
  btn.onclick=async()=>{const v=okName;
    if(link.value.trim()&&!/^https:\/\//.test(link.value.trim())){hint.className='hint bad';hint.textContent='Havola https:// bilan boshlansin';return}
    btn.disabled=true;
    try{const ref=db.doc('usernames/'+v),s=await ref.get();
      if(s.exists&&s.data().uid!==uid){hint.className='hint bad';hint.textContent='Bu nom band';return}
      await ref.set({uid});const c=await ref.get();
      if(c.data().uid!==uid){hint.className='hint bad';hint.textContent='Bu nom band';return}
      let photo=null;if(file&&assets)photo=(await assets.upload(file)).url;
      await db.doc('profiles/'+uid).set({name:nm.value.trim(),username:v,bio:bio.value.trim(),city:city.value.trim(),link:link.value.trim(),gender:gen.value,photo,provider:claude.provider||'',ts:Date.now()});
      m.remove();toast('Xush kelibsiz, @'+v)}catch(e){hint.className='hint bad';hint.textContent='Xatolik yuz berdi';btn.disabled=false}};
  const m=h('div',{class:'onb'},h('div',{class:'pad'},h('span',{class:'logo'},'ZORIVA'),h('p',{class:'tag'},'Videolar, hikoyalar va suhbatlar bir joyda'),
    
    h('div',{class:'orn'},'Profilingiz'),prev,assets?h('button',{class:'btn s',style:'display:block;margin:12px auto 18px;background:none;color:var(--acc)',onclick:()=>inp.click()},'Profil rasmini tanlash'):'',inp,
    fld('Ism',nm),fld('Username',un),fld('Bio',bio),fld('Shahar',city),fld('Havola',link),fld('Jins',gen),hint,btn,
    h('button',{class:'btn s',style:'width:100%;margin-top:10px;background:none',onclick:()=>m.remove()},'Hozircha kirmayman')));
  $('#app').append(m);
}
function go(v,a,keep){if(chatUnsub&&!(v==='chat'&&a)){chatUnsub();chatUnsub=null}view=v;viewArg=a;draw(keep)}
function draw(){
  const m=$('#main');
  document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===(view==='reels'?'feed':view)));
  m.replaceChildren();setNav();
  if(!db){m.append(h('div',{class:'empty'},h('div',{},h('div',{class:'logo'},'ZORIVA'),h('p',{class:'mut',style:'margin-top:10px'},'Platformaga kirish uchun sahifani yangilang va akkauntga kiring.'))));return}
  ({edit:()=>editPage(m),home:()=>home(m),feed:()=>feed(m,S.videos.filter(v=>v.place==='reel'||(!v.place&&v.kind!=='photo'))),reels:()=>feed(m,S.videos.filter(v=>v.uid===viewArg.uid&&v.kind!=='photo'),viewArg.id,true),people:()=>people(m),up:()=>upload(m),chat:()=>chatView(m),me:()=>profile(m,uid),profile:()=>profile(m,viewArg)})[view]();
}
const io=new IntersectionObserver(es=>es.forEach(e=>{const v=e.target.querySelector('video');e.isIntersecting&&e.intersectionRatio>.6?playV(v):v.pause()}),{threshold:[0,.6]});
function feed(m,list,startId,back){
  onData.sig=sig(S.videos);
  const f=h('div',{class:'feed'});
  if(!list.length)m.append(h('div',{class:'empty'},h('div',{},h('div',{class:'logo'},'ZORIVA'),h('p',{class:'mut',style:'margin-top:10px'},'Hali birorta video joylanmagan. Birinchi bo\'lib «+» tugmasi orqali video joylang.'))));
  list.forEach(v=>f.append(reel(v)));
  if(list.length){m.append(f);const s=startId&&f.querySelector('[data-id="'+startId+'"]');if(s)s.scrollIntoView()}
  if(back)m.append(h('button',{class:'ib back',onclick:()=>go('profile',viewArg.uid),'aria-label':'Orqaga'},'‹'));
  f.querySelectorAll('.reel').forEach(r=>io.observe(r));paint();
}
function reel(v){
  const p=S.profiles[v.uid]||{name:'?',username:'noma\'lum'};
  const vid=frameVid(v.url,{loop:''});
  const fb=h('button',{class:'fbtn',onclick:e=>{e.stopPropagation();toggleFollow(v.uid)}},'Kuzatish');
  const lk=h('button',{class:'lk','aria-label':'Layk',onclick:e=>{e.stopPropagation();toggleLike(v.id)}},svg(I.heart),h('span',{},'0'));
  const mb=h('button',{'aria-label':'Yuborish',onclick:e=>{e.stopPropagation();shareSheet(v)}},svg(I.msg),h('span',{},'Yuborish'));
  const cb=h('button',{'aria-label':'Izohlar',onclick:e=>{e.stopPropagation();comments(v.id)}},svg(I.cm),h('span',{class:'cc'},'0'));

  const r=h('div',{class:'reel','data-id':v.id,'data-uid':v.uid},vid,h('div',{class:'shade'}),
    h('div',{class:'top'},h('span',{class:'logo'},'ZORIVA')),
    h('div',{class:'info'},h('div',{class:'who',onclick:e=>{e.stopPropagation();go('profile',v.uid)}},avatar(p),h('b',{},'@'+p.username),fb),h('div',{class:'cap'},v.caption||'')),
    h('div',{class:'rail'},lk,cb,mb));
  attachPlayer(r,vid);
  let last=0;r.addEventListener('dblclick',()=>{if(!S.likes.some(l=>l.vid===v.id&&l.uid===uid))toggleLike(v.id)});
  return r;
}
function paint(){
  document.querySelectorAll('.reel,.post').forEach(r=>{const id=r.dataset.id,u=r.dataset.uid,lk=r.querySelector('.lk'),on=S.likes.some(l=>l.vid===id&&l.uid===uid);
    lk.classList.toggle('on',on);lk.lastChild.textContent=fmt(nL(id));const cc=r.querySelector('.cc');if(cc)cc.textContent=S.comments.filter(c=>c.vid===id).length;
    const fb=r.querySelector('.fbtn');if(!fb)return;fb.style.display=u===uid?'none':'';const f=isF(uid,u);fb.classList.toggle('on',f);fb.textContent=f?'Kuzatilmoqda':'Kuzatish'});
}
function people(m){
  const q=h('input',{placeholder:'Foydalanuvchi qidirish...',autocomplete:'off'}),list=h('div');
  const fill=()=>{list.replaceChildren();const s=q.value.trim().toLowerCase();
    const ps=Object.entries(S.profiles).filter(([id,p])=>id!==uid&&(!s||p.username.includes(s)||p.name.toLowerCase().includes(s)));
    if(!ps.length)list.append(h('p',{class:'mut pad'},Object.keys(S.profiles).length<=(me()?1:0)?'Hali boshqa foydalanuvchilar yo\'q.':'Hech kim topilmadi.'));
    ps.forEach(([id,p])=>list.append(h('div',{class:'row',onclick:()=>go('profile',id)},avatar(p),h('div',{class:'t'},h('b',{},'@'+p.username),h('span',{},p.name)),
      h('button',{class:'btn s'+(isF(uid,id)?' on':''),onclick:e=>{e.stopPropagation();toggleFollow(id)}},isF(uid,id)?'Kuzatilmoqda':'Kuzatish'))))};
  q.addEventListener('input',fill);fill();
  m.append(h('div',{class:'col'},h('div',{class:'bar'},h('span',{class:'logo'},'Odamlar')),h('div',{class:'pad',style:'padding-bottom:6px'},q),h('div',{class:'scroll'},list)));
}
let ptab='grid';
function profile(m,id){
  const p=S.profiles[id];
  if(!p){m.append(h('div',{class:'empty'},h('div',{},h('p',{class:'mut'},id===uid?'Profilingiz hali yaratilmagan.':'Foydalanuvchi topilmadi.'),id===uid?h('button',{class:'btn',style:'margin-top:14px',onclick:()=>need()},'Akkaunt yaratish'):'')));return}
  const own=id===uid,all=S.videos.filter(v=>v.uid===id),vs=ptab==='reels'?all.filter(v=>v.kind==='video'&&v.place==='reel'):all;
  const g=h('div',{class:'grid'});vs.forEach(v=>g.append(h('div',{onclick:()=>openMedia(v)},thumb(v),h('span',{},'♥ '+nL(v.id)+(v.kind==='video'?'  ▶':'')))));
  const st=(n,l)=>h('div',{},h('b',{},n),l);
  const avw=h('div',{style:'position:relative;flex:none',...(own?{onclick:()=>go('edit')}:{})},avatar(p,1),own?h('span',{class:'plusb'},'+'):'');
  const hls=h('div',{style:'display:flex;gap:12px;overflow-x:auto;margin-top:14px'});
  if(own)hls.append(h('div',{class:'hl',onclick:()=>go('up',{dest:'story'})},h('div',{},'+'),'Yangi'));
  if(activeStories().some(s=>s.uid===id))hls.append(h('div',{class:'hl',onclick:()=>storyViewer(id)},h('div',{},'◉'),'Hikoya'));
  const tab=(k,ic)=>h('button',{class:ptab===k?'on':'','aria-label':k,onclick:()=>{ptab=k;draw()}},ic);
  const btns=own?h('div',{style:'display:flex;gap:8px;margin-top:14px'},h('button',{class:'btn s',style:'flex:1;padding:10px',onclick:()=>go('edit')},'Profilni tahrirlash'),h('button',{class:'btn s',style:'flex:1;padding:10px',onclick:async()=>{try{if(navigator.share)await navigator.share({title:'ZORIVA @'+p.username,url:location.href});else{await navigator.clipboard.writeText(location.href);toast('Havola nusxalandi')}}catch(e){}}},'Profilni ulashish'))
   :h('div',{style:'display:flex;gap:8px;margin-top:14px'},h('button',{class:'btn'+(isF(uid,id)?' s on':''),style:'flex:1;padding:10px',onclick:()=>toggleFollow(id)},isF(uid,id)?'Kuzatilmoqda':'Kuzatish'),h('button',{class:'btn s',style:'flex:1;padding:10px',onclick:()=>{if(need())go('chat',id)}},'Xabar'));
  m.append(h('div',{class:'scroll'},
    h('div',{class:'bar',style:'justify-content:space-between'},own?h('button',{class:'ib',onclick:()=>go('up'),'aria-label':'Yangi'},'＋'):h('button',{class:'ib',onclick:()=>go('people'),'aria-label':'Orqaga'},'‹'),h('b',{style:'font-size:20px'},p.username),h('span',{style:'width:36px'})),
    h('div',{class:'pad',style:'padding-bottom:10px'},
      h('div',{style:'display:flex;gap:20px;align-items:center'},avw,h('div',{style:'flex:1;min-width:0'},h('b',{style:'font-size:17px'},p.name),h('div',{class:'stats',style:'margin:10px 0 0;justify-content:space-between;text-align:left'},st(all.length,'post'),st(S.follows.filter(f=>f.to===id).length,'kuzatuvchi'),st(S.follows.filter(f=>f.from===id).length,'kuzatilmoqda')))),
      p.bio?h('p',{style:'margin-top:12px;font-size:14px;line-height:1.45;white-space:pre-wrap'},p.bio):'',p.city?h('p',{class:'mut',style:'margin-top:6px;font-size:13px'},'📍 '+p.city):'',
      p.link&&/^https:\/\//.test(p.link)?h('a',{href:p.link,target:'_blank',rel:'noopener',style:'display:block;margin-top:6px;font-size:14px;color:var(--acc);overflow-wrap:anywhere'},p.link.replace(/^https:\/\//,'')):'',
      btns,hls),
    h('div',{class:'tabs'},tab('grid','▦'),tab('reels','▶')),
    vs.length?g:h('p',{class:'mut pad',style:'text-align:center'},own?'Hali hech narsa joylamadingiz.':'Hali post yo\'q.')));
}
function upload(m){
  if(!need()){go('home');return}
  if(!assets){m.append(h('div',{class:'empty'},h('p',{class:'mut'},'Yuklash bu akkaunt uchun hozircha yoqilmagan.')));return}
  let file=null,dest=(viewArg&&viewArg.dest)||'post';
  const inp=h('input',{type:'file',accept:'image/*,video/*',hidden:''}),pvBox=h('div'),cap=h('textarea',{rows:'3',maxlength:'200',placeholder:'Izoh yozing...'});
  const lab=h('div',{class:'btn s',style:'text-align:center;cursor:pointer',onclick:()=>inp.click()},'Rasm yoki video tanlash');
  const pub=h('button',{class:'btn',disabled:''},'Joylash');
  const names={post:'Post',reel:'Rels',story:'Hikoya'},seg=h('div',{class:'seg'});
  const drawSeg=()=>{seg.replaceChildren();Object.keys(names).forEach(k=>seg.append(h('button',{class:'btn s'+(dest===k?' on':''),onclick:()=>{dest=k;drawSeg();cap.style.display=k==='story'?'none':''}},names[k])))};drawSeg();cap.style.display=dest==='story'?'none':'';
  inp.onchange=()=>{const f=inp.files[0];if(!f)return;if(!/^(image|video)\//.test(f.type)){toast('Faqat rasm yoki video tanlang');return}
    if(f.size>20*1024*1024){toast('Fayl 20 MB dan oshmasligi kerak');return}
    file=f;const u=URL.createObjectURL(f);pvBox.replaceChildren(f.type.startsWith('video/')?h('video',{src:u,controls:'',playsinline:'',muted:'',style:'width:100%;max-height:300px;border-radius:12px;background:#000'}):h('img',{src:u,alt:'',style:'width:100%;max-height:300px;object-fit:cover;border-radius:12px'}));lab.textContent=f.name;pub.disabled=false};
  pub.onclick=async()=>{const kind=file.type.startsWith('video/')?'video':'photo';
    if(dest==='reel'&&kind!=='video'){toast('Rels faqat video bo\'ladi');return}
    pub.disabled=true;pub.textContent='Yuklanmoqda...';
    try{const a=await assets.upload(file);
      if(dest==='story')await db.collection('stories').add({uid,url:a.url,kind,ts:Date.now()});
      else await db.collection('videos').add({uid,url:a.url,assetId:a.id,kind,place:dest,caption:cap.value.trim(),ts:Date.now()});
      toast('Joylandi');go('home')}
    catch(e){toast('Yuklab bo\'lmadi: '+(e&&e.message?e.message:'xatolik'));pub.disabled=false;pub.textContent='Joylash'}};
  m.append(h('div',{class:'scroll'},h('div',{class:'bar'},h('span',{class:'logo'},'Yangi')),h('div',{class:'pad',style:'display:flex;flex-direction:column;gap:12px'},seg,h('p',{class:'mut'},'Hikoya 24 soatdan keyin yo\'qoladi. Fayl 20 MB gacha.'),inp,lab,pvBox,cap,pub)));
}
let chatFilter='all';
function chatView(m){
  if(!need()){go('home');return}
  if(viewArg)return thread(m,viewArg);
  const mine=S.inbox.filter(i=>(i.a===uid||i.b===uid)&&S.profiles[i.a===uid?i.b:i.a]).sort((a,b)=>b.ts-a.ts);
  const q=h('input',{placeholder:'Suhbatlarni qidirish...',autocomplete:'off',style:'border-radius:22px'});
  const ppl=h('div',{style:'display:flex;gap:14px;padding:12px 16px 4px;overflow-x:auto'}),pills=h('div',{class:'seg',style:'padding:6px 16px 8px'}),list=h('div');
  Object.entries(S.profiles).filter(([id])=>id!==uid&&isF(uid,id)).slice(0,20).forEach(([id,p])=>{const a=avatar(p);a.className='av m';ppl.append(h('div',{style:'flex:none;width:68px;text-align:center;cursor:pointer',onclick:()=>go('chat',id)},a,h('div',{class:'mut',style:'font-size:12px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'},p.username)))});
  const unreadN=mine.filter(isUnread).length;
  const drawPills=()=>{pills.replaceChildren();[['all','Hammasi'],['unread','O\'qilmagan'+(unreadN?' '+unreadN:'')]].forEach(([k,l])=>pills.append(h('button',{class:'btn s'+(chatFilter===k?' on':''),onclick:()=>{chatFilter=k;drawPills();fill()}},l)))};
  const fill=()=>{list.replaceChildren();const s=q.value.trim().toLowerCase();
    let items=mine.filter(i=>{const o=S.profiles[i.a===uid?i.b:i.a];return !s||o.username.includes(s)||o.name.toLowerCase().includes(s)});
    if(chatFilter==='unread')items=items.filter(isUnread);
    if(!items.length)list.append(h('p',{class:'mut pad',style:'text-align:center'},mine.length?'Hech narsa topilmadi.':'Hali suhbat yo\'q. Yuqoridagi odamlardan birini tanlang yoki ✎ tugmasini bosing.'));
    items.forEach(i=>{const oid=i.a===uid?i.b:i.a,o=S.profiles[oid],un=isUnread(i);
      list.append(h('div',{class:'row',onclick:()=>go('chat',oid)},avatar(o),h('div',{class:'t'},h('b',{style:un?'':'font-weight:500'},o.name||o.username),h('span',{style:un?'color:#fff;font-weight:600':''},(i.from===uid?'Siz: ':'')+i.last+' · '+ago(i.ts))),un?h('i',{class:'udot'}):''))})};
  q.addEventListener('input',fill);drawPills();fill();
  m.append(h('div',{class:'col'},h('div',{class:'bar',style:'justify-content:space-between'},h('b',{style:'font-size:20px'},me().username),h('button',{class:'ib',onclick:()=>personSheet('Yangi xabar','Yozish',(id,b,close)=>{close();go('chat',id)}),'aria-label':'Yangi xabar'},'✎')),h('div',{class:'scroll'},h('div',{style:'padding:12px 16px 0'},q),ppl,pills,list)));
}
function thread(m,other){
  const p=S.profiles[other];if(!p){go('chat');return}
  const pair=pairId(uid,other),box=h('div',{class:'msgs'});
  const inp=h('input',{placeholder:'Xabar yozing...',maxlength:'500',autocomplete:'off'}),send=h('button',{class:'btn'},'Yuborish');
  const go_=async()=>{const t=inp.value.trim();if(!t)return;inp.value='';try{await sendMsg(other,{text:t},t)}catch(e){toast('Yuborilmadi');inp.value=t}};
  send.onclick=go_;inp.onkeydown=e=>{if(e.key==='Enter')go_()};
  m.append(h('div',{class:'col'},h('div',{class:'bar'},h('button',{class:'ib',onclick:()=>go('chat'),'aria-label':'Orqaga'},'‹'),h('div',{style:'display:flex;align-items:center;gap:10px;cursor:pointer',onclick:()=>go('profile',other)},avatar(p),h('div',{},h('b',{style:'display:block'},p.name||p.username),h('span',{class:'mut',style:'font-size:12px'},'@'+p.username)))),box,h('div',{class:'compose'},inp,send)));
  chatUnsub=db.collection('chats/'+pair+'/msgs').orderBy('ts','asc').onSnapshot(s=>{
    box.replaceChildren();if(!s.docs.length)box.append(h('p',{class:'mut',style:'text-align:center;margin:auto'},'Suhbatni boshlang.'));
    s.docs.forEach(d=>{const x=d.data(),cls=x.from===uid?' me':'';
      if(x.vid){const v=S.videos.find(q=>q.id===x.vid);const a=S.profiles[v&&v.uid];box.append(h('div',{class:'m sh'+cls,onclick:()=>v&&openMedia(v)},v?[h('div',{class:'shth'},thumb(v)),h('span',{},(a?'@'+a.username:'')+(v.caption?' · '+v.caption:''))]:'Video topilmadi'))}
      else box.append(h('div',{class:'m'+cls},x.text))});
    box.scrollTop=box.scrollHeight;markRead(pair)},e=>console.error(e));
}
function thumb(v){return v.kind==='photo'?h('img',{src:v.url,alt:'',style:'width:100%;height:100%;object-fit:cover'}):frameVid(v.url,{style:'width:100%;height:100%;object-fit:cover'})}
function activeStories(){return S.stories.filter(s=>s.ts>Date.now()-864e5)}
function home(m){
  const row=h('div',{style:'display:flex;gap:14px;padding:12px 16px;overflow-x:auto;border-bottom:1px solid var(--line)'});
  const item=(p,label,fn,plus)=>{const a=avatar(p);a.className='av m';if(plus)a.append(h('span',{style:'position:absolute'},''));
    return h('div',{style:'display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;flex:none;width:68px',onclick:fn},a,h('span',{class:'mut',style:'font-size:12px;max-width:68px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap'},label))};
  const act=activeStories(),us=[...new Set(act.map(s=>s.uid))];
  row.append(item(me()||{name:'+'},'Hikoyangiz',()=>{if(!need())return;us.includes(uid)?storyViewer(uid):go('up',{dest:'story'})}));
  us.filter(u=>u!==uid).forEach(u=>row.append(item(S.profiles[u],'@'+(S.profiles[u]?S.profiles[u].username:'?'),()=>storyViewer(u))));
  const posts=S.videos.filter(v=>v.place!=='reel');
  const list=h('div');posts.forEach(v=>list.append(postCard(v)));
  if(!posts.length)list.append(h('p',{class:'mut pad',style:'text-align:center'},'Hali post yo\'q. «+» tugmasi orqali birinchi postni joylang.'));
  m.append(h('div',{class:'col'},h('div',{class:'bar',style:'justify-content:space-between'},h('button',{class:'ib',onclick:()=>go('up'),'aria-label':'Yangi'},'＋'),h('span',{class:'logo'},'ZORIVA'),h('button',{class:'ib',onclick:()=>go('chat'),'aria-label':'Xabarlar'},svg(I.msg))),h('div',{class:'scroll'},row,list)));
  paint();
}
function postCard(v){
  const p=S.profiles[v.uid]||{name:'?',username:'noma\'lum'};
  const med=v.kind==='photo'?h('img',{src:v.url,alt:'',style:'width:100%;display:block;max-height:70vh;object-fit:cover'}):pvid(v);
  const lk=h('button',{class:'lk ib2','aria-label':'Layk',onclick:()=>toggleLike(v.id)},svg(I.heart),h('span',{},'0'));
  const cb=h('button',{class:'ib2','aria-label':'Izohlar',onclick:()=>comments(v.id)},svg(I.cm),h('span',{class:'cc'},'0'));
  return h('div',{class:'post','data-id':v.id,'data-uid':v.uid},h('div',{class:'row',style:'padding:10px 14px',onclick:()=>go('profile',v.uid)},avatar(p),h('b',{style:'font-size:14px'},'@'+p.username)),med,h('div',{style:'display:flex;gap:18px;padding:10px 14px'},lk,cb,h('button',{class:'ib2','aria-label':'Yuborish',onclick:()=>shareSheet(v)},svg(I.msg))),v.caption?h('p',{style:'padding:0 14px 14px;font-size:14px;line-height:1.4'},h('b',{},p.username+' '),v.caption):'');
}
function storyViewer(u){
  const items=activeStories().filter(s=>s.uid===u).sort((a,b)=>a.ts-b.ts);if(!items.length)return;
  const p=S.profiles[u]||{name:'?',username:'?'};let i=0,tm;
  const bars=h('div',{style:'display:flex;gap:4px;position:absolute;top:10px;left:10px;right:10px;z-index:2'},items.map(()=>h('i',{style:'flex:1;height:3px;border-radius:2px;background:#ffffff55'})));
  const stage=h('div',{style:'position:absolute;inset:0;display:grid;place-items:center'});
  const close=()=>{clearTimeout(tm);m.remove()};
  const next=()=>{i++;show()};
  const show=()=>{clearTimeout(tm);if(i>=items.length||i<0)return close();const s=items[i];
    [...bars.children].forEach((b,k)=>b.style.background=k<=i?'#fff':'#ffffff55');stage.replaceChildren();
    if(s.kind==='video'){const v=h('video',{src:s.url,autoplay:'',playsinline:'',style:'max-width:100%;max-height:100%'});v.onended=next;v.play().catch(()=>{v.muted=true;v.play().catch(()=>{})});stage.append(v)}
    else{stage.append(h('img',{src:s.url,alt:'',style:'max-width:100%;max-height:100%'}));tm=setTimeout(next,5000)}};
  stage.addEventListener('click',e=>{const r=stage.getBoundingClientRect();if(e.clientX-r.left<r.width/3){i=Math.max(0,i-1);show()}else next()});
  const head=h('div',{style:'position:absolute;top:24px;left:12px;right:12px;display:flex;align-items:center;gap:10px;z-index:2'},avatar(p),h('b',{style:'flex:1'},'@'+p.username),h('button',{class:'ib',onclick:close,'aria-label':'Yopish'},'✕'));
  const m=h('div',{class:'modal',style:'padding:0;background:#000;z-index:50'},stage,bars,head);
  $('#app').append(m);show();
}
function comments(vid){
  let replyTo=null;const open={};
  const list=h('div',{style:'flex:1;overflow-y:auto'}),inp=h('input',{placeholder:'Izoh qo\'shing...',maxlength:'200',autocomplete:'off',style:'border-radius:22px'}),btn=h('button',{class:'btn s',style:'display:none'},'Yuborish');
  const emo=h('div',{class:'emo'},['❤️','🙌','🔥','👏','😢','😍','😮','😂'].map(e=>h('button',{'aria-label':e,onclick:()=>{inp.value+=e;inp.focus();inp.dispatchEvent(new Event('input'))}},e)));
  const row=(c,isRe)=>{const p=S.profiles[c.uid]||{username:'?',name:'?'},n=S.clikes.filter(x=>x.cid===c.id).length,on=S.clikes.some(x=>x.cid===c.id&&x.uid===uid);
    return h('div',{class:'cmr',style:isRe?'padding-left:44px':''},avatar(p),h('div',{class:'bd'},h('b',{},p.username),h('small',{},ago(c.ts)),h('div',{},c.text),h('button',{class:'rp',onclick:()=>{replyTo=c.re||c.id;inp.value='@'+p.username+' ';inp.placeholder='Javob yozing...';inp.focus();inp.dispatchEvent(new Event('input'))}},'Javob berish')),
      h('button',{class:'chl'+(on?' on':''),'aria-label':'Layk',onclick:()=>toggleCLike(c.id)},svg(I.heart),n?String(n):''))};
  const fill=()=>{const keep=list.scrollTop;list.replaceChildren();const all=S.comments.filter(c=>c.vid===vid).sort((a,b)=>a.ts-b.ts);
    if(!all.length)list.append(h('p',{class:'mut',style:'text-align:center;margin-top:30px'},'Hali izoh yo\'q. Birinchi bo\'ling.'));
    all.filter(c=>!c.re).forEach(c=>{list.append(row(c,false));const rs=all.filter(r=>r.re===c.id);
      if(rs.length){list.append(h('button',{class:'rp',style:'background:none;border:0;color:var(--mut);font:inherit;font-size:13px;font-weight:600;margin:0 0 4px 44px;cursor:pointer',onclick:()=>{open[c.id]=!open[c.id];fill()}},open[c.id]?'— Javoblarni yashirish':'— '+rs.length+' ta javobni ko\'rish'));
        if(open[c.id])rs.forEach(r=>list.append(row(r,true)))}});list.scrollTop=keep};
  const send=async()=>{if(!need())return;const t=inp.value.trim();if(!t)return;const re=replyTo;inp.value='';replyTo=null;inp.placeholder='Izoh qo\'shing...';btn.style.display='none';if(re)open[re]=true;
    try{await db.collection('comments').add({vid,uid,text:t,ts:Date.now(),re:re||null})}catch(e){toast('Yuborilmadi');inp.value=t}};
  btn.onclick=send;inp.onkeydown=e=>{if(e.key==='Enter')send()};inp.addEventListener('input',()=>{btn.style.display=inp.value.trim()?'':'none'});
  const m=h('div',{class:'modal',style:'align-items:flex-end;padding:0',onclick:e=>{if(e.target===m){onData.cm=null;m.remove()}}},
    h('div',{class:'box',style:'border-radius:20px 20px 0 0;height:78%;padding:10px 14px 12px;gap:4px'},h('div',{style:'width:44px;height:4px;border-radius:2px;background:#555;margin:0 auto 6px'}),h('b',{style:'text-align:center;margin-bottom:4px'},'Izohlar'),list,emo,h('div',{style:'display:flex;gap:8px;align-items:center'},avatar(me()),inp,btn)));
  onData.cm=fill;fill();$('#app').append(m);
}
function photoView(v){const m=h('div',{class:'modal',style:'padding:0;background:#000;z-index:50;justify-content:center',onclick:()=>m.remove()},h('img',{src:v.url,alt:'',style:'max-width:100%;max-height:100%;margin:auto'}));$('#app').append(m)}

function ago(ts){const s=(Date.now()-ts)/1000;if(s<60)return 'hozir';if(s<3600)return Math.floor(s/60)+' daq';if(s<86400)return Math.floor(s/3600)+' soat';return Math.floor(s/86400)+' kun'}
const pairId=(a,b)=>[a,b].sort().join('__');
async function sendMsg(other,x,last){const pair=pairId(uid,other),ts=Date.now();await db.collection('chats/'+pair+'/msgs').add({from:uid,ts,...x});await db.doc('inbox/'+pair).set({a:uid,b:other,from:uid,last:String(last).slice(0,60),ts})}
function markRead(pair){return db.doc('reads/'+uid+'_'+pair).set({uid,pair,ts:Date.now()}).catch(()=>{})}
function isUnread(i){return i.from!==uid&&!S.reads.some(r=>r.pair===i.id&&r.uid===uid&&r.ts>=i.ts)}
function setNav(){const n=$('#navme');if(n){const p=me();n.replaceChildren(p&&p.photo?h('img',{src:p.photo,class:'nv',alt:''}):svg('<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>'))}
  const d=$('#dot');if(d)d.style.display=uid&&S.inbox.some(i=>(i.a===uid||i.b===uid)&&isUnread(i))?'block':'none'}
async function toggleCLike(cid){if(!need())return;const r=db.doc('clikes/'+cid+'_'+uid);try{S.clikes.some(x=>x.cid===cid&&x.uid===uid)?await r.delete():await r.set({cid,uid,ts:Date.now()})}catch(e){toast('Xatolik')}}
function openMedia(v){v.kind==='photo'?photoView(v):go('reels',{uid:v.uid,id:v.id})}
function personSheet(title,label,onPick){
  if(!need())return;
  const q=h('input',{placeholder:'Qidirish...',autocomplete:'off'}),list=h('div',{style:'flex:1;overflow-y:auto'});
  const close=()=>m.remove();
  const fill=()=>{list.replaceChildren();const s=q.value.trim().toLowerCase();
    const ps=Object.entries(S.profiles).filter(([id,p])=>id!==uid&&(!s||p.username.includes(s)||p.name.toLowerCase().includes(s))).sort((a,b)=>isF(uid,b[0])-isF(uid,a[0]));
    if(!ps.length)list.append(h('p',{class:'mut'},'Hech kim topilmadi.'));
    ps.forEach(([id,p])=>{const b=h('button',{class:'btn s'},label);b.onclick=async()=>{b.disabled=true;try{await onPick(id,b,close)}catch(e){toast('Xatolik');b.disabled=false}};
      list.append(h('div',{class:'row',style:'cursor:default;padding:8px 2px'},avatar(p),h('div',{class:'t'},h('b',{},p.name||p.username),h('span',{},'@'+p.username)),b))})};
  q.addEventListener('input',fill);fill();
  const m=h('div',{class:'modal',style:'align-items:flex-end;padding:0',onclick:e=>{if(e.target===m)close()}},h('div',{class:'box',style:'border-radius:20px 20px 0 0;height:70%;gap:10px'},h('b',{style:'text-align:center'},title),q,list));
  $('#app').append(m);
}
function shareSheet(v){personSheet('Yuborish','Yuborish',async(id,b)=>{await sendMsg(id,{vid:v.id},'🎬 Video yubordi');b.textContent='Yuborildi'})}
function editPage(m){
  const p=me();if(!p){go('home');return}let file=null;
  const fld=(l,el)=>h('div',{class:'fld'},h('label',{},l),el);
  const nm=h('input',{value:p.name,maxlength:'40'}),un=h('input',{value:p.username,maxlength:'20',autocapitalize:'none',autocomplete:'off'}),bio=h('textarea',{rows:'3',maxlength:'150'}),link=h('input',{value:p.link||'',placeholder:'https://',maxlength:'100'}),city=h('input',{value:p.city||'',placeholder:'Shahar',maxlength:'40'});
  const G=['Aytmaslikni afzal ko\'raman','Erkak','Ayol'],gen=h('select',{},G.map(x=>h('option',{},x)));
  bio.value=p.bio||'';gen.value=p.gender||G[0];
  const hint=h('div',{class:'hint'}),inp=h('input',{type:'file',accept:'image/*',hidden:''}),prev=h('div',{style:'display:flex;justify-content:center'},avatar(p,1));
  inp.onchange=()=>{const f=inp.files[0];if(!f)return;if(!f.type.startsWith('image/')){toast('Faqat rasm tanlang');return}if(f.size>20*1024*1024){toast('Rasm 20 MB dan oshmasin');return}file=f;prev.replaceChildren(avatar({photo:URL.createObjectURL(f),name:p.name},1))};
  const done=h('button',{class:'btn s',style:'margin-left:auto'},'Tayyor');
  done.onclick=async()=>{const nu=un.value.trim().toLowerCase();hint.className='hint bad';
    if(!nm.value.trim()){hint.textContent='Ism bo\'sh bo\'lmasin';return}
    if(!/^[a-z0-9._]{3,20}$/.test(nu)){hint.textContent='Username: 3-20 belgi (a-z, 0-9, nuqta, pastki chiziq)';return}
    if(link.value.trim()&&!/^https:\/\//.test(link.value.trim())){hint.textContent='Havola https:// bilan boshlansin';return}
    done.disabled=true;
    try{if(nu!==p.username){const ref=db.doc('usernames/'+nu),s=await ref.get();if(s.exists&&s.data().uid!==uid){hint.textContent='Bu nom band';done.disabled=false;return}
        await ref.set({uid});const c=await ref.get();if(c.data().uid!==uid){hint.textContent='Bu nom band';done.disabled=false;return}
        await db.doc('usernames/'+p.username).delete().catch(()=>{})}
      let photo=p.photo||null;if(file){if(!assets){toast('Rasm yuklash yoqilmagan');done.disabled=false;return}photo=(await assets.upload(file)).url}
      await db.doc('profiles/'+uid).set({...p,name:nm.value.trim(),username:nu,bio:bio.value.trim(),link:link.value.trim(),city:city.value.trim(),gender:gen.value,photo});toast('Saqlandi');go('me')}
    catch(e){hint.textContent='Saqlab bo\'lmadi';done.disabled=false}};
  m.append(h('div',{class:'col'},h('div',{class:'bar'},h('button',{class:'ib',onclick:()=>go('me'),'aria-label':'Orqaga'},'‹'),h('b',{style:'font-size:18px'},'Profilni tahrirlash'),done),
    h('div',{class:'scroll'},h('div',{class:'pad'},prev,h('button',{class:'btn s',style:'display:block;margin:12px auto 18px;background:none;color:var(--acc)',onclick:()=>inp.click()},'Rasm yoki avatarni o\'zgartirish'),inp,fld('Ism',nm),fld('Username',un),fld('Bio',bio),fld('Havola',link),fld('Shahar',city),fld('Jins',gen),hint,h('button',{class:'btn s',style:'width:100%;margin-top:14px',onclick:()=>claude.signOut()},'Akkauntdan chiqish')))));
}

const postIO=new IntersectionObserver(es=>es.forEach(e=>{const v=e.target._v;if(!v)return;e.isIntersecting&&e.intersectionRatio>.6?playV(v):v.pause()}),{threshold:[0,.6]});
let soundOn=true;
const icPlay='<svg viewBox="0 0 24 24" style="width:76px;height:76px;fill:#fff;stroke:none;filter:drop-shadow(0 2px 10px rgba(0,0,0,.6))"><path d="M7 4.500v15l13-7.500z"/></svg>';
const icSpk=on=>on?'<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/></svg>':'<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="m17 9 5 6m0-6-5 6"/></svg>';
function syncSnd(){document.querySelectorAll('.reel video,.post video').forEach(v=>{if(v.dataset.fm!=='1')v.muted=!soundOn});document.querySelectorAll('.spk').forEach(b=>b.replaceChildren(svg(icSpk(soundOn))))}
function playV(v){v.muted=!soundOn;const pr=v.play();if(pr&&pr.catch)pr.catch(()=>{v.muted=true;v.dataset.fm='1';v.play().catch(()=>{})})}
function frameVid(src,extra){
  const vd=h('video',{src,playsinline:'',preload:'auto',...extra});vd.muted=true;vd.style.opacity='0';vd.style.transition='opacity .4s';
  const show=()=>{if(vd.videoWidth)vd.style.opacity='1'};
  vd.addEventListener('loadedmetadata',()=>{if(vd.paused){try{vd.currentTime=Math.min(.2,(vd.duration||1)/2)}catch(e){}}});
  vd.addEventListener('seeked',show);vd.addEventListener('playing',show);vd.addEventListener('loadeddata',()=>{if(vd.currentTime>0)show()});
  return vd;
}
function attachPlayer(box,vd){
  const spk=h('button',{class:'spk','aria-label':'Ovozni yoqish yoki o\'chirish',onclick:e=>{e.stopPropagation();soundOn=!soundOn;vd.dataset.fm='';syncSnd()}},svg(icSpk(soundOn)));
  const pz=h('div',{class:'pz'},spk,svg(icPlay));box.append(pz);
  box.addEventListener('click',()=>{
    if(vd.dataset.fm==='1'&&soundOn&&!vd.paused){vd.dataset.fm='';vd.muted=false;return}
    if(vd.paused){playV(vd);pz.classList.remove('on')}else{vd.pause();pz.classList.add('on')}});
  vd.addEventListener('play',()=>pz.classList.remove('on'));
}
function pvid(v){
  const vd=frameVid(v.url,{loop:'',style:'width:100%;display:block;max-height:70vh'});
  const w=h('div',{style:'background:#07090c;min-height:240px;cursor:pointer;position:relative'},vd);
  attachPlayer(w,vd);w._v=vd;postIO.observe(w);return w;
}
document.querySelectorAll('#nav button').forEach(b=>b.onclick=()=>go(b.dataset.v));
(async()=>{
  try{
    await claude.ready();db=await claude.use('db');user=await claude.use('user');assets=await claude.use('assets');
    if(db&&user)uid=await user.id();
  }catch(e){console.error(e)}
  if(db){
    listen('profiles',a=>{S.profiles={};a.forEach(({id,...r})=>S.profiles[id]=r)});
    listen('videos',a=>{S.videos=a},['ts','desc']);
    listen('likes',a=>{S.likes=a});
    listen('follows',a=>{S.follows=a});listen('stories',a=>{S.stories=a});listen('comments',a=>{S.comments=a});listen('inbox',a=>{S.inbox=a});listen('reads',a=>{S.reads=a});listen('clikes',a=>{S.clikes=a});
  }
  ready=true;draw();
})();
