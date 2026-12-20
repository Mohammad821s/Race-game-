// Whether this browser can run the game, and what to tell the player when it cannot or when a race does not start.
// Apps such as Instagram and Telegram open links in a browser of their own. There the graphics can be missing on the very phone
// whose Chrome runs the game well (first report from a tester, 2026-12-20).
const APPS=[
 ['Instagram',/\bInstagram\b/i],['Messenger',/\bFBAN\/Messenger|\bMESSENGER\b|Orca-Android/],['Facebook',/\bFB(AN|AV|_IAB|IOS|4A)\b|\bFB_IAB\//],
 ['TikTok',/musical_ly|BytedanceWebview|\bTikTok\b|\btrill[_/]/i],['Snapchat',/\bSnapchat\b/i],['Telegram',/\bTelegram\b/i],
 ['X',/\bTwitter(Android| for)/i],['WhatsApp',/\bWhatsApp\//],['Line',/\bLine\/\d/],['WeChat',/MicroMessenger/]
]
// The name of the app whose own browser this is, 'an app' when only that much is certain, or nothing in a real browser.
export function inApp(ua=globalThis.navigator?.userAgent||'',page=globalThis){
 for(const [name,mark] of APPS)if(mark.test(ua))return name
 // Telegram on Android says nothing in the browser's name, but leaves its bridge in the page.
 if(page.TelegramWebview||page.TelegramWebviewProxy)return 'Telegram'
 // Android marks every in-app view with "wv".
 if(/Android/.test(ua)&&/;\s*wv\)/.test(ua))return 'an app'
 // iPhone: every real browser says Safari. The installed game does not, but knows that it stands alone.
 if(/iPhone|iPad|iPod/.test(ua)&&/AppleWebKit/.test(ua)&&!/Safari\//.test(ua)&&!page.navigator?.standalone&&!page.matchMedia?.('(display-mode: standalone)').matches)return 'an app'
 return ''
}
export function browserName(ua=globalThis.navigator?.userAgent||''){
 for(const [name,mark] of [['Samsung Internet',/SamsungBrowser\/([\d]+)/],['Edge',/Edg(?:A|iOS)?\/([\d]+)/],['Opera',/OPR\/([\d]+)/],['Firefox',/(?:Firefox|FxiOS)\/([\d]+)/],['Chrome',/(?:Chrome|CriOS)\/([\d]+)/],['Safari',/Version\/([\d]+).*Safari/]]){const m=mark.exec(ua);if(m)return name+' '+m[1]}
 return 'unknown browser'
}

// The graphics context of the page. Some browsers refuse the strong settings but give a plain one. why: the browser's own words.
export let why=''
export function context(canvas){
 const said=e=>{why=e.statusMessage||why}
 canvas.addEventListener('webglcontextcreationerror',said)
 let gl=null
 for(const wish of [{alpha:true,antialias:true,powerPreference:'high-performance'},{alpha:true}]){
  try{gl=canvas.getContext('webgl2',wish)}catch(e){why=String(e?.message||e)}
  if(gl)break
 }
 canvas.removeEventListener('webglcontextcreationerror',said)
 if(!gl&&!why)why=globalThis.WebGL2RenderingContext?'the browser gave no reason':'this browser does not know WebGL 2'
 return gl
}

// ---- the last race that did not start ---------------------------------------------------------------------------------------
// Kept on the device, so it is still in the Performance report after the page was opened again.
export function keepFailure(f){try{localStorage.rushStartError=JSON.stringify(f)}catch{}last=f}
let last=null
try{last=JSON.parse(localStorage.rushStartError||'null')}catch{}
export const lastFailure=()=>last

// ---- the window -------------------------------------------------------------------------------------------------------------
const $=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e}
const address=()=>location.origin+location.pathname
let box
function show({title,ar,en,more=[],close,again,link=true}){
 if(!box){box=$('dialog','win notice');box.id='startNotice';box.setAttribute('aria-labelledby','startNoticeTitle');document.body.append(box)}
 const head=$('div','win-head'),name=$('h2','',title),body=$('div','win-body'),foot=$('div','win-foot');name.id='startNoticeTitle';head.append(name)
 const arabic=$('p','arabic',ar);arabic.lang='ar';arabic.dir='rtl';body.append(arabic,$('p','',en))
 for(const t of more)body.append($('small','notice-more',t))
 const shut=$('button','',close);shut.type='button';shut.onclick=()=>box.close();foot.append(shut)
 if(link){
  // The address can always be read and marked by hand: some apps block copying.
  const at=$('input');at.type='text';at.readOnly=true;at.value=address();at.setAttribute('aria-label','Link to the game');at.onfocus=()=>at.select();body.append(at)
  const said=$('small','notice-said');said.setAttribute('role','status');body.append(said)
  const copy=$('button',again?'':'primary','Copy link · انسخ الرابط');copy.type='button'
  copy.onclick=async()=>{
   let ok=false;try{await navigator.clipboard.writeText(address());ok=true}catch{}
   if(!ok){at.focus();at.select();try{ok=document.execCommand('copy')}catch{}}
   said.textContent=ok?'Copied · تم النسخ':'Press and hold the link to copy it · اضغط مطوّلًا على الرابط لنسخه'
  }
  foot.append(copy)
 }
 if(again){const b=$('button','primary','Try again · حاول مجددًا');b.type='button';b.onclick=()=>{box.close();again()};foot.append(b)}
 box.replaceChildren(head,body,foot);if(!box.open)box.showModal()
 foot.querySelector('.primary')?.focus()
}
const apple=()=>/iPhone|iPad|iPod/.test(navigator.userAgent),BROWSER=()=>apple()?'Safari':'Chrome'
// app: from inApp(). gl: whether 3D graphics work here.
export function browserNotice(app,gl){
 const go=BROWSER(),name=app==='an app'?'':app
 if(app)show({title:'Open in '+go,close:gl?'Continue here · تابع هنا':'Close · إغلاق',
  ar:(gl?'':'الرسوميات ثلاثية الأبعاد لا تعمل هنا، ولن يبدأ السباق. ')+'هذه الصفحة مفتوحة داخل '+(name||'تطبيق آخر')+' وليس في متصفح حقيقي. انسخ الرابط وافتحه في '+go+'.',
  en:(gl?'':'3D graphics do not work here, so a race cannot start. ')+'This page is open inside '+(name||'another app')+', not in a real browser. Copy the link and open it in '+go+'.',more:gl?[]:['Reason: '+why]})
 else show({title:'No 3D graphics',close:'Close · إغلاق',
  ar:'هذا المتصفح لا يشغّل الرسوميات ثلاثية الأبعاد (WebGL 2)، ولن يبدأ السباق. حدّث المتصفح أو أعد تشغيل الجهاز، أو انسخ الرابط وافتحه في '+go+'.',
  en:'This browser has no working 3D graphics (WebGL 2), so a race cannot start. Update the browser or restart the device, or copy the link and open it in '+go+'.',more:['Reason: '+why]})
}
// What went wrong, in words a player can use. Everything else keeps the plain message of the error.
const CAUSES=[
 [/context|graphics/i,'أعاد الجهاز تشغيل الرسوميات أثناء التحميل، وغالبًا السبب امتلاء الذاكرة. أغلق التطبيقات والصفحات الأخرى، وأعد فتح اللعبة، ثم حاول مجددًا.','The device reset its graphics while the race was loading, most often because memory ran out. Close other apps and pages, open the game again, then try once more.'],
 [/fetch|network|load|http|incomplete/i,'لم يصل أحد ملفات السباق. تحقق من الإنترنت ثم حاول مجددًا.','A file of the race did not arrive. Check the connection, then try again.']
]
export function failureNotice(f,again){
 const [,ar,en]=CAUSES.find(([k])=>k.test(f.message))||[0,'تعذّر بدء السباق بسبب خطأ في اللعبة. حاول مجددًا، وإن تكرر فأرسل التقرير من الإعدادات، قسم Performance.','The race could not start because of an error in the game. Try again. If it happens again, send the report from Settings, Performance.']
 const app=inApp()
 show({title:'The race did not start',ar:ar+(app?' وقد يكون السبب أيضًا المتصفح الداخلي: افتح الرابط في '+BROWSER()+'.':''),en:en+(app?' The in-app browser may also be the cause: open the link in '+BROWSER()+'.':''),
  more:['Reason: '+f.message,'Step: '+f.step+', tried '+f.tries+(f.tries>1?' times':' time')],close:'Close · إغلاق',again,link:!!app})
}
