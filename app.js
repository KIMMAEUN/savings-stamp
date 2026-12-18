{
// 바꿀 수 있는 값: 총 횟수, 월 납입액(만원), 시작 연도와 월
const TOTAL=84, WON=6, Y0=2026, M0=10;
const ADMIN_EMAIL='admin@example.com';   // firestore.rules와 같아야 함
const PAGE_ADMIN=document.body.dataset.page==='admin';
let auth=null;
const $=id=>document.getElementById(id);
const ym=n=>{const k=M0-1+n-1;return{y:Y0+Math.floor(k/12),m:k%12+1}};
const label=n=>{const a=ym(n);return `${a.y}년 ${a.m}월`};
const man=k=>(k*WON).toLocaleString('ko-KR')+'만원';
const pad=v=>String(v).padStart(2,'0');
const today=()=>{const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
const nowN=()=>{const d=new Date();return (d.getFullYear()-Y0)*12+d.getMonth()+1-M0+1};
const nice=s=>{const p=String(s||'').split('-');return p.length===3?`${+p[0]}년 ${+p[1]}월 ${+p[2]}일`:''};

// 동물 도장 5종
const face='<g fill="#571a33"><circle cx="38" cy="52" r="3.6"/><circle cx="62" cy="52" r="3.6"/></g><g fill="#ff7c9f" opacity=".7"><circle cx="30" cy="61" r="5"/><circle cx="70" cy="61" r="5"/></g>';
const mouth='<path d="M44 62q3 5 6 0q3 5 6 0" fill="none" stroke="#571a33" stroke-width="2.6" stroke-linecap="round"/>';
const zoo=[
 ['#e5487b','<path d="M27 42 25 22l19 9ZM73 42l2-20-19 9Z" fill="#f083a4"/><circle cx="50" cy="55" r="28" fill="#ffb9cc"/>'+face+'<ellipse cx="50" cy="62" rx="10" ry="7" fill="#f083a4"/><g fill="#8d2b4e"><circle cx="46.500" cy="62" r="2"/><circle cx="53.500" cy="62" r="2"/></g>'],
 ['#4a90d9','<g fill="#fff" stroke="#c9d8ea" stroke-width="2"><ellipse cx="39" cy="27" rx="7" ry="17"/><ellipse cx="61" cy="27" rx="7" ry="17"/><circle cx="50" cy="58" r="26"/></g>'+face+mouth],
 ['#b0682c','<g fill="#c98748"><circle cx="29" cy="35" r="10"/><circle cx="71" cy="35" r="10"/><circle cx="50" cy="55" r="28"/></g><ellipse cx="50" cy="64" rx="12" ry="9" fill="#ffe9cf"/>'+face+mouth],
 ['#ef8a17','<path d="M50 30q-8-10 0-14q6 6 0 14Z" fill="#ef8a17"/><circle cx="50" cy="55" r="27" fill="#ffdb57"/>'+face+'<path d="m43 59 7-4 7 4-7 7Z" fill="#ef8a17"/>'],
 ['#8a63c9','<path d="M25 48 27 22l19 12ZM75 48l-2-26-19 12Z" fill="#b9a0de"/><circle cx="50" cy="56" r="27" fill="#d8c8f0"/>'+face+mouth]];
const petals=[...Array(16)].map((_,i)=>{const a=i*Math.PI/8;return `<circle cx="${(50+41*Math.cos(a)).toFixed(1)}" cy="${(50+41*Math.sin(a)).toFixed(1)}" r="9"/>`}).join('');
const stampSvg=n=>{const z=zoo[(n-1)%5];return `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="${z[0]}">${petals}<circle cx="50" cy="50" r="42"/></g><circle cx="50" cy="50" r="39" fill="#fffaf0"/>${z[1]}</svg>`};

const cells=[], years={};
for(let n=1;n<=TOTAL;n++){
  const a=ym(n);
  if(!years[a.y]){
    const s=document.createElement('section');s.className='year';
    s.innerHTML=`<div class="yh"><h2>${a.y}년</h2><div class="bar"><i></i></div><span class="num"></span></div><div class="cells"></div>`;
    $('board').append(s);years[a.y]={bar:s.querySelector('i'),txt:s.querySelector('.yh .num'),grid:s.querySelector('.cells'),ns:[]};
  }
  const b=document.createElement('button');b.type='button';b.className='cell';b.style.setProperty('--r',(n*7%5-2)*4+'deg');
  b.innerHTML=`<span class="m">${a.m}월</span><span class="s"></span><span class="n">${n}회</span>`;
  b.onclick=()=>tap(n);
  years[a.y].grid.append(b);years[a.y].ns.push(n);cells[n]=b;
}

let db=null, owner=false, view='saver', ready=false, dead=false, data={}, name='', shown={}, first=true;
const busy=new Set();
const admin=()=>owner&&view==='admin';
const open=()=>{const r=[];for(let n=1;n<=TOTAL;n++)if(!data[n])r.push(n);return r};

function render(){
  const cur=nowN(), k=TOTAL-open().length;
  for(let n=1;n<=TOTAL;n++){
    const c=cells[n], on=!!data[n], s=c.children[1];
    if(shown[n]!==on){ if(on){s.innerHTML=stampSvg(n);c.classList.toggle('pop',!first)}else c.classList.remove('pop'); shown[n]=on }
    if(!on)s.textContent=n===cur?'이번 달':n<cur&&ready?'아직':'';
    c.classList.toggle('on',on);c.classList.toggle('now',n===cur);
    c.disabled=!ready||(!on&&!admin());
    c.setAttribute('aria-label',`${label(n)} ${n}회차, ${on?'납입 완료':'도장 없음'}`);
  }
  for(const y in years){const o=years[y],d=o.ns.filter(n=>data[n]).length;o.bar.style.width=d/o.ns.length*100+'%';o.txt.textContent=`${d}/${o.ns.length}`}
  $('title').textContent=name?`${name}의 저축 도장판`:'저축 도장판';
  $('enter').hidden=!PAGE_ADMIN||admin();$('leave').hidden=$('adminTag').hidden=!admin();$('adminActs').hidden=!admin();
  if(!ready)return;
  first=false;
  $('cnt').textContent=k;$('sum').textContent=man(k);
  $('facts').textContent=k===TOTAL?'504만원을 모두 모았어요. 정말 수고했어요!':`앞으로 ${TOTAL-k}회, ${man(TOTAL-k)} 남았어요`;
  $('fill').style.transform=`translateY(${k?168-180*k/TOTAL:204}px)`;
  const o=open(), due=o.filter(n=>n<=cur);
  $('stampNext').disabled=!o.length||dead;
  $('stampNext').textContent=o.length?`${label(o[0])} (${o[0]}회) 도장 찍기`:'84회 완료!';
  $('stampAll').hidden=due.length<2;$('stampAll').textContent=`이번 달까지 ${due.length}칸 한 번에 찍기`;
  if(!dead)$('note').textContent=k===TOTAL?'마지막 칸까지 도장이 꽉 찼어요!'
    :due.length?`${due.map(n=>`${ym(n).m}월(${n}회)`).slice(0,3).join(', ')}${due.length>3?` 외 ${due.length-3}칸`:''} 도장을 기다리고 있어요.`
    :`이번 달까지 도장을 다 받았어요. 다음은 ${label(o[0])}, ${o[0]}회예요.`;
}

let tt;
function toast(msg,undo){
  $('tMsg').textContent=msg;$('tUndo').hidden=!undo;$('tUndo').onclick=()=>{$('toast').hidden=true;undo()};
  $('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,undo?7000:3500);
}
// value가 null이면 삭제. 성공한 회차만 돌려줌
async function write(list){
  const ok=[];
  if(!admin())return ok;
  if(!navigator.onLine){toast('인터넷이 끊겨 있어요. 연결한 뒤 다시 눌러 주세요.');return ok}
  for(const [n,v] of list){
    if(busy.has(n))continue;busy.add(n);
    try{const r=db.doc('stamps/r'+n);v?await r.set(v):await r.delete();ok.push(n)}
    catch(e){toast('저장하지 못했어요. 인터넷 연결과 로그인을 확인해 주세요.');busy.delete(n);break}
    busy.delete(n);
  }
  return ok;
}
async function stamp(ns,memo=''){
  if(!admin()||!ready)return [];
  ns=ns.filter(n=>!data[n]);
  const ok=await write(ns.map(n=>[n,{n,date:today(),memo}]));
  if(ok.length&&ok.length===ns.length)toast(ok.length>1?`${ok.length}칸에 도장을 찍었어요.`:`${label(ok[0])} ${ok[0]}회 도장 쾅!`,()=>write(ok.map(n=>[n,null])));
  return ok;
}
let cur=0, fresh=false;
// 빈칸: 한마디를 적고 도장 찍기
function askStamp(n,memo=''){
  if(!admin()||!ready||dead)return;
  cur=n;fresh=true;
  $('dT').textContent=`${label(n)} · ${n}회`;
  $('dEdit').hidden=$('dSave').hidden=false;$('dDel').hidden=$('dRead').hidden=true;
  $('dDate').parentElement.hidden=$('dDate').disabled=true;
  $('dMemo').value=memo;$('dSave').textContent='도장 찍기';
  $('dlg').showModal();$('dSave').focus();
}
function tap(n){
  if(!ready)return;
  if(!data[n])return askStamp(n);
  cur=n;fresh=false;$('dDate').parentElement.hidden=false;$('dSave').textContent='저장';const d=data[n],a=admin();
  $('dT').textContent=`${label(n)} · ${n}회`;
  $('dEdit').hidden=$('dSave').hidden=$('dDel').hidden=!a;$('dRead').hidden=a;
  $('dDate').disabled=!a;
  $('dDate').value=d.date||'';$('dMemo').value=d.memo||'';
  $('dRead').textContent=`${nice(d.date)}에 6만원을 납입했어요.${d.memo?` “${d.memo}”`:''}`;
  $('dlg').showModal();
}
$('dF').onsubmit=async e=>{e.preventDefault();if(!admin())return $('dlg').close();
  if(fresh){
    const n=cur,memo=$('dMemo').value.trim();$('dlg').close();
    if(data[n])return toast('이미 도장이 찍혀 있어요.');
    if(!(await stamp([n],memo)).length&&!data[n])askStamp(n,memo);
    return;
  }
  const ok=await write([[cur,{n:cur,date:$('dDate').value,memo:$('dMemo').value.trim()}]]);if(ok.length){$('dlg').close();toast('저장했어요.')}};
$('dDel').onclick=async()=>{const n=cur,old={...data[n]};$('dlg').close();
  if((await write([[n,null]])).length)toast(`${n}회 도장을 지웠어요.`,()=>write([[n,old]]))};
$('dClose').onclick=()=>$('dlg').close();
$('stampNext').onclick=()=>{const o=open();if(o.length)askStamp(o[0])};
$('stampAll').onclick=()=>stamp(open().filter(n=>n<=nowN()));
$('rename').onclick=()=>{$('nName').value=name;$('nDlg').showModal()};
$('nClose').onclick=()=>$('nDlg').close();
$('nF').onsubmit=async e=>{e.preventDefault();if(!ready)return;
  try{await db.doc('settings/main').set({name:$('nName').value.trim()});$('nDlg').close()}catch(_){toast('이름을 저장하지 못했어요.')}};
$('copy').onclick=async()=>{
  if(!ready)return toast('아직 불러오는 중이에요.');
  const o=open(),k=TOTAL-o.length,last=Object.keys(data).map(Number).sort((a,b)=>b-a)[0];
  const t=`[${$('title').textContent}]\n납입 ${k} / 84회, ${man(k)} 모았어요\n`+(last?`최근 도장: ${label(last)} (${last}회)\n`:'')+(o.length?`다음 차례: ${label(o[0])} (${o[0]}회)\n남은 금액: ${man(o.length)}`:'84회를 모두 채웠어요!');
  try{await navigator.clipboard.writeText(t);toast('복사했어요. 카톡에 붙여 넣으세요.')}catch(_){toast('복사하지 못했어요.')}
};
// 관리자 로그인: 비밀번호 확인은 Firebase가 하고, 이 코드에는 비밀번호가 없음
const go=v=>{view=v;$('toast').hidden=true;render();scrollTo(0,0)};
let mode='';
// 숫자 4자리는 Firebase 최소 길이(6자)에 맞게 뒤에 글자를 붙여 보냄
const full=v=>/^\d{4}$/.test(v)?v+'-stamp':v;
// 이 기기에서 4자리를 쓰면 숫자 키패드를 띄움
const pad4={get(){try{return localStorage.getItem('pin4')==='1'}catch(_){return false}},set(v){try{localStorage.setItem('pin4',/^\d{4}$/.test(v)?'1':'0')}catch(_){}}};
function askPin(m){
  mode=m;const set=m==='change';
  $('pT').textContent=set?'새 비밀번호 정하기':'관리자 페이지 들어가기';
  $('pHelp').textContent=set?'숫자 4자리 또는 6자 이상으로 정해 주세요.':'';
  for(const i of['pPass','pPass2'])$(i).inputMode=!set&&pad4.get()?'numeric':'text';
  $('pL2').hidden=!set;$('pPass2').required=set;$('pOk').textContent=set?'저장':'들어가기';
  $('pPass').value=$('pPass2').value=$('pErr').textContent='';
  $('pDlg').showModal();$('pPass').focus();
}
$('enter').onclick=()=>auth?askPin('check'):toast('아직 연결되지 않았어요.');
$('pinChange').onclick=()=>{if(admin())askPin('change')};
$('pF').onsubmit=async e=>{e.preventDefault();
  const v=$('pPass').value;$('pOk').disabled=true;$('pErr').textContent='';
  try{
    if(mode==='check'){await auth.signInWithEmailAndPassword(ADMIN_EMAIL,full(v));pad4.set(v);$('pDlg').close()}
    else if(full(v).length<6)$('pErr').textContent='숫자 4자리 또는 6자 이상으로 정해 주세요.';
    else if(v!==$('pPass2').value)$('pErr').textContent='두 비밀번호가 서로 달라요.';
    else{await auth.currentUser.updatePassword(full(v));pad4.set(v);$('pDlg').close();toast('비밀번호를 바꿨어요.')}
  }catch(x){
    const c=x&&x.code;if(mode==='check'){pad4.set('');$('pPass').inputMode='text'}
    $('pErr').textContent=c==='auth/too-many-requests'?'여러 번 틀려서 잠시 막혔어요. 조금 뒤에 다시 해 주세요.'
      :c==='auth/network-request-failed'?'인터넷 연결을 확인해 주세요.'
      :c==='auth/requires-recent-login'?'관리자 나가기를 누르고 다시 들어온 뒤 바꿔 주세요.'
      :/wrong-password|invalid-credential|invalid-login|user-not-found/.test(c)?'비밀번호가 달라요.'
      :'처리하지 못했어요. 설정을 확인해 주세요.';
  }
  $('pOk').disabled=false;
};
$('pClose').onclick=()=>$('pDlg').close();
$('pDlg').addEventListener('close',()=>{$('pPass').value=$('pPass2').value=''});
$('leave').onclick=()=>auth.signOut();

function fail(m){$('note').textContent=m;dead=true;render()}
async function start(){
  render();
  const cfg=window.FIREBASE_CONFIG;
  if(!cfg||!cfg.apiKey||!cfg.projectId)return fail('아직 설정 전이에요. firebase-config.js에 Firebase 설정값을 넣어 주세요.');
  if(!window.firebase)return fail('필요한 파일을 불러오지 못했어요. 새로고침해 주세요.');
  firebase.initializeApp(cfg);
  db=firebase.firestore();
  if(window.USE_EMULATOR)db.useEmulator('localhost',8080);
  const slow=setTimeout(()=>{if(!ready)$('note').textContent='도장 기록을 아직 불러오지 못했어요. 인터넷 연결을 확인해 주세요.'},10000);
  db.collection('stamps').onSnapshot(s=>{
    if(s.metadata.fromCache&&!ready)return;
    const d={};s.docs.forEach(x=>{const v=x.data(),n=+v.n;if(n>=1&&n<=TOTAL)d[n]=v});
    data=d;ready=true;clearTimeout(slow);render();
  },()=>{clearTimeout(slow);fail('도장 기록을 읽지 못했어요. Firestore 규칙을 확인해 주세요.')});
  db.doc('settings/main').onSnapshot(s=>{name=s.exists?String(s.data().name||''):'';render()},()=>{});
  if(PAGE_ADMIN){
    auth=firebase.auth();
    if(window.USE_EMULATOR)auth.useEmulator('http://localhost:9099');
    await auth.setPersistence(firebase.auth.Auth.Persistence.NONE);  // 새로 열면 다시 잠김
    auth.onAuthStateChanged(u=>{owner=!!u&&u.email===ADMIN_EMAIL;go(owner?'admin':'saver');
      if(!owner&&installed&&!$('pDlg').open)askPin('check')});
  }
}
// 앱 설치
let ask=null;
const ua=navigator.userAgent, inApp=/KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\//i.test(ua);
const ios=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);
const installed=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
$('install').hidden=installed;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e});
addEventListener('appinstalled',()=>{$('install').hidden=true;toast('설치했어요. 홈 화면에서 열어 보세요.')});
$('install').onclick=async()=>{
  if(ask){const p=ask;ask=null;return p.prompt()}
  $('iHow').textContent=inApp?(ios?'지금은 카카오톡 같은 다른 앱 안에서 열려 있어요. 메뉴에서 Safari로 연 뒤 다시 눌러 주세요.':'지금은 카카오톡 같은 다른 앱 안에서 열려 있어요. 메뉴에서 다른 브라우저(Chrome)로 연 뒤 다시 눌러 주세요.')
    :ios?'1. Safari의 공유 버튼을 누르세요.\n2. ‘홈 화면에 추가’를 고르세요.\n3. ‘추가’를 누르면 아이콘이 생겨요.'
    :'1. 브라우저 메뉴(⋮)를 누르세요.\n2. ‘홈 화면에 추가’ 또는 ‘앱 설치’를 고르세요.\n3. ‘설치’를 누르면 아이콘이 생겨요.';
  $('iDlg').showModal();
};
$('iClose').onclick=()=>$('iDlg').close();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});

document.addEventListener('visibilitychange',()=>{if(!document.hidden)render()});
start();
}
