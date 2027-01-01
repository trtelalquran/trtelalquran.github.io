(function(){var A='https://archive.org/download/',S='https://files.trtel.vip/a/',B=window.TrtelNative?[S,A]:[S,'https://cdn.trtel.vip/a/',A],k=0,bar=document.getElementById('bar'),au=bar.querySelector('audio'),nm=bar.querySelector('b'),cur=null;
// رابط التلاوة مكتوب في السطر مرة واحدة (زر التحميل)، ومنه يُملأ data-u (2026-12-31؛ ومثله في offline.js)
// السطر المختصر (2027-01-01): الصفحة تكتب <li data-u="المسار بعد البادئة"><b>الاسم</b><small>التفاصيل</small></li>، وهنا يُبنى شكله الكامل.
// والمسار يبدأ بـ/ في صفحة القارئ (قبله data-i)، ويغيب في صفحة السورة إن كان «عنصر القارئ من رابطه في السطر/data-f»
// (زر التشغيل، والاسم والتفاصيل داخل .t، ورابط التحميل) قبل أي سكربت آخر، فيبقى ما بعده كما كان
[].forEach.call(document.querySelectorAll('ul.tr[data-p]'),function(ul){[].forEach.call(ul.children,function(l){if(l.querySelector('.pl'))return;
var u=l.getAttribute('data-u'),m,b=document.createElement('button'),t=document.createElement('span'),a=document.createElement('a');
if(u===null){m=l.querySelector('small a[href*="reciter/"]');m=m&&/reciter\/([^\/]+)\.html$/.exec(m.getAttribute('href'));u=m?m[1]+'/'+ul.getAttribute('data-f'):'';}
else if(u.charAt(0)==='/')u=ul.getAttribute('data-i')+u;
b.className='pl';b.setAttribute('aria-label',ul.getAttribute('data-p'));t.className='t';while(l.firstChild)t.appendChild(l.firstChild);
a.className='dl';a.rel='nofollow';a.href=/^https?:/.test(u)?u:A+'trtel-alquran-'+u;a.textContent=ul.getAttribute('data-d');
l.appendChild(b);l.appendChild(t);l.appendChild(a);l.dataset.u=a.href;});});
[].forEach.call(document.querySelectorAll('ul.tr li:not([data-u])'),function(l){var a=l.querySelector('a.dl');if(a)l.dataset.u=a.href;});
function at(u){return u.indexOf(A)===0?B[k]+u.slice(A.length):u;}
// السطر الشغال: إطار ذهبي وزر إيقاف. وداخل الصفحة الرئيسية يشغّله مشغّلها نفسه (TrRow) ويخبرنا بالشغال (TrNow)، فلا مشغّلان (2027-01-01)
var mk=null;function mark(l,p){if(mk&&mk!==l)mk.querySelector('.pl').removeAttribute('aria-pressed');if(l||mk)[].forEach.call(document.querySelectorAll('ul.tr li.on'),function(x){if(x!==l)x.classList.remove('on','go');});
mk=l;if(l){l.classList.add('on');l.classList.toggle('go',!!p);l.querySelector('.pl').setAttribute('aria-pressed',!!p);}}
function key(u){u=String(u||'').replace(/^https:\/\/(archive\.org\/download|(files|cdn)\.trtel\.vip\/a)\//,'');try{return decodeURIComponent(u);}catch(e){return u;}}
window.TrNow=function(u,p){if(!u){if(mk&&au.paused)mark(null);return;}var f=null,q=key(u);[].some.call(document.querySelectorAll('ul.tr li[data-u]'),function(l){if(key(l.dataset.u)===q)f=l;return f;});if(f||mk)mark(f,p);};
window.TrNx=function(d){var n=cur&&(d<0?cur.previousElementSibling:cur.nextElementSibling);if(n)go(n);};
function shell(li){try{return parent!==window&&!li.dataset.b&&parent.TrRow&&parent.TrRow(li.dataset.u);}catch(e){return false;}}
au.addEventListener('play',function(){mark(cur,true);});au.addEventListener('pause',function(){if(mk===cur)mark(cur,false);});
function go(li){cur=li;mark(li,true);var u=li.dataset.u;nm.textContent=li.querySelector('.t b').textContent;bar.classList.add('on');
au.dataset.u=u;pos=0;au.src=at(u);var a=+li.dataset.a||0;if(a)au.currentTime=a;au.play().catch(function(){});}
// تعثّر المصدر: نكمل من المصدر التالي ومن الثانية نفسها. والصوت العالق بلا خطأ 15ث يُعامل كتعثّر (2026-12-22؛ في التطبيق يتولاه مشغّله)
// بطء السيرفر: انتظار 8ث أو توقفان أثناء السماع خلال 3 دقائق ينقل إلى Cloudflare فقط، ولا انتقال بعدها بسبب البطء
var pos=0,pt=-1,pa=0,fr=true,st=[];
function sl(){return k===0&&B.length>2;}
au.addEventListener('loadstart',function(){fr=true;});au.addEventListener('playing',function(){fr=false;});
au.addEventListener('waiting',function(){if(fr||!sl()||au.paused||!navigator.onLine)return;var n=Date.now();st=st.filter(function(x){return n-x<180000;});st.push(n);if(st.length>=2){st=[];nx();}});
au.addEventListener('timeupdate',function(){if(au.currentTime>0)pos=au.currentTime;});
au.addEventListener('seeking',function(){fr=true;if(au.currentTime>0)pos=au.currentTime;});
function nx(){if(!au.dataset.u)return;if(k>=B.length-1){k=0;return;}k++;var t=pos;au.src=at(au.dataset.u);
if(t>1)au.addEventListener('loadedmetadata',function(){try{au.currentTime=t;}catch(e){}},{once:true});au.play().catch(function(){});}
au.addEventListener('error',nx);
setInterval(function(){if(window.TrtelNative||window.TrtelApp||!au.dataset.u||au.paused||au.ended||!navigator.onLine){pa=0;return;}
var t=au.currentTime,n=Date.now();if(t!==pt||!pa){pt=t;pa=n;return;}if(n-pa>(sl()?8000:15000)){pa=0;nx();}},2000);
au.addEventListener('loadedmetadata',function(){var a=cur&&+cur.dataset.a;if(a&&au.currentTime<a)au.currentTime=a;});au.addEventListener('timeupdate',function(){var b=cur&&+cur.dataset.b;if(b&&au.currentTime>=b){au.pause();au.currentTime=+cur.dataset.a||0;}});
au.addEventListener('ended',function(){var n=cur&&cur.nextElementSibling;if(n)go(n);});
document.addEventListener('click',function(e){var b=e.target.closest('.pl');if(!b)return;var li=b.closest('li');if((li!==cur||au.paused)&&shell(li))return;if(li===cur&&!au.paused){au.pause();return;}if(li===cur){au.play();return;}go(li);});})();
