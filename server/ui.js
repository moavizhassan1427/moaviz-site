// HTML for the private dashboard. Everything from visitors is shown with
// textContent or escaped, never as raw HTML.
const LOGO = '<svg viewBox="0 0 120 120" width="30" height="30" aria-hidden="true"><rect width="120" height="120" rx="28" fill="#1B2A6B"/><path d="M33 37 L60 86 L87 37" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><circle cx="94" cy="24" r="9" fill="#F26B3A"/></svg>';

const BASE_CSS = `
@font-face{font-family:Archivo;src:url(/fonts/archivo.woff2) format("woff2");font-weight:100 900}
*{box-sizing:border-box}body{margin:0;font-family:Archivo,system-ui,sans-serif;background:#f6f6f2;color:#2c3554;font-size:15px;line-height:1.5}
h1,h2,h3{color:#0f1a3d;margin:0;letter-spacing:-.02em}button,input,select,textarea{font:inherit}
.btn{border:0;border-radius:999px;padding:10px 18px;font-weight:650;cursor:pointer;background:#f26b3a;color:#fff}
.btn:hover{background:#d9572a}.btn.ghost{background:#fff;color:#0f1a3d;border:1px solid #dcdbd2}.btn.ghost:hover{border-color:#0f1a3d}
input,select,textarea{width:100%;border:1px solid #dcdbd2;border-radius:10px;padding:10px 12px;background:#fff;color:#0f1a3d}
input:focus,select:focus,textarea:focus{outline:none;border-color:#1b2a6b;box-shadow:0 0 0 3px rgba(27,42,107,.12)}
.muted{color:#6b7290}.err{color:#c0392b;font-weight:600}`;

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function loginHtml(nonce, mode, error = '') {
  const setup = mode === 'setup';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Vellmarch dashboard</title><link rel="icon" href="/assets/favicon.svg">
<style>${BASE_CSS}
.box{max-width:380px;margin:12vh auto;background:#fff;border:1px solid #e7e6df;border-radius:20px;padding:32px}
.brand{display:flex;align-items:center;gap:10px;margin-bottom:24px;font-weight:700;color:#0f1a3d;font-size:1.1rem}
label{display:block;font-weight:600;font-size:.9rem;margin:16px 0 6px;color:#0f1a3d}.btn{width:100%;margin-top:22px;padding:12px}</style></head>
<body><div class="box"><div class="brand">${LOGO} Vellmarch dashboard</div>
<h1 style="font-size:1.5rem">${setup ? 'Create your password' : 'Log in'}</h1>
<p class="muted" style="margin:6px 0 0">${setup ? 'This is a one-time step. Only you will know this password. Write it down somewhere safe.' : 'Private. Only for the Vellmarch owner.'}</p>
${error ? `<p class="err">${esc(error)}</p>` : ''}
<form method="post" action="/admin/${setup ? 'setup' : 'login'}">
<label for="pw">Password</label><input id="pw" name="password" type="password" autocomplete="${setup ? 'new-password' : 'current-password'}" required minlength="${setup ? 10 : 1}" autofocus>
${setup ? '<label for="pw2">Type it again</label><input id="pw2" name="password2" type="password" autocomplete="new-password" required minlength="10">' : ''}
<button class="btn" type="submit">${setup ? 'Create password' : 'Log in'}</button></form></div></body></html>`;
}

export function dashboardHtml(nonce) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Dashboard | Vellmarch</title><link rel="icon" href="/assets/favicon.svg">
<style>${BASE_CSS}
header{position:sticky;top:0;z-index:5;background:rgba(246,246,242,.9);backdrop-filter:blur(10px);border-bottom:1px solid #e7e6df}
.bar{max-width:1240px;margin:0 auto;padding:12px 20px;display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.brand{display:flex;align-items:center;gap:10px;font-weight:700;color:#0f1a3d;font-size:1.05rem;margin-right:auto}
.tabs{display:flex;gap:4px;background:#fff;border:1px solid #e7e6df;border-radius:999px;padding:4px}
.tabs button{border:0;background:none;padding:7px 14px;border-radius:999px;cursor:pointer;font-weight:600;color:#6b7290}
.tabs button.on{background:#0f1a3d;color:#fff}
main{max-width:1240px;margin:0 auto;padding:24px 20px 80px}
.nav2{display:flex;gap:8px;margin-bottom:20px}.nav2 button{border:1px solid #e7e6df;background:#fff;border-radius:12px;padding:10px 18px;font-weight:650;cursor:pointer;color:#2c3554}
.nav2 button.on{border-color:#0f1a3d;color:#0f1a3d;box-shadow:inset 0 -3px 0 #f26b3a}
.kpis{display:grid;grid-template-columns:repeat(5,1fr);gap:14px;margin-bottom:16px}
.card{background:#fff;border:1px solid #e7e6df;border-radius:16px;padding:20px}
.kpi .v{font-size:2rem;font-weight:750;color:#0f1a3d;letter-spacing:-.03em;line-height:1.1;margin-top:6px}
.kpi .l{font-size:.85rem;color:#6b7290;font-weight:600}.delta{font-size:.8rem;font-weight:650;margin-top:4px}.up{color:#1f9d63}.down{color:#c0392b}
.live{display:inline-block;width:8px;height:8px;border-radius:50%;background:#1f9d63;box-shadow:0 0 0 4px rgba(31,157,99,.15);margin-right:6px}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-top:14px}.span2{grid-column:span 2}.span3{grid-column:span 3}
.card h3{font-size:1rem;margin-bottom:14px}
.rows{display:grid;gap:8px}.row{position:relative;display:flex;justify-content:space-between;gap:10px;padding:7px 10px;border-radius:8px;font-size:.92rem;overflow:hidden}
.row .fill{position:absolute;inset:0 auto 0 0;background:rgba(27,42,107,.07);border-radius:8px}.row span{position:relative;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.row b{position:relative;color:#0f1a3d}
.chart{display:flex;align-items:flex-end;gap:4px;height:180px;padding-top:10px}
.chart .col{flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0}
.chart .b{width:100%;max-width:38px;background:#1b2a6b;border-radius:6px 6px 2px 2px;min-height:2px;position:relative}
.chart .b:hover{background:#f26b3a}.chart .d{font-size:.68rem;color:#6b7290;white-space:nowrap}
table{width:100%;border-collapse:collapse;font-size:.88rem}th{text-align:left;color:#6b7290;font-weight:600;padding:8px;border-bottom:1px solid #e7e6df;white-space:nowrap}
td{padding:10px 8px;border-bottom:1px solid #f0efe9;vertical-align:top}tr.click{cursor:pointer}tr.click:hover td{background:#fafaf7}
.tag{display:inline-block;padding:2px 9px;border-radius:999px;background:rgba(27,42,107,.07);color:#1b2a6b;font-size:.78rem;font-weight:650;white-space:nowrap}
.journey{font-size:.82rem;color:#6b7290;max-width:320px}
.who{display:inline-block;padding:2px 9px;border-radius:999px;font-size:.76rem;font-weight:700;white-space:nowrap}
.who.person{background:#e3f6ec;color:#17784b}.who.unverified{background:#fff3e0;color:#a35a00}.who.bot{background:#f1f1ee;color:#8a8f9f}.who.you{background:#e8ecfb;color:#1b2a6b}
tr.dim td{opacity:.55}.sub{font-size:.76rem;color:#6b7290;margin-top:2px}
.chips{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}.chips button{border:1px solid #dcdbd2;background:#fff;border-radius:999px;padding:6px 14px;font-weight:650;cursor:pointer;color:#2c3554;font-size:.86rem}
.chips button.on{background:#0f1a3d;color:#fff;border-color:#0f1a3d}
.mini{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:14px}.mini .card{padding:14px 16px}.mini .v{font-size:1.4rem;font-weight:750;color:#0f1a3d}.mini .l{font-size:.8rem;color:#6b7290;font-weight:600}
.detail{background:#fafaf7}.detail .facts{display:grid;grid-template-columns:repeat(3,1fr);gap:6px 18px;font-size:.84rem;margin-bottom:10px}.detail .facts span{color:#6b7290}
.detail .pg{font-size:.85rem;padding:4px 0;border-top:1px dashed #e7e6df}
@media(max-width:1000px){.mini{grid-template-columns:repeat(2,1fr)}.detail .facts{grid-template-columns:1fr}}
.leads{display:grid;gap:12px}.lead{display:grid;grid-template-columns:1.3fr 1fr 240px;gap:18px}
.lead h4{margin:0;color:#0f1a3d;font-size:1.05rem}.lead .meta{font-size:.85rem;color:#6b7290;margin-top:2px}
.lead .msg{margin-top:10px;white-space:pre-wrap;font-size:.92rem;background:#fafaf7;border-radius:10px;padding:10px 12px}
.lead a{color:#1b2a6b;font-weight:600}.kv{font-size:.88rem;display:grid;gap:4px}.kv span{color:#6b7290}
.st-new{border-left:4px solid #f26b3a}.st-contacted{border-left:4px solid #1b2a6b}.st-demo{border-left:4px solid #7a5af8}.st-won{border-left:4px solid #1f9d63}.st-lost{border-left:4px solid #b3b3b3}.st-spam{border-left:4px solid #c0392b;opacity:.85}
textarea{min-height:70px;resize:vertical;font-size:.88rem;margin-top:8px}
.tools{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:14px}.tools input{max-width:280px}
.empty{padding:40px;text-align:center;color:#6b7290}.hide{display:none}
.toast{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);background:#0f1a3d;color:#fff;padding:10px 18px;border-radius:999px;font-weight:600;opacity:0;transition:.2s;pointer-events:none}.toast.on{opacity:1}
@media(max-width:1000px){.kpis{grid-template-columns:repeat(2,1fr)}.grid{grid-template-columns:1fr}.span2,.span3{grid-column:auto}.lead{grid-template-columns:1fr}.hide-m{display:none}}
</style></head><body>
<header><div class="bar"><div class="brand">${LOGO} Vellmarch dashboard</div>
<div class="tabs" id="range"><button data-d="today">Today</button><button data-d="7" class="on">7 days</button><button data-d="30">30 days</button><button data-d="90">90 days</button><button data-d="365">1 year</button></div>
<form method="post" action="/admin/logout"><button class="btn ghost" type="submit">Log out</button></form></div></header>
<main>
<div class="nav2"><button data-v="overview" class="on">Overview</button><button data-v="leads">Leads <span id="newCount" class="tag"></span></button><button data-v="visitors">Visitors</button><button data-v="settings">Settings</button></div>

<section id="v-overview">
  <div class="kpis">
    <div class="card kpi"><div class="l">Real visitors</div><div class="v" id="k-vis">–</div><div class="delta" id="d-vis"></div></div>
    <div class="card kpi"><div class="l">Page views</div><div class="v" id="k-views">–</div><div class="delta" id="d-views"></div></div>
    <div class="card kpi"><div class="l">Leads</div><div class="v" id="k-leads">–</div><div class="delta" id="d-leads"></div></div>
    <div class="card kpi"><div class="l">Visitor → lead</div><div class="v" id="k-conv">–</div><div class="delta muted" id="k-spam"></div></div>
    <div class="card kpi"><div class="l"><span class="live"></span>On the site now</div><div class="v" id="k-live">–</div><div class="delta muted">last 5 minutes</div></div>
  </div>
  <p class="muted" id="filtered" style="font-size:.86rem;margin:-4px 0 14px"></p>
  <div class="card"><h3>Real visitors per day</h3><div class="chart" id="chart"></div></div>
  <div class="grid">
    <div class="card"><h3>Where they came from</h3><div class="rows" id="sources"></div></div>
    <div class="card"><h3>Top pages</h3><div class="rows" id="pages"></div></div>
    <div class="card"><h3>Countries</h3><div class="rows" id="countries"></div></div>
    <div class="card"><h3>Cities</h3><div class="rows" id="cities"></div></div>
    <div class="card"><h3>Company / internet network</h3><div class="rows" id="orgs"></div><p class="muted" style="font-size:.8rem;margin:10px 0 0">Shows the company name only when someone visits from their office network. Home visitors show their internet provider.</p></div>
    <div class="card"><h3>Devices</h3><div class="rows" id="devices"></div><h3 style="margin-top:18px">Browsers</h3><div class="rows" id="browsers"></div></div>
  </div>
</section>

<section id="v-leads" class="hide">
  <div class="tools"><input id="q" placeholder="Search leads..." type="search">
    <select id="statusFilter" style="max-width:180px"><option value="">All statuses</option><option>new</option><option>contacted</option><option>demo sent</option><option>won</option><option>lost</option></select>
    <button class="btn ghost" id="spamBtn" type="button">Show spam</button>
    <a class="btn ghost" href="/admin/leads.csv" style="text-decoration:none">Download CSV</a></div>
  <div class="leads" id="leads"></div>
  <p class="muted" style="font-size:.85rem;margin-top:16px">Leads from the website form appear here and in your email. Chats with the AI chatbot are in your AI Can Handle dashboard, under Conversations.</p>
</section>

<section id="v-visitors" class="hide">
  <div class="mini">
    <div class="card"><div class="l">Real visitors</div><div class="v" id="m-real">–</div><div class="sub" id="m-real2"></div></div>
    <div class="card"><div class="l">Engaged (2+ pages, 30s+ or half the page read)</div><div class="v" id="m-eng">–</div></div>
    <div class="card"><div class="l">Average time on site</div><div class="v" id="m-time">–</div><div class="sub">real visitors with a measured time</div></div>
    <div class="card"><div class="l">Bots and servers filtered out</div><div class="v" id="m-bots">–</div><div class="sub" id="m-you"></div></div>
  </div>
  <div class="card"><h3>Recent visitors</h3><p class="muted" style="margin:-6px 0 12px;font-size:.88rem">Each row is one visitor (counted once per day). Click a row for every page they opened, how long they stayed and why they were sorted this way.</p>
  <div class="chips" id="chips"><button data-f="real" class="on">Likely people</button><button data-f="person">Confirmed people</button><button data-f="bot">Bots &amp; servers</button><button data-f="you">You</button><button data-f="all">Everyone</button></div>
  <div style="overflow-x:auto"><table><thead><tr><th>Last seen</th><th>Who</th><th>Came from</th><th>Location</th><th class="hide-m">Network</th><th class="hide-m">Device</th><th>Pages</th><th>Time</th><th class="hide-m">Path</th></tr></thead><tbody id="visits"></tbody></table></div></div>
</section>

<section id="v-settings" class="hide">
  <div class="grid"><div class="card"><h3>Change password</h3>
    <form id="pwForm"><label class="muted" for="cur">Current password</label><input id="cur" name="current" type="password" autocomplete="current-password" required>
    <label class="muted" for="np" style="display:block;margin-top:10px">New password (10+ characters)</label><input id="np" name="password" type="password" autocomplete="new-password" minlength="10" required>
    <button class="btn" style="margin-top:14px" type="submit">Save new password</button><p id="pwMsg"></p></form></div>
  <div class="card span2"><h3>How this works</h3><div class="kv">
    <div><b>Visitors</b> <span>are counted without cookies. Each person is counted once per day.</span></div>
    <div><b>Real visitors vs bots</b> <span>most visits to a new website are scanners and SEO tools on cloud servers. A visit counts as a bot when it comes from a cloud, VPN or hosting network, or an automated browser. "Confirmed people" are real browsers on home, office or phone internet where the page fully loaded. "Unverified" ones look human but the page didn't report back. Visits from Pakistan are shown as "You". All overview numbers count real visitors only.</span></div>
    <div><b>Your own visits</b> <span>are not counted on any browser where you've logged in here.</span></div>
    <div><b>Spam protection</b> <span>blocks bots with a hidden trap field, a speed check, link and spam-word checks, and a limit of 3 sends per hour per visitor. Spam is kept under "Show spam" and never emailed to you.</span></div>
    <div><b>Security</b> <span>your password is stored only as a one-way hash. After 5 wrong tries, logins are blocked for 15 minutes. You stay logged in for 14 days.</span></div>
    <div><b>Track a campaign</b> <span>add ?utm_source=linkedin (or facebook, email…) to links you share, e.g. vellmarch.com/?utm_source=linkedin. It then shows up by name under "Where they came from".</span></div>
  </div></div></div>
</section>
</main><div class="toast" id="toast"></div>

<script nonce="${nonce}">
(function(){
var $=function(id){return document.getElementById(id)};
var range='7', showSpam=false, allLeads=[];
var regionNames; try{regionNames=new Intl.DisplayNames(['en'],{type:'region'})}catch(e){}
function country(c){if(!c)return '';try{return regionNames?regionNames.of(c):c}catch(e){return c}}
function el(tag,attrs,kids){var e=document.createElement(tag);for(var k in (attrs||{})){if(k==='text')e.textContent=attrs[k];else if(k==='cls')e.className=attrs[k];else e.setAttribute(k,attrs[k])}(kids||[]).forEach(function(c){if(c)e.appendChild(c)});return e}
function fmt(n){return (n||0).toLocaleString('en-US')}
function when(ts){var d=new Date(ts);return d.toLocaleString('en-US',{timeZone:'Asia/Karachi',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}
function ago(ts){var s=(Date.now()-ts)/1000;if(s<60)return 'just now';if(s<3600)return Math.floor(s/60)+' min ago';if(s<86400)return Math.floor(s/3600)+' h ago';return when(ts)}
function toast(t){var x=$('toast');x.textContent=t;x.classList.add('on');setTimeout(function(){x.classList.remove('on')},1800)}
function delta(id,now,before){var e=$(id);if(!before){e.textContent=now?'new':'';e.className='delta muted';return}var p=Math.round((now-before)/before*100);e.textContent=(p>=0?'▲ ':'▼ ')+Math.abs(p)+'% vs previous period';e.className='delta '+(p>=0?'up':'down')}
function api(path,opts){return fetch(path,Object.assign({credentials:'same-origin'},opts||{})).then(function(r){if(r.status===401){location.reload();throw new Error('auth')}return r.json()})}
function bars(id,items,label){var box=$(id);box.textContent='';if(!items.length){box.appendChild(el('div',{cls:'muted',text:'No data yet'}));return}var max=items[0].n||1;items.forEach(function(it){var r=el('div',{cls:'row'});var f=el('div',{cls:'fill'});f.style.width=(it.n/max*100)+'%';r.appendChild(f);r.appendChild(el('span',{text:label?label(it.k):it.k,title:it.k}));r.appendChild(el('b',{text:fmt(it.n)}));box.appendChild(r)})}

var recent=[], vfilter='real';
function dur(sec){if(!sec)return '–';if(sec<60)return sec+'s';var m=Math.floor(sec/60);if(m<60)return m+'m '+(sec%60)+'s';return Math.floor(m/60)+'h '+(m%60)+'m'}
function localTime(ts,tz){if(!tz)return '';try{return new Date(ts).toLocaleTimeString('en-US',{timeZone:tz,hour:'numeric',minute:'2-digit'})+' their time'}catch(e){return ''}}
function showRow(v){if(vfilter==='all')return true;if(vfilter==='real')return v.type==='person'||v.type==='unverified';return v.type===vfilter}
function renderVisits(){var tb=$('visits');tb.textContent='';var list=recent.filter(showRow);
  document.querySelectorAll('#chips button').forEach(function(b){var f=b.dataset.f;var n=recent.filter(function(v){return f==='all'||(f==='real'?(v.type==='person'||v.type==='unverified'):v.type===f)}).length;b.textContent=b.textContent.replace(/ [(].*$/,'')+' ('+n+')';b.classList.toggle('on',f===vfilter)});
  if(!list.length){tb.appendChild(el('tr',{},[el('td',{colspan:'9',cls:'empty',text:'No visitors of this kind in this period.'})]));return}
  list.forEach(function(v){var loc=[v.city,v.region,country(v.country)].filter(Boolean).join(', ');
    var t1=el('td',{},[el('div',{text:ago(v.last)}),el('div',{cls:'sub',text:when(v.last)+' PKT'})]);
    var who=el('td',{},[el('span',{cls:'who '+v.type,text:v.label,title:v.reason})]);
    var src=el('td',{},[el('span',{cls:'tag',text:v.source||'Direct'})]);if(v.referrer)src.appendChild(el('div',{cls:'sub',text:v.referrer}));if(v.campaign)src.appendChild(el('div',{cls:'sub',text:'campaign: '+v.campaign}));
    var lt=localTime(v.last,v.tz);var locTd=el('td',{},[el('div',{text:loc||'–'})]);if(lt)locTd.appendChild(el('div',{cls:'sub',text:lt}));
    var net=el('td',{cls:'hide-m'},[el('div',{text:v.org||'–'}),el('div',{cls:'sub',text:v.net})]);
    var dev=el('td',{cls:'hide-m'},[el('div',{text:v.device+' · '+v.browser+' · '+v.os}),v.screen?el('div',{cls:'sub',text:'screen '+v.screen+(v.lang?' · '+v.lang:'')}):(v.lang?el('div',{cls:'sub',text:v.lang}):null)]);
    var tm=el('td',{},[el('div',{text:dur(v.time)}),v.scroll?el('div',{cls:'sub',text:'read '+v.scroll+'%'}):null]);
    var tr=el('tr',{cls:'click'+(v.type==='bot'||v.type==='you'?' dim':'')},[t1,who,src,locTd,net,dev,el('td',{text:String(v.pages)}),tm,el('td',{cls:'hide-m journey',text:v.journey||''})]);
    tr.addEventListener('click',function(){var nx=tr.nextSibling;if(nx&&nx.dataset&&nx.dataset.detail){nx.remove();return}
      api('/admin/api/visitor?v='+v.visitor).then(function(r){var td=el('td',{colspan:'9',cls:'detail'});
        var facts=el('div',{cls:'facts'});
        [['Sorted as',v.label+': '+v.reason],['First seen',when(v.first)+' PKT'],['Last seen',when(v.last)+' PKT'],['Their local time',localTime(v.last,v.tz)||'unknown'],
         ['Network',(v.org||'unknown')+(v.asn?' (AS'+v.asn+')':'')+' · '+v.net],['Device',v.device+' · '+v.browser+' · '+v.os+(v.screen?' · '+v.screen:'')],
         ['Language',v.lang||'unknown'],['Browser time zone',v.ctz?(v.ctz+(v.tz&&v.ctz!==v.tz?' (network says '+v.tz+': maybe a VPN)':'')):'not reported'],['Page fully loaded',v.js?'yes':'no report']
        ].forEach(function(f){facts.appendChild(el('div',{},[el('span',{text:f[0]+': '}),document.createTextNode(f[1])]))});
        td.appendChild(facts);
        r.visits.forEach(function(p){td.appendChild(el('div',{cls:'pg',text:when(p.ts)+'  —  '+p.path+(p.secs?'   · '+dur(p.secs)+' open':'')+(p.scroll?' · read '+p.scroll+'%':'')+(p.source&&p.source!=='Internal'?'   · from '+p.source+(p.referrer?': '+p.referrer:''):'')+(p.utm_campaign?'   · campaign: '+p.utm_campaign:'')}))});
        var row=el('tr',{},[td]);row.dataset.detail='1';tr.parentNode.insertBefore(row,tr.nextSibling)})});
    tb.appendChild(tr)});
}
function loadStats(){api('/admin/api/stats?days='+range).then(function(s){
  $('k-vis').textContent=fmt(s.visitors);$('k-views').textContent=fmt(s.views);$('k-leads').textContent=fmt(s.leads);$('k-live').textContent=fmt(s.liveNow);
  $('k-conv').textContent=s.visitors?(Math.round(s.leads/s.visitors*1000)/10)+'%':'–';$('k-spam').textContent=s.spam?s.spam+' spam blocked':'no spam';
  delta('d-vis',s.visitors,s.prevVisitors);delta('d-views',s.views,s.prevViews);delta('d-leads',s.leads,s.prevLeads);
  var c=$('chart');c.textContent='';var days=s.daily;var max=Math.max.apply(null,days.map(function(d){return d.visitors}).concat([1]));
  if(!days.length)c.appendChild(el('div',{cls:'empty',text:'No visits yet in this period.'}));
  days.forEach(function(d){var col=el('div',{cls:'col'});var b=el('div',{cls:'b',title:d.day+': '+d.visitors+' visitors, '+d.views+' page views'});b.style.height=Math.max(2,d.visitors/max*150)+'px';col.appendChild(b);col.appendChild(el('div',{cls:'d',text:d.day.slice(5)}));c.appendChild(col)});
  bars('sources',s.sources);bars('pages',s.pages);bars('countries',s.countries,country);bars('cities',s.cities.map(function(x){var p=x.k.split(', ');p[2]=country(p[2]);return {k:p.filter(Boolean).join(', '),n:x.n}}));bars('orgs',s.orgs);bars('devices',s.devices);bars('browsers',s.browsers);
  var c2=s.counts||{};$('filtered').textContent='Counting real visitors only. Filtered out in this period: '+fmt(c2.bot)+' bots and servers, '+fmt(c2.you)+' of your own visits.';
  $('m-real').textContent=fmt(s.visitors);$('m-real2').textContent=fmt(c2.person)+' confirmed, '+fmt(c2.unverified)+' unverified';
  $('m-eng').textContent=fmt(s.engaged);$('m-time').textContent=s.avgTime?dur(s.avgTime):'–';$('m-bots').textContent=fmt(c2.bot);$('m-you').textContent=fmt(c2.you)+' of your own visits hidden too';
  recent=s.recent||[];renderVisits();
}).catch(function(){})}

function renderLeads(){var box=$('leads');box.textContent='';var q=$('q').value.toLowerCase(),sf=$('statusFilter').value;
  var list=allLeads.filter(function(l){return (!sf||l.status===sf)&&(!q||[l.name,l.business,l.email,l.phone,l.message,l.city,l.notes].join(' ').toLowerCase().indexOf(q)>-1)});
  if(!list.length){box.appendChild(el('div',{cls:'card empty',text:showSpam?'No spam caught. Nice.':'No leads yet. They will show up here the moment someone sends the form.'}));return}
  list.forEach(function(l){var st=l.status==='demo sent'?'demo':l.status;var c=el('div',{cls:'card lead st-'+st});
    var left=el('div',{},[el('h4',{text:l.business||'(no business name)'}),el('div',{cls:'meta',text:l.name+' · '+when(l.ts)})]);
    if(l.message)left.appendChild(el('div',{cls:'msg',text:l.message}));
    if(l.spam_reason)left.appendChild(el('div',{cls:'err',text:'Spam: '+l.spam_reason,style:'font-size:.85rem;margin-top:8px'}));
    var mid=el('div',{cls:'kv'});var em=el('a',{href:'mailto:'+encodeURIComponent(l.email).replace('%40','@'),text:l.email});mid.appendChild(el('div',{},[el('span',{text:'Email: '}),em]));
    if(l.phone){var ph=el('a',{href:'https://wa.me/'+l.phone.replace(/[^0-9]/g,''),target:'_blank',rel:'noopener',text:l.phone});mid.appendChild(el('div',{},[el('span',{text:'WhatsApp: '}),ph]))}
    [['Business type',l.industry],['Wants',l.interest],['Came from',l.source],['First page',l.landing],['Location',[l.city,l.region,country(l.country)].filter(Boolean).join(', ')],['Network',l.org]].forEach(function(p){if(p[1])mid.appendChild(el('div',{},[el('span',{text:p[0]+': '}),document.createTextNode(p[1])]))});
    var right=el('div');var sel=el('select');['new','contacted','demo sent','won','lost','spam'].forEach(function(o){var op=el('option',{text:o,value:o});if(o===l.status)op.selected=true;sel.appendChild(op)});
    sel.addEventListener('change',function(){save(l.id,{status:sel.value},function(){l.status=sel.value;toast('Status saved');if(sel.value==='spam'||l.status!=='spam'&&showSpam)loadLeads();else renderLeads()})});
    var notes=el('textarea',{placeholder:'Notes (saved automatically)'});notes.value=l.notes||'';notes.addEventListener('blur',function(){if(notes.value!==(l.notes||''))save(l.id,{notes:notes.value},function(){l.notes=notes.value;toast('Notes saved')})});
    right.appendChild(sel);right.appendChild(notes);
    if(showSpam){var del=el('button',{cls:'btn ghost',type:'button',text:'Delete forever',style:'margin-top:8px;width:100%'});del.addEventListener('click',function(){if(window.confirm('Delete this spam forever?'))save(l.id,{delete:true},loadLeads)});right.appendChild(del)}
    c.appendChild(left);c.appendChild(mid);c.appendChild(right);box.appendChild(c)})}
function loadLeads(){api('/admin/api/leads'+(showSpam?'?spam=1':'')).then(function(r){allLeads=r.leads;renderLeads();if(!showSpam){var n=r.leads.filter(function(l){return l.status==='new'}).length;$('newCount').textContent=n?n+' new':''}})}
function save(id,body,cb){api('/admin/api/lead',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(Object.assign({id:id},body))}).then(function(r){if(r.ok)cb&&cb();else toast('Could not save')})}

document.querySelectorAll('#range button').forEach(function(b){b.addEventListener('click',function(){document.querySelectorAll('#range button').forEach(function(x){x.classList.remove('on')});b.classList.add('on');range=b.dataset.d;loadStats()})});
document.querySelectorAll('#chips button').forEach(function(b){b.addEventListener('click',function(){vfilter=b.dataset.f;renderVisits()})});
document.querySelectorAll('.nav2 button').forEach(function(b){b.addEventListener('click',function(){document.querySelectorAll('#chips button').forEach(function(b){b.addEventListener('click',function(){vfilter=b.dataset.f;renderVisits()})});
document.querySelectorAll('.nav2 button').forEach(function(x){x.classList.remove('on')});b.classList.add('on');['overview','leads','visitors','settings'].forEach(function(v){$('v-'+v).classList.toggle('hide',v!==b.dataset.v)});$('range').style.visibility=(b.dataset.v==='leads'||b.dataset.v==='settings')?'hidden':'visible'})});
$('q').addEventListener('input',renderLeads);$('statusFilter').addEventListener('change',renderLeads);
$('spamBtn').addEventListener('click',function(){showSpam=!showSpam;this.textContent=showSpam?'Show real leads':'Show spam';loadLeads()});
$('pwForm').addEventListener('submit',function(e){e.preventDefault();var fd=new FormData(this);fetch('/admin/password',{method:'POST',body:fd,credentials:'same-origin'}).then(function(r){return r.json()}).then(function(r){$('pwMsg').textContent=r.ok?'Saved. Log in again with the new password.':(r.error||'Error');$('pwMsg').className=r.ok?'':'err';if(r.ok)setTimeout(function(){location.reload()},1500)})});
var lastLoad=Date.now();loadStats();loadLeads();document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'&&Date.now()-lastLoad>300000){lastLoad=Date.now();loadStats();if(!showSpam)loadLeads()}});
})();
</script></body></html>`;
}
