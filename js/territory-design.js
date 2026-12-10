/**
 * Territory Design Lab (2026-12-09) -- DIAB realignment at today's headcount.
 * 148 IQVIA bricks (702 micro-bricks) re-cut into each DIAB line's current positions,
 * Value/Units x Pharmacies/Stores/Both x regional headcount (keep / rebalance) scenarios,
 * validation scorecard vs current structure, Market Geo Share, Arabic hints.
 * Access: SFE + BEX (AUTH.canViewTerritoryDesign) -- re-checked in init().
 * Data: cache/territory_design.data.js (window.TERRITORY_DESIGN_DATA), lazy via CacheLoader.
 * Planning view only -- not an incentive / target / payout dataset.
 * Public: window.TerritoryDesignDashboard = { init(containerId), destroy() }
 */
(function (global) {
  'use strict';
  var HTML = "<div class=\"wrap\">\n<h1>Territory Design Lab — DIAB realignment at today's headcount <span class=\"proto\">Proposal · planning only</span></h1>\n<div class=\"sub\">Each line keeps its <b>current number of positions</b>; the 148 IQVIA bricks (702 micro-bricks) are re-cut into that many balanced territories — inside one region, from neighbouring bricks — and each goes to the current position that keeps most of its business. <span class=\"hint\" data-ar=\"الفكرة: نفس عدد المندوبين الحالي في كل خط، لكن نعيد توزيع الـ 148 بريك عليهم بحيث يكون حجم الشغل متوازن بين المندوبين، وكل منطقة متجاورة جغرافيًا، وكل مندوب يحتفظ بأكبر قدر ممكن من البزنس بتاعه الحالي.\">ⓘ</span></div>\n<div class=\"filters\">\n <div class=\"tabs\" id=\"tdl-tabs\"></div>\n <div class=\"seg\" id=\"tdl-fM\"><span class=\"sl\">Measure <span class=\"hint\" data-ar=\"القيمة = المبيعات بالجنيه (LC Value) — الوحدات = عدد العلب (Units). اختيار المقياس يغيّر وزن كل بريك وبالتالي يغيّر تقسيم المناطق.\">ⓘ</span></span><button data-v=\"val\">Value EGP</button><button data-v=\"unit\">Units</button></div>\n <div class=\"seg\" id=\"tdl-fK\"><span class=\"sl\">Headcount by region <span class=\"hint\" data-ar=\"ثابت لكل منطقة = كل منطقة كبيرة تحتفظ بعدد وظائفها الحالي ولا ينتقل أي مندوب. نقل الشواغر فقط (المُوصى به) = المندوبون الحاليون يبقون في مناطقهم، والوظائف الشاغرة فقط تُفتح في المنطقة التي تحتاجها حسب حجم العمل — توازن أفضل بدون نقل أي مندوب. إعادة توزيع كاملة = الوظائف تتبع حجم السوق حتى لو احتاج بعض المندوبين للانتقال.\">ⓘ</span></span><button data-v=\"1\">Keep per region</button><button data-v=\"v\">Move vacancies only</button><button data-v=\"0\">Rebalance all</button></div>\n \n <div class=\"seg\" id=\"tdl-fS\"><span class=\"sl\">Sector <span class=\"hint\" data-ar=\"الصيدليات = مبيعات الصيدليات للمريض (تعكس مكان الطلب الحقيقي). المخازن = مبيعات المخازن والموزعين (بتتركز في بريكات قليلة فيها مخازن كبيرة فممكن تضلل توزيع المناطق). الكل = صيدليات + مخازن. المُوصى به: الصيدليات.\">ⓘ</span></span><button data-v=\"PH\">Pharmacies</button><button data-v=\"ST\">Stores</button><button data-v=\"ALL\">Pharm + Stores</button></div>\n</div>\n<div class=\"warn\" id=\"tdl-warn\"></div>\n<div class=\"kpis\" id=\"tdl-kpis\"></div>\n<div class=\"banner\" id=\"tdl-story\"></div>\n<div class=\"card brief\" id=\"tdl-brief\"></div>\n<div class=\"card\" id=\"tdl-scCard\"><h2>Validation — is the new structure better than the current one? <span class=\"hint\" data-ar=\"نقارن الهيكل الحالي بالمقترح على 7 معايير بأوزان. كل معيار يكسبه الهيكل الأفضل (أو يتقسم لو الفرق أقل من 5%). المجموع من 100 يحدد الحكم النهائي. التغيير على المندوبين (البزنس المحتفظ به) يُحسب كتكلفة على الهيكل الجديد.\">ⓘ</span></h2><div id=\"tdl-verdict\"></div><div class=\"tbl\" style=\"max-height:none;margin-top:10px\"><table id=\"tdl-sc\"></table></div></div>\n<div class=\"card\"><h2>Workload balance — every territory, today vs proposed <span class=\"hint\" data-ar=\"كل عمود = منطقة مندوب. الرمادي = الوضع الحالي، الأزرق = المقترح. الخط الأخضر 1.0 = النصيب العادل لكل مندوب. المنطقة الخضراء (0.8–1.2) = التوازن المقبول. كلما كانت الأعمدة الزرقاء أقرب لبعضها، كان التوزيع أعدل.\">ⓘ</span></h2><div id=\"tdl-chart\"></div><div class=\"note\" id=\"tdl-idxNote\"></div></div>\n<div class=\"card\"><div style=\"display:flex;align-items:center;gap:12px;flex-wrap:wrap\"><h2 id=\"tdl-tT\" style=\"margin:0\">Proposed territories</h2><div class=\"seg\" id=\"tdl-fV\" style=\"margin-left:auto\"><span class=\"sl\">View <span class=\"hint\" data-ar=\"جدول = قائمة المناطق. الهيكل = قائمة المندوبين (مندوب 1، 2، 3…) مع البريكات والزيارات ومعدل الزيارات. خريطة = حدود الـ 148 بريك ملوّنة حسب المنطقة المقترحة أو الحالية أو التغيير أو القرار.\">ⓘ</span></span><button data-v=\"table\">Table</button><button data-v=\"map\">Map</button><button data-v=\"struct\">Structure</button></div></div><div id=\"tdl-mapwrap\" style=\"display:none;margin-top:10px\"><div class=\"ctl\"><div class=\"seg\" id=\"tdl-fC\"><span class=\"sl\">Colour by <span class=\"hint\" data-ar=\"المقترح = لون كل منطقة جديدة (لون المندوب). الحالي = لون المندوب المسؤول اليوم، والمخطط = بريك مقسوم بين أكثر من مندوب. التغيير = أخضر يبقى مع نفس المندوب، أحمر ينتقل لمندوب آخر، برتقالي لوظيفة شاغرة. القرار = اعتماد فوري / تعيين أولًا / خطة تسليم / إبقاء الحالي.\">ⓘ</span></span><button data-v=\"prop\">Proposed</button><button data-v=\"today\">Today</button><button data-v=\"chg\">Changes</button><button data-v=\"dec\">Decision</button></div><div class=\"rgchips\" id=\"tdl-rgc\"></div></div><div class=\"mapbox\"><svg id=\"tdl-map\"><defs><pattern id=\"tdl-hatch\" width=\"6\" height=\"6\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(45)\"><rect width=\"2.2\" height=\"6\" fill=\"rgba(255,255,255,.75)\"/></pattern></defs><g id=\"tdl-mg\"></g><g id=\"tdl-mh\"></g></svg><div class=\"mctl\"><button id=\"tdl-zin\">+</button><button id=\"tdl-zout\">−</button><button id=\"tdl-zfit\" title=\"Fit\">⤢</button></div><div class=\"mtip\" id=\"tdl-mtip\"></div></div><div class=\"mleg\" id=\"tdl-mleg\"></div><div class=\"note\" id=\"tdl-msrc\"></div></div><div id=\"tdl-structwrap\" style=\"display:none;margin-top:10px\"></div><div id=\"tdl-tablewrap\"><div class=\"ctl\"><select id=\"tdl-fR\"><option value=\"\">All regions</option></select><input id=\"tdl-q\" placeholder=\"Search territory, rep, brick or micro-brick…\" style=\"min-width:280px\"><span class=\"note\" id=\"tdl-cnt\"></span><button class=\"btn\" id=\"tdl-xl\" style=\"margin-left:auto\">⬇ CSV (brick level)</button><button class=\"btn\" id=\"tdl-xt\">⬇ Table view (CSV)</button></div>\n<div class=\"tbl\"><table id=\"tdl-t\"></table></div></div></div>\n<div class=\"card ar\" dir=\"rtl\"><h2>كيف تم عمل هذا التمرين؟</h2>\n<ol>\n<li><b>الهدف:</b> الاحتفاظ بنفس عدد الوظائف الحالي في كل خط (DIAB-I = 50، DIAB-II = 50، DIAB-III = 56، DIAB-IV = 50 شاملة الشواغر)، وإعادة توزيع الـ 148 بريك (وبداخلها 702 مايكرو بريك) على هذه الوظائف بشكل عادل.</li>\n<li><b>مصدر السوق:</b> بيانات IQVIA على مستوى البريك (تسليم 30 أكتوبر 2026)، آخر 12 شهر (نوفمبر 2025 – أكتوبر 2026)، للسوق المعرّف لكل خط: DIAB-I = A10P1 (إمباكوزا)، DIAB-II = A10P3 (إمباكومبوميت)، DIAB-III = A10P9 (إمباكوزا تريو XR)، DIAB-IV = A10P5 (إمباكوزا بلس). يمكنك اختيار القيمة أو الوحدات، والصيدليات أو المخازن أو الاثنين.</li>\n<li><b>العملاء:</b> قوائم الأطباء والحسابات من الـ CRM (1 نوفمبر 2026) لكل خط، بعد حذف التكرار داخل نفس الخط. HCP = طبيب، HCO = مستشفى + تعاقد. تم ربط كل عميل بالمايكرو بريك من عنوان المنطقة بالعربي، والباقي (حوالي 16%) تم توزيعه على بريكات المندوب حسب حجم السوق.</li>\n<li><b>مؤشر عبء العمل لكل بريك:</b> 50% من نصيب البريك في سوق الخط + 50% من نصيبه في الأطباء المسجلين، مضروبًا في عدد الوظائف. القيمة 1.0 = نصيب مندوب واحد عادل.</li>\n<li><b>عدد المندوبين لكل منطقة جغرافية:</b> يُحسب من مجموع مؤشر المنطقة (بحد أدنى مندوب واحد)، ولا توجد منطقة مندوب تعبر حدود المنطقة الكبيرة (الإسكندرية، القاهرة، القناة، الدلتا، الجيزة، الصعيد).</li>\n<li><b>التقسيم (أقرب بريكات — الافتراضي):</b> داخل كل منطقة كبيرة يتم بناء مناطق متصلة جغرافيًا: كل مندوب يأخذ بريكات متلاصقة (حسب الحدود الحقيقية للبريكات من ZetaProd) وأقرب ما يمكن لبعضها بالكيلومتر، مع موازنة عبء العمل حول 1.0 وعقوبة صغيرة لعبور المحافظة. البريك الكبير جدًا (أكبر من 1.3) يتقسم بين مندوبين. تم إلغاء طريقة مسار المحافظات لأنها كانت تنتج مناطق ببريكات غير متلاصقة.</li>\n<li><b>تعيين المندوبين:</b> كل منطقة جديدة تُعطى للوظيفة الحالية اللي عندها أكبر تداخل في السوق معها (تعيين مثالي واحد لواحد)، علشان نقلل التغيير على المندوب والعميل.</li>\n<li><b>المقارنة والتحقق:</b> نحسب لكل وظيفة نصيبها من سوق الخط القومي (Geo Share) وعبء العمل وعدد الأطباء في الهيكل الحالي والمقترح، ثم نقارن الهيكلين على 7 معايير بأوزان (توازن عبء العمل 30، توازن نصيب السوق 20، توازن العملاء 15، المناطق المتوازنة 10، التماسك الجغرافي 10، وضوح الحدود 10، الاستمرارية 5). الحكم: \"الجديد أفضل\" لو حصل على 60 نقطة أو أكثر مع تحسن التوازن 20% على الأقل والاحتفاظ بـ 60% من البزنس على الأقل.</li><li><b>عدد الوظائف لكل منطقة كبيرة:</b> ثلاث خيارات — \"ثابت لكل منطقة\" (لا ينتقل أي مندوب)، \"نقل الشواغر فقط\" (الافتراضي: المندوبون يبقون في مناطقهم والشواغر تُفتح حيث يوجد العمل)، و\"إعادة توزيع كاملة\" (الوظائف تتبع حجم السوق).</li><li><b>الاستخدام:</b> أداة تخطيط فقط — ليست أساسًا للحوافز أو التارجت أو الصرف. يجب مراجعة البريكات الحدودية مع مديري المناطق قبل أي قرار.</li>\n</ol>\n<h2 style=\"margin-top:12px\">معاني المصطلحات</h2>\n<table class=\"defs\"><tbody id=\"tdl-defsAr\"></tbody></table>\n</div>\n</div>\n<div class=\"drawer\" id=\"tdl-dr\"></div>\n<div id=\"tdl-tip\" dir=\"rtl\"></div>\n";
  var root = null;
  function init(containerId) {
    var c = document.getElementById(containerId);
    if (!c) return;
    if (!(global.AUTH && typeof global.AUTH.canViewTerritoryDesign === 'function' && global.AUTH.canViewTerritoryDesign())) {
      c.innerHTML = '<p style="padding:24px">Access restricted.</p>'; return;
    }
    if (!global.TERRITORY_DESIGN_DATA) { c.innerHTML = '<p style="padding:24px">Territory Design data (cache/territory_design.data.js) not found.</p>'; return; }
    document.body.classList.add('tdl-mode');
    c.innerHTML = '<div class="tdl">' + HTML + '</div>';
    root = c.querySelector('.tdl');
    var $ = function (id) { return root.querySelector('#tdl-' + id); };
    try {

const D=window.TERRITORY_DESIGN_DATA,L=['DIAB-I','DIAB-II','DIAB-III','DIAB-IV'],BRN={'DIAB-I':'EMPACOZA','DIAB-II':'EMPACOMBOMET','DIAB-III':'EMPACOZA TRIO XR','DIAB-IV':'EMPACOZA PLUS'};
const AR={bzt:'مبيعات البراند (منتج الخط) في هذه المنطقة بالتقسيم الحالي — مبيعات نفس المندوب/الموقع اليوم.',bzp:'مبيعات البراند في المنطقة المقترحة (مجموع مبيعات البريكات المقترحة).',cct:'المساهمة الحالية = مبيعات البراند في المنطقة ÷ إجمالي مبيعات البراند للخط على مستوى الجمهورية (داخل زيتا).',ccp:'المساهمة المقترحة = مبيعات البراند في المنطقة المقترحة ÷ إجمالي مبيعات البراند للخط (داخل زيتا). مجموع المساهمات = 100%.',dcc:'الفرق بالنقاط المئوية بين المساهمة المقترحة والحالية.',
 pos:'عدد الوظائف الحالية في الخط (شاملة الشواغر) — لم يتغير في هذا التمرين.',
 cv:'معامل الاختلاف: مقياس لمدى تفاوت عبء العمل بين المندوبين. كلما قل الرقم كان التوزيع أعدل. الرقم الأول = الحالي، والثاني = المقترح.',
 band:'عدد المناطق التي عبء عملها بين 0.8 و1.2 من النصيب العادل (توازن مقبول).',
 mm:'أصغر وأكبر مؤشر عبء عمل بين المناطق — الحالي ثم المقترح.',
 keep:'نسبة سوق الخط التي تبقى مع نفس الوظيفة بعد إعادة التقسيم (الاستمرارية مع العملاء).',
 mkt:'حجم سوق الخط في آخر 12 شهر حسب الفلتر المختار (قيمة أو وحدات، صيدليات أو مخازن)، ونصيب منتج زيتا منه مقابل المنافسين المتابَعين.',
 terr:'اسم المنطقة المقترحة (مأخوذ من أكبر بريك فيها).',region:'المنطقة الجغرافية الكبيرة — المنطقة المقترحة لا تعبرها.',
 rep:'الوظيفة/المندوب الحالي المقترح لهذه المنطقة (الأحمر = وظيفة شاغرة تحتاج تعيين).',
 nb:'عدد البريكات (من الـ 148) في المنطقة.',nmi:'عدد المايكرو بريك (من الـ 702) داخل هذه البريكات.',
 M:'سوق الخط داخل المنطقة حسب الفلتر.',sh:'نصيب منتج زيتا من السوق مقابل المنافسين المتابَعين في IQVIA (وليس السوق الكلي).',
 h:'عدد الأطباء المسجلين في قوائم الـ CRM لهذا الخط داخل المنطقة (بدون تكرار).',c:'عدد المستشفيات والتعاقدات المسجلة.',
 sH:'عدد الأطباء "المفترض" لو تم توزيع قائمة الخط حسب حجم سوق الصيدليات — لو أكبر من المسجل فالمنطقة تحتاج إضافة أطباء.',
 curIdx:'مؤشر عبء العمل الحالي لنفس الوظيفة (1.0 = عادل).',idx:'مؤشر عبء العمل المقترح (1.0 = عادل).',
 vd:'أي هيكل أفضل لهذه الوظيفة: المقترح لو اقترب مؤشر عبء العمل من 1.0، الحالي لو ابتعد، متشابه لو الفرق صغير، نقل لو الوظيفة انتقلت لمكان جديد.',keepOld:'نسبة سوق المندوب الحالي التي تبقى معه في منطقته الجديدة.',cgeo:'نصيب منطقة المندوب الحالية من سوق الخط على مستوى الجمهورية (Market Geo Share) — النصيب العادل = 1 ÷ عدد المندوبين.',geo:'نصيب المنطقة المقترحة من سوق الخط على مستوى الجمهورية (Market Geo Share).',dgeo:'الفرق بالنقاط المئوية بين نصيب السوق المقترح والحالي لنفس الوظيفة.'};
const tipEl=$('tip');
const showTip=h=>{tipEl.innerHTML=h.dataset.html?decodeURIComponent(h.dataset.html):'';if(!h.dataset.html)tipEl.textContent=h.dataset.ar;tipEl.style.maxWidth=h.dataset.html?'420px':'330px';tipEl.style.display='block';const r=h.getBoundingClientRect();tipEl.style.top=(r.bottom+6)+'px';tipEl.style.left=Math.max(8,Math.min(window.innerWidth-440,r.left-180))+'px'};
root.addEventListener('click',e=>{const h=e.target.closest('.hint');if(h){e.stopPropagation();showTip(h)}else tipEl.style.display='none'},true);
root.addEventListener('mouseover',e=>{const h=e.target.closest('.hint');if(!h)return;showTip(h);return;tipEl.textContent=h.dataset.ar;tipEl.style.display='block';const r=h.getBoundingClientRect();});
root.addEventListener('mouseout',e=>{if(e.target.closest('.hint'))tipEl.style.display='none'});
const H=k=>`<span class="hint" data-ar="${AR[k]}">ⓘ</span>`;
const f0=n=>n==null?'—':Math.round(n).toLocaleString('en-US'),f1=n=>n==null?'—':(+n).toFixed(1),f2=n=>(+n).toFixed(2),pc=n=>n==null?'—':(n*100).toFixed(0)+'%',pc1=n=>(n*100).toFixed(1)+'%',sum=(a,k)=>a.reduce((s,r)=>s+(r[k]||0),0);
let LINE='DIAB-I',MEAS='val',SEC='PH',LK='v',MTH='n',sk='M',sd=-1;
const Mf=n=>{const u=MEAS=='unit'?' u':'';return (n>=1e9?(n/1e9).toFixed(2)+'B':n>=1e6?(n/1e6).toFixed(1)+'M':n>=1e3?(n/1e3).toFixed(0)+'K':f0(n))+u};
const SECN={PH:'Pharmacies',ST:'Stores',ALL:'Pharmacies + Stores'},MEASN={val:'Value (EGP)',unit:'Units'};
const tabs=$('tabs');
tabs.innerHTML=L.map(l=>`<button class="tab" data-l="${l}">${l}<small>${D.R[l+'|val|PH|v|n'].N} positions</small></button>`).join('');
tabs.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{LINE=b.dataset.l;draw()});
root.querySelectorAll('#tdl-fM button').forEach(b=>b.onclick=()=>{MEAS=b.dataset.v;draw()});
root.querySelectorAll('#tdl-fS button').forEach(b=>b.onclick=()=>{SEC=b.dataset.v;draw()});root.querySelectorAll('#tdl-fK button').forEach(b=>b.onclick=()=>{LK=b.dataset.v;draw()});root.querySelectorAll('#tdl-fG button').forEach(b=>b.onclick=()=>{MTH=b.dataset.v;MVB=null;draw()});
const fR=$('fR'),q=$('q');
['ALEXANDRIA','CAIRO','CANAL','DELTA','GUIZA','UPPER EGYPT'].forEach(k=>fR.add(new Option(k,k)));
const band=v=>v<0.8||v>1.2?'dn':'up',SCK=()=>MEAS+'|'+SEC+'|'+LK+'|'+MTH,cur=()=>D.T.filter(t=>t.line==LINE&&t.sc==SCK());

const CRIT=[
 ['idx','Workload balance (CV of index)',30,'low','تفاوت عبء العمل بين المناطق (معامل الاختلاف لمؤشر عبء العمل). الأقل = الأعدل.'],
 ['geo','Market Geo Share balance (CV)',20,'low','تفاوت نصيب كل منطقة من سوق الخط القومي (Geo Share). الأقل = المناطق متقاربة في حجم السوق.'],
 ['hcp','Customer balance (CV of HCP)',15,'low','تفاوت عدد الأطباء المسجلين بين المناطق. الأقل = توزيع العملاء أعدل.'],
 ['band','Territories within 0.8–1.2',10,'high','عدد المناطق ذات عبء العمل المقبول (بين 0.8 و1.2). الأعلى = أفضل.'],
 ['gov','Compactness (avg governorates per territory)',10,'low','متوسط عدد المحافظات داخل المنطقة الواحدة. الأقل = منطقة أكثر تماسكًا جغرافيًا وسفر أقل.'],
 ['clean','Clean boundaries (shared bricks + cross-region)',10,'low','عدد البريكات المشتركة بين أكثر من مندوب + المناطق التي تعبر حدود المنطقة الكبيرة. الأقل = مسؤولية أوضح وتداخل أقل.'],
 ['keep','Continuity (market kept by same rep)',5,'high','نسبة السوق التي تبقى مع نفس المندوب. الهيكل الحالي = 100% بطبيعته، فهذا المعيار يمثل تكلفة التغيير.']];
function scorecard(R){const m=R.met,v={idx:m.idx,geo:m.geo,hcp:m.hcp,band:m.band,gov:m.gov,clean:[m.shared[0]+m.xrg[0],m.shared[1]+m.xrg[1]],keep:[1,R.keep]};
 let sc=[0,0];const rows=CRIT.map(([k,lab,w,dir,ar])=>{const [a,b]=v[k];const rel=Math.abs(a-b)/Math.max(Math.abs(a),Math.abs(b),1e-9);let win;
  if(rel<0.05){sc[0]+=w/2;sc[1]+=w/2;win='tie'}else{const nb=dir=='low'?b<a:b>a;if(nb){sc[1]+=w;win='new'}else{sc[0]+=w;win='cur'}}
  const fm=k=>['idx','geo','hcp'].includes(k)?(x=>pc(x)):k=='keep'?(x=>pc(x)):k=='gov'?(x=>f2(x)):(x=>f0(x));
  return `<tr><td class="l">${lab} <span class="hint" data-ar="${ar}">ⓘ</span></td><td>${w}</td><td>${fm(k)(a)}</td><td>${fm(k)(b)}</td><td class="l">${win=='new'?'<span class="chip a-def">Proposed</span>':win=='cur'?'<span class="chip a-split">Current</span>':'<span class="chip a-main">Tie</span>'}</td></tr>`});
 const gain=(m.idx[0]-m.idx[1])/m.idx[0];
 let vd,cls,ar;
 if(sc[1]>=60&&gain>=0.2&&R.keep>=0.6){vd='NEW STRUCTURE IS BETTER — recommend realignment';cls='a-def';ar='الهيكل الجديد أفضل بوضوح: توازن أعلى في عبء العمل وحجم السوق مع احتفاظ مقبول بالبزنس — يُنصح بإعادة التقسيم.'}
 else if(sc[1]>=50){vd='NEW IS BETTER BUT MARGINAL — fix boundaries of the worst territories only';cls='a-grow';ar='الجديد أفضل لكن بفارق محدود أو بتكلفة تغيير عالية — يُنصح بتعديل حدود المناطق الأسوأ فقط بدلاً من إعادة تقسيم كاملة.'}
 else {vd='CURRENT STRUCTURE IS BETTER — keep it';cls='a-split';ar='الهيكل الحالي أفضل أو مكافئ — لا داعي لإعادة التقسيم.'}
 $('verdict').innerHTML=`<div class="vd"><span class="chip ${cls}" style="font-size:13px;padding:6px 12px">${vd}</span><span class="vs">Score: <b>Proposed ${f0(sc[1])}</b> vs Current ${f0(sc[0])} / 100 · workload spread −${pc(gain)} · market kept ${pc(R.keep)}</span></div><div dir="rtl" class="vdar">${ar}</div>`;
 $('sc').innerHTML='<thead><tr><th class="l">Criterion</th><th>Weight</th><th>Current</th><th>Proposed</th><th class="l">Better</th></tr></thead><tbody>'+rows.join('')+'</tbody>';}

function rowVerdict(t){const c=t.cur||{},ci=t.curIdx,ni=t.idx,dc=Math.abs(ci-1),dn=Math.abs(ni-1),sh=t.bl.filter(b=>b[1]<1).length;const w=[],a=[];
 let vd=dn<dc-0.05?'Proposed':dn>dc+0.05?'Current':'Similar';
 if(t.keepOld<0.05){vd='Relocation';w.push(`position moves to a new area (${c.nrg>1?'region':'governorate'}) — none of today's business stays`);a.push('الوظيفة تنتقل لمكان جديد ولا يبقى معها أي بزنس من الحالي — يُفضَّل استخدامها لوظيفة شاغرة أو تعيين جديد')}
 if(ci>1.2){w.push(`overloaded today ${f2(ci)} → ${f2(ni)}`);a.push(`عبء زائد حاليًا ${f2(ci)} ← ${f2(ni)}`)}
 else if(ci<0.8){w.push(`underloaded today ${f2(ci)} → ${f2(ni)}`);a.push(`عبء ناقص حاليًا ${f2(ci)} ← ${f2(ni)}`)}
 else if(ni>1.2||ni<0.8){w.push(`balanced today ${f2(ci)} but ${ni>1.2?'over':'under'}loaded after ${f2(ni)}`);a.push(`متوازن حاليًا ${f2(ci)} لكن يصبح ${ni>1.2?'زائد':'ناقص'} ${f2(ni)}`)}
 else {w.push(`balanced in both ${f2(ci)} → ${f2(ni)}`);a.push(`متوازن في الحالتين ${f2(ci)} ← ${f2(ni)}`)}
 if((c.ngov||0)!=t.ngov){w.push(`governorates ${c.ngov||0}→${t.ngov}`);a.push(`المحافظات ${c.ngov||0} ← ${t.ngov}`)}
 if((c.nbShared||0)!=sh){w.push(`shared bricks ${c.nbShared||0}→${sh}`);a.push(`بريكات مشتركة ${c.nbShared||0} ← ${sh}`)}
 if(c.nrg>1){w.push('today crosses regions');a.push('حاليًا تعبر حدود المنطقة الكبيرة')}
 return {vd,why:w.join(' · '),whyAr:a.join(' · ')}}

const HX=(html)=>`<span class="hint big" data-html="${encodeURIComponent(html)}">ⓘ</span>`;
function kpiHelp(R){const N=R.N,ci=Object.values(R.curIdx),mean=1;
 const cv=HX(`<b>معامل الاختلاف (CV) — مدى تفاوت عبء العمل</b><br>المعادلة: الانحراف المعياري لمؤشرات عبء العمل ÷ متوسطها.<br>• 0% = كل المناطق متساوية تمامًا.<br>• أقل من 20% = توزيع جيد. • 20–35% = مقبول. • أكثر من 35% = غير متوازن.<br><br><b>في ${LINE}:</b> الحالي <b>${pc(R.cvCur)}</b> ← المقترح <b>${pc(R.cvNew)}</b> (تحسن ${pc((R.cvCur-R.cvNew)/R.cvCur)}).<br>يعني أن المناطق في المقترح أقرب لبعضها في حجم الشغل، فلا يوجد مندوب محمّل جدًا وآخر عنده شغل قليل.`);
 const mm=HX(`<b>أصغر / أكبر منطقة (مؤشر عبء العمل)</b><br>1.0 = النصيب العادل لمندوب واحد (سوق + أطباء).<br>• 0.50 = المنطقة فيها نصف شغل مندوب → عبء ناقص.<br>• 2.00 = المنطقة فيها شغل مندوبين → عبء زائد.<br><br><b>الحالي:</b> من ${f2(R.minCur)} إلى ${f2(R.maxCur)} — أي أن أكبر منطقة فيها ${f1(R.maxCur/R.minCur)} ضعف شغل أصغر منطقة.<br><b>المقترح:</b> من ${f2(R.minNew)} إلى ${f2(R.maxNew)} — الفرق ${f1(R.maxNew/R.minNew)} ضعف.<br>كلما ضاق المدى (اقترب الرقمين من 1.0) كان التوزيع أعدل.`);
 const kp=HX(`<b>البزنس المحتفظ به مع نفس المندوب</b><br>المعادلة: سوق الخط الذي يبقى مع نفس الوظيفة بعد التقسيم ÷ إجمالي سوق الخط.<br>• الهيكل الحالي = 100% بطبيعته.<br>• أكثر من 70% = تغيير محدود ومقبول. • 50–70% = تغيير متوسط يحتاج خطة انتقال. • أقل من 50% = تغيير كبير وخطر على العلاقة مع العملاء.<br><br><b>في ${LINE}:</b> <b>${pc(R.keep)}</b> من السوق يبقى مع نفس المندوب، و${pc(1-R.keep)} ينتقل لمندوب آخر (بريكات تتسلم وتتسلّم بين الزملاء).<br>هذا هو "ثمن" التوازن الأفضل — كلما زاد كان التطبيق أسهل.`);
 return {cv,mm,kp}}

function natSh(T){const m=sum(T,'M');return m?sum(T,'Z')/m:0}
function microDelta(r){const cb=(D.CUR||{})[r.line+'|'+r.pos]||[];const cur=new Set(cb.flatMap(x=>x[2])),nw=new Set(r.bl.flatMap(b=>D.MB[b[0]]||[]));
 return {kept:[...cur].filter(m=>nw.has(m)).length,lost:[...cur].filter(m=>!nw.has(m)),gain:[...nw].filter(m=>!cur.has(m)),n:cur.size}}
function decide(r,ns){const v=rowVerdict(r).vd,ci=r.curIdx,ni=r.idx,gap=Math.max(0,ns-r.sh)*r.M,md=microDelta(r);
 let d,cls,why=[],ar=[],act=[];
 if(r.vac){d='HIRE FIRST';cls='a-build';why.push(`Vacant position — the proposed territory is ready to staff (${pc1(r.geo)} of the national market, index ${f2(ni)})`);ar.push(`وظيفة شاغرة — المنطقة المقترحة جاهزة للتعيين فورًا`);act.push('Open requisition and hire into the proposed boundaries (no handover cost)')}
 else if(v==='Relocation'){d='REDEPLOY';cls='a-build';why.push('Position moves to a new area — none of today\'s business stays');ar.push('الوظيفة تنتقل لمكان جديد — يُفضل تنفيذها عند وجود شاغر أو تعيين جديد');act.push('Execute only through attrition / a vacancy, not by moving the current rep')}
 else if(v==='Current'){d='KEEP CURRENT';cls='a-split';why.push(`Today's territory is better balanced (${f2(ci)} vs proposed ${f2(ni)})`);ar.push(`الحالي أفضل توازنًا (${f2(ci)} مقابل ${f2(ni)}) — لا تغيير`);act.push('Keep today\'s boundaries; DM to fine-tune only if neighbours change')}
 else if(v==='Proposed'&&r.keepOld>=0.7){d='APPROVE NOW';cls='a-def';why.push(`Workload ${f2(ci)} → ${f2(ni)} with ${pc(r.keepOld)} of the rep's market kept`);ar.push(`تحسن واضح في عبء العمل مع احتفاظ ${pc(r.keepOld)} من البزنس — موافقة فورية`);act.push('Approve in the first wave')}
 else if(v==='Proposed'){d='APPROVE WITH HANDOVER';cls='a-grow';why.push(`Better balance (${f2(ci)} → ${f2(ni)}) but only ${pc(r.keepOld)} of the market stays`);ar.push(`أفضل توازنًا لكن يتغير جزء كبير من البزنس — موافقة مع خطة تسليم وتسلّم`);act.push(`Handover plan: ${md.lost.length} micro-bricks leave — joint visits with the receiving rep for 1 cycle`)}
 else {d='OPTIONAL — LOW IMPACT';cls='a-main';why.push(`Similar balance (${f2(ci)} → ${f2(ni)}); change mainly tidies boundaries`);ar.push('التغيير محدود الأثر — يُنفذ فقط لو يبسط الحدود المشتركة');act.push('Apply only if it removes shared bricks for neighbours')}
 if(ci>1.2&&ni<ci){why.push(`Relieves overload: today ${f2(ci)}× a fair share`);ar.push('يخفف الضغط عن مندوب محمّل زيادة')}
 if(ci<0.8&&ni>ci){why.push(`Fills an under-loaded rep: today only ${f2(ci)}× a fair share`);ar.push('يستغل طاقة مندوب غير مستغلة')}
 if(r.geo>=1/D.R[LINE+'|'+SCK()].N&&r.sh<ns){why.push(`Large territory (${pc1(r.geo)} geo share) with ${BRN[r.line]} share ${pc1(r.sh)} below the line's ${pc1(ns)}`);act.push(`Growth lever: reaching the line share = +${Mf(gap)} ${MEAS=='unit'?'':'EGP '}per year`);ar.push(`فرصة نمو: الوصول لنصيب الخط = ${Mf(gap)}`)}
 if(md.lost.length&&!r.vac)act.push(`Micro-bricks leaving: ${md.lost.slice(0,6).join(', ')}${md.lost.length>6?' …':''}`);
 if(md.gain.length)act.push(`Micro-bricks gained: ${md.gain.slice(0,6).join(', ')}${md.gain.length>6?' …':''}`);
 return {d,cls,why,ar,act,gap}}
function brief(R,T){const ns=natSh(T),dec=T.map(t=>Object.assign({t},decide(t,ns))),g=k=>dec.filter(x=>x.d===k);
 const ap=g('APPROVE NOW'),ho=g('APPROVE WITH HANDOVER'),hi=g('HIRE FIRST').sort((a,b)=>b.t.M-a.t.M),kc=g('KEEP CURRENT'),rd=g('REDEPLOY'),op=g('OPTIONAL — LOW IMPACT');
 const over0=T.filter(t=>t.curIdx>1.2).length,over1=T.filter(t=>t.idx>1.2).length,und0=T.filter(t=>t.curIdx<0.8).length,und1=T.filter(t=>t.idx<0.8).length;
 const gapTot=sum(dec,'gap'),vd=document.querySelector?$('verdict').innerText.split('\n')[0]:'';
 const nm=a=>a.slice(0,6).map(x=>`<span class="mb">${x.t.name.replace(LINE+' ','')}</span>`).join('')+(a.length>6?`<span class="note"> +${a.length-6} more</span>`:'');
 const box=(t,c,n,body,ar)=>`<div class="bx"><div class="bh"><span class="chip ${c}">${t}</span><b>${n}</b></div><div class="mbs">${body}</div><div class="note" dir="rtl">${ar}</div></div>`;
 $('brief').innerHTML=`<h2>Decision brief — ${LINE} · ${BRN[LINE]} <span class="hint" data-ar="ملخص القرار: ماذا نعتمد الآن، ماذا يحتاج خطة تسليم، أين نعيّن أولًا، وما الذي نتركه كما هو — محسوب تلقائيًا من المقارنة بين الهيكل الحالي والمقترح للخط والفلاتر المختارة.">ⓘ</span></h2>
 <div class="bk">
  <div class="kp"><div class="l">Overloaded reps (&gt;1.2)</div><div class="v">${over0} → <span class="up">${over1}</span></div></div>
  <div class="kp"><div class="l">Under-used reps (&lt;0.8)</div><div class="v">${und0} → <span class="up">${und1}</span></div></div>
  <div class="kp"><div class="l">Shared bricks</div><div class="v">${R.met.shared[0]} → <span class="up">${R.met.shared[1]}</span></div></div>
  <div class="kp"><div class="l">Growth if every territory reaches line share</div><div class="v">${Mf(gapTot)}</div></div>
  <div class="kp"><div class="l">Territories with bricks that don't touch</div><div class="v">${R.geo?R.geo.discCur:"—"} → <span class="up">${R.geo?R.geo.discNew:"—"}</span></div></div>
  <div class="kp"><div class="l">Avg travel radius per rep</div><div class="v">${R.geo?km(R.geo.radCur):"—"} → <span class="${R.geo&&R.geo.radNew<=R.geo.radCur?"up":"dn"}">${R.geo?km(R.geo.radNew):"—"}</span></div></div>
 </div>
 <div class="bgrid">
  ${box('APPROVE NOW','a-def',ap.length+' territories',nm(ap),'اعتماد فوري: تحسن واضح وتغيير بسيط على المندوب')}
  ${box('HIRE FIRST','a-build',hi.length+' vacancies',nm(hi),'شواغر جاهزة للتعيين داخل الحدود الجديدة — بدون تكلفة تسليم')}
  ${box('APPROVE WITH HANDOVER','a-grow',ho.length+' territories',nm(ho),'تحتاج خطة تسليم وتسلّم وزيارات مشتركة لدورة واحدة')}
  ${box('KEEP CURRENT','a-split',kc.length+' territories',nm(kc),'الحالي أفضل — لا تغيير')}
  ${rd.length?box('REDEPLOY VIA VACANCY','a-build',rd.length+' positions',nm(rd),'تُنفذ فقط عند وجود شاغر'):''}
  ${box('OPTIONAL','a-main',op.length+' territories',nm(op),'أثر محدود — اختياري')}
 </div>
 <div class="steps"><b>Recommended path:</b> <ol>
  <li><b>Wave 1 (this cycle):</b> approve ${ap.length} low-disruption territories and hire into ${hi.length} vacancies — ${pc((ap.length+hi.length)/T.length)} of the line, with no rep losing much business.</li>
  <li><b>Wave 2 (next cycle):</b> ${ho.length} territories with a handover plan — DM-led joint visits on the micro-bricks that move.</li>
  <li><b>Leave unchanged:</b> ${kc.length} territories where today's structure is better${rd.length?`; execute ${rd.length} relocation(s) only through attrition`:''}.</li>
  ${R.geo&&R.geo.heavy&&R.geo.heavy.length?`<li><b>Heavy single bricks:</b> ${R.geo.heavy.map(x=>x.replace(LINE+' ','')).join(', ')} carry more than 1.3 reps of work on one brick — candidates for a shared second rep when headcount allows.</li>`:''}<li><b>Track:</b> workload index and geo share per rep after 2 cycles; Zeta share vs line share (${pc1(ns)}) per territory.</li></ol>
  <div dir="rtl" class="vdar">المسار المقترح: موجة أولى (هذه الدورة) لاعتماد ${ap.length} منطقة وتعيين ${hi.length} شاغر، موجة ثانية لـ ${ho.length} منطقة مع خطة تسليم، وترك ${kc.length} منطقة كما هي، ثم متابعة مؤشر عبء العمل ونصيب السوق بعد دورتين.</div></div>`}

let VIEW='table',CMODE='prop',MVB=null,MREG='',MSEL=null;
const PAL=i=>`hsl(${(i*137.508)%360},${62+(i%3)*8}%,${48+(i%4)*6}%)`;
function mapModel(){const T=cur(),ns=natSh(T),pos=[...T].sort((a,b)=>a.pos.localeCompare(b.pos)),col={};pos.forEach((t,i)=>col[t.pos]=PAL(i));
 const prop={};T.forEach((t,ti)=>t.bl.forEach(b=>{(prop[b[0]]=prop[b[0]]||[]).push({t,part:b[1]})}));Object.values(prop).forEach(a=>a.sort((x,y)=>y.part-x.part));
 const today={};Object.entries(D.CUR||{}).forEach(([k,rows])=>{if(!k.startsWith(LINE+'|'))return;const p=k.slice(LINE.length+1);rows.forEach(([b,sh,mic])=>{(today[b]=today[b]||[]).push({pos:p,n:mic.length})})});Object.values(today).forEach(a=>a.sort((x,y)=>y.n-x.n));
 const dec={};T.forEach(t=>dec[t.name]=decide(t,ns));return {T,col,prop,today,dec}}
const DCOL={'APPROVE NOW':'#16a34a','HIRE FIRST':'#f59e0b','APPROVE WITH HANDOVER':'#3b82f6','KEEP CURRENT':'#dc2626','REDEPLOY':'#a855f7','OPTIONAL — LOW IMPACT':'#94a3b8'};
function brickInfo(M,b){const p=M.prop[b]||[],td=M.today[b]||[],pt=p[0]&&p[0].t,tp=td[0]&&td[0].pos;
 let fill='#e2e8f0',hatch=false;
 if(CMODE==='prop'){if(pt)fill=M.col[pt.pos];hatch=p.length>1}
 else if(CMODE==='today'){if(tp)fill=M.col[tp]||'#94a3b8';hatch=td.length>1}
 else if(CMODE==='chg'){if(pt){fill=pt.vac?'#f59e0b':(td.some(x=>x.pos===pt.pos)?(td.length>1&&tp!==pt.pos?'#86efac':'#16a34a'):'#dc2626')}}
 else {if(pt)fill=DCOL[M.dec[pt.name].d]||'#94a3b8';hatch=p.length>1}
 return {p,td,pt,tp,fill,hatch}}
function drawMap(){if(VIEW!=='map')return;const M=mapModel(),G=D.GEO||{},g=$('mg'),h=$('mh');if(!G||!Object.keys(G).length){$('mleg').textContent='Brick boundaries not available.';return}
 const bricks=Object.keys(G),R=D.R[LINE+'|'+SCK()];const rgOf={};D.B=D.B||null;cur().forEach(t=>t.bl.forEach(b=>rgOf[b[0]]=t.region));
 let html='',hh='';bricks.forEach(b=>{const x=brickInfo(M,b),sel=MSEL&&x.pt&&x.pt.name===MSEL;const dim=(MREG&&rgOf[b]!==MREG)?' dim':'';
  const dim2=(MSEL&&!sel)?' dim':'';html+=`<path class="bk${dim||dim2}${sel?' sel':''}" data-b="${b}" d="${G[b][0]}" fill="${x.fill}"/>`;if(x.hatch)hh+=`<path class="hx" d="${G[b][0]}"/>`});
 g.innerHTML=html;h.innerHTML=hh+(MSEL?bricks.filter(b=>{const x=M.prop[b];return x&&x.some(y=>y.t.name===MSEL)}).map(b=>`<path class="selo" d="${G[b][0]}"/>`).join(''):'');
 if(!MVB)fitMap(MREG);
 // legend
 let leg='';
 if(CMODE==='chg')leg=[['#16a34a','Stays with the same rep'],['#86efac','Stays (rep held part of it today)'],['#dc2626','Moves to another rep'],['#f59e0b','Goes to a vacant position']].map(([c,l])=>`<span><i style="background:${c}"></i>${l} (${bricks.filter(b=>brickInfo(M,b).fill===c).length})</span>`).join('');
 else if(CMODE==='dec')leg=Object.entries(DCOL).map(([k,c])=>`<span><i style="background:${c}"></i>${k} (${bricks.filter(b=>brickInfo(M,b).fill===c).length} bricks)</span>`).join('');
 else leg=`<span>Colour = position (same colour in Today and Proposed, so you can see each rep's area move). <i class="hxl"></i> hatched = brick split between reps.</span>`;
 $('mleg').innerHTML=leg+(MSEL?` <button class="btn" id="tdl-mclr">Clear selection: ${MSEL}</button>`:'');
 const c=$('mclr');if(c)c.onclick=()=>{MSEL=null;drawMap()};
 $('msrc').textContent='Boundaries: '+(D.GEO_SRC||'')+' · line market and positions: selected line & filters.';}
function fitMap(reg){const G=D.GEO;let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const rgOf={};cur().forEach(t=>t.bl.forEach(b=>rgOf[b[0]]=t.region));
 Object.keys(G).forEach(b=>{if(reg&&rgOf[b]!==reg)return;const bb=G[b][1];x0=Math.min(x0,bb[0]);y0=Math.min(y0,bb[1]);x1=Math.max(x1,bb[2]);y1=Math.max(y1,bb[3])});
 const svg=$('map'),bw=svg.clientWidth||900,bh=svg.clientHeight||560;let w=(x1-x0)*1.08,h=(y1-y0)*1.08;if(w/h<bw/bh)w=h*bw/bh;else h=w*bh/bw;MVB=[(x0+x1)/2-w/2,(y0+y1)/2-h/2,w,h];svg.setAttribute('viewBox',MVB.join(' '))}
function mzoom(f,cx,cy){const[x,y,w,h]=MVB;cx=cx??x+w/2;cy=cy??y+h/2;MVB=[cx-(cx-x)*f,cy-(cy-y)*f,w*f,h*f];$('map').setAttribute('viewBox',MVB.join(' '))}
function initMap(){const svg=$('map');
 $('zin').onclick=()=>mzoom(.6);$('zout').onclick=()=>mzoom(1.6);$('zfit').onclick=()=>{fitMap(MREG)};
 svg.addEventListener('wheel',e=>{e.preventDefault();const r=svg.getBoundingClientRect();mzoom(e.deltaY<0?.8:1.25,MVB[0]+(e.clientX-r.left)/r.width*MVB[2],MVB[1]+(e.clientY-r.top)/r.height*MVB[3])},{passive:false});
 let drag=null,moved=0;svg.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];moved=0});
 svg.addEventListener('pointermove',e=>{const r=svg.getBoundingClientRect();if(drag){const dx=e.clientX-drag[0],dy=e.clientY-drag[1];moved+=Math.abs(dx)+Math.abs(dy);drag=[e.clientX,e.clientY];MVB[0]-=dx/r.width*MVB[2];MVB[1]-=dy/r.height*MVB[3];svg.setAttribute('viewBox',MVB.join(' '));return}
  const p=e.target.closest('path.bk');const tip=$('mtip');if(!p){tip.innerHTML='';return}const M=mapModel(),b=p.dataset.b,x=brickInfo(M,b),G=D.GEO[b];
  tip.innerHTML=`<b>${b}</b> · ${G[2]} · ${G[3]} micro-bricks<br>Proposed: ${x.p.map(y=>`${y.t.name} — ${y.t.rep}${y.part<1?' ('+pc(y.part)+')':''}`).join('; ')||'—'}<br>Today: ${x.td.map(y=>`${y.pos} (${y.n} micro)`).join('; ')||'—'}${x.pt?`<br>Decision: ${M.dec[x.pt.name].d}`:''}`});
 svg.addEventListener('pointerleave',()=>{$('mtip').innerHTML='';drag=null});
 svg.addEventListener('pointerup',e=>{const was=moved;drag=null;if(was>6)return;const p=e.target.closest('path.bk');if(!p)return;const M=mapModel(),x=brickInfo(M,p.dataset.b);if(!x.pt)return;MSEL=x.pt.name;drawMap();open(D.T.indexOf(x.pt))});
 $('rgc').innerHTML=['','ALEXANDRIA','CAIRO','CANAL','DELTA','GUIZA','UPPER EGYPT'].map(r=>`<button class="btn" data-r="${r}">${r||'All Egypt'}</button>`).join('');
 root.querySelectorAll('#tdl-rgc button').forEach(b=>b.onclick=()=>{MREG=b.dataset.r;root.querySelectorAll('#tdl-rgc button').forEach(x=>x.classList.toggle('on',x===b));fitMap(MREG);drawMap()});
 root.querySelectorAll('#tdl-fV button').forEach(b=>b.onclick=()=>{VIEW=b.dataset.v;setView()});
 root.querySelectorAll('#tdl-fC button').forEach(b=>b.onclick=()=>{CMODE=b.dataset.v;root.querySelectorAll('#tdl-fC button').forEach(x=>x.classList.toggle('on',x===b));drawMap()});
 root.querySelector('#tdl-fC button[data-v="prop"]').classList.add('on');root.querySelector('#tdl-rgc button').classList.add('on')}
function setView(){root.querySelectorAll('#tdl-fV button').forEach(x=>x.classList.toggle('on',x.dataset.v===VIEW));$('mapwrap').style.display=VIEW==='map'?'block':'none';$('tablewrap').style.display=VIEW==='table'?'block':'none';$('structwrap').style.display=VIEW==='struct'?'block':'none';if(VIEW==='map'){MVB=null;drawMap()}if(VIEW==='struct')drawStruct()}
/* ---- Structure view (2026-12-09): logical employee structure Rep 01..N per line ----
   Visits / call rate use the DIAB Promo Grid (List Intelligence): HCP list, PM visits per cycle,
   AM visits 40 on 8 HCOs; capacity = call rate x 20 PM / x 22 AM working days (List Intel standard). */
const GRID={'DIAB-I':{hcp:70,hco:8,pm:160},'DIAB-II':{hcp:75,hco:8,pm:166},'DIAB-III':{hcp:75,hco:8,pm:160},'DIAB-IV':{hcp:75,hco:8,pm:160}},AMV=40,WDPM=20,WDAM=22;
const REGO=['CAIRO','GUIZA','ALEXANDRIA','DELTA','CANAL','UPPER EGYPT'];
let SOPEN=new Set(),SREG='',SQ='';
function structModel(){const T=cur(),g=GRID[LINE],fPM=g.pm/g.hcp,fAM=AMV/g.hco,crPM=g.pm/WDPM,crAM=AMV/WDAM;
 /* logical DM: a DM's home region = where most of their proposed reps sit; a rep outside its DM's home region moves to the home-region DM with most reps */
 const cnt={};T.forEach(t=>{(cnt[t.dm]=cnt[t.dm]||{})[t.region]=((cnt[t.dm]||{})[t.region]||0)+1});
 const home={};Object.entries(cnt).forEach(([d,o])=>home[d]=Object.entries(o).sort((a,b)=>b[1]-a[1])[0][0]);
 const regDM={};REGO.forEach(r=>{const c=Object.entries(cnt).filter(([d])=>home[d]===r).sort((a,b)=>(b[1][r]||0)-(a[1][r]||0));regDM[r]=c.length?c[0][0]:null});
 const ms=T.map(t=>t.M).sort((a,b)=>b-a),q1=ms[Math.floor(ms.length/3)]||0,q2=ms[Math.floor(2*ms.length/3)]||0;
 const rs=T.map(t=>{const dmNew=home[t.dm]===t.region?t.dm:(regDM[t.region]||t.dm);
  const pmV=t.h*fPM,amV=t.c*fAM,cr=pmV/WDPM,ca=amV/WDAM;
  let st,sc;if(t.vac){st='Hire';sc='a-build'}else if(t.idx>1.3){st='Heavy territory';sc='a-split'}else if(cr>crPM*1.1){st='Over capacity';sc='a-split'}else if(cr<crPM*0.8){st='Spare capacity';sc='a-grow'}else{st='On standard';sc='a-def'}
  return {t,dmNew,dmMoved:dmNew!==t.dm,tier:t.M>=q1?'A':t.M>=q2?'B':'C',pmV,amV,cr,ca,add:Math.max(0,g.hcp-t.h),st,sc}});
 rs.sort((a,b)=>REGO.indexOf(a.t.region)-REGO.indexOf(b.t.region)||String(a.dmNew).localeCompare(String(b.dmNew))||b.t.M-a.t.M);
 rs.forEach((r,i)=>r.code=LINE+'-R'+String(i+1).padStart(2,'0'));
 const bk={};rs.forEach(r=>r.t.bl.forEach(b=>(bk[b[0]]=bk[b[0]]||[]).push([r.code,b[1]])));
 return {rs,g,fPM,fAM,crPM,crAM,bk}}
function drawStruct(){if(VIEW!=='struct')return;const S=structModel(),{rs,g,crPM,crAM}=S,box=$('structwrap');const ar=x=>`<span class="hint" data-ar="${x}">ⓘ</span>`;
 const vis=rs.filter(r=>(!SREG||r.t.region===SREG)&&(!SQ||(r.code+' '+r.t.rep+' '+r.t.pos+' '+r.dmNew+' '+r.t.bl.map(b=>b[0]+' '+(D.MB[b[0]]||[]).join(' ')).join(' ')).toLowerCase().includes(SQ)));
 const dms=new Set(rs.map(r=>r.dmNew)),span=rs.length/dms.size,over=rs.filter(r=>r.st==='Over capacity'||r.st==='Heavy territory').length,spare=rs.filter(r=>r.st==='Spare capacity').length,addT=rs.reduce((s,r)=>s+(r.t.vac?0:r.add),0),TM=sum(rs.map(r=>r.t),'M'),TZ=sum(rs.map(r=>r.t),'Z');
 const kp=[['Medical reps',rs.length,`${rs.filter(r=>r.t.vac).length} to hire · ${LINE} · ${{'1':'keep per region','v':'move vacancies only','0':'rebalance all'}[LK]}`],
  ['DM teams',dms.size,`average ${f1(span)} reps per DM · ${[...dms].filter(d=>rs.filter(r=>r.dmNew===d).length>10).length} team(s) above 10`],
  ['Potential (line market)',Mf(TM),`${BRN[LINE]} ${Mf(TZ)} · penetration ${pc1(TZ/TM)}`],
  ['Standard call rate',f1(crPM)+' PM · '+f1(crAM)+' AM',`Promo Grid: ${g.hcp} HCP, ${g.pm} PM visits / ${WDPM} days · ${g.hco} HCO, ${AMV} AM visits / ${WDAM} days`],
  ['Over / spare capacity'+` <span class="hint" data-ar="منطقة ثقيلة = مؤشر الحمل أكبر من 1.3 (سوق كبير على مندوب واحد). فوق الطاقة = قائمة الأطباء تحتاج معدل زيارات أعلى من المعيار بأكثر من 10%. طاقة فائضة = أقل من 80% من المعيار، فيُضاف أطباء للقائمة.">ⓘ</span>`,over+' / '+spare,`heavy (index >1.3) or call rate needed >110% / below 80% of standard`],
  ['HCPs to add to lists',f0(addT),`filled reps below the ${g.hcp}-HCP grid list`]];
 let h=`<div class="brief" style="margin-top:10px"><b>Logical structure — ${LINE}:</b> one row per medical rep (Rep 01…${String(rs.length).padStart(2,'0')}), grouped Region → DM → Rep, built from the proposed territories of the current scenario (${MEASN[MEAS]} · ${SECN[SEC]}). Each rep shows the 148 IQVIA bricks and 702 micro-bricks they cover, potential (line market), penetration (${BRN[LINE]} share), Market Geo Share, customer list and the visits target and call rate that list needs. DMs: a rep stays with today's DM when that DM's team sits in the same region; otherwise the rep moves to that region's DM (marked ↪).
 <div dir="rtl" style="margin-top:6px">الهيكل المنطقي: كل مندوب في صف (مندوب 01، 02 …) مرتب حسب المنطقة ثم مدير المنطقة. لكل مندوب: البريكات (148) والمايكرو بريك (702) التي يغطيها، حجم السوق (الإمكانية)، نسبة الاختراق (حصة منتجنا)، حصة السوق الجغرافية، عدد الأطباء والمستشفيات، وعدد الزيارات المطلوبة ومعدل الزيارات اليومي حسب الـ Promo Grid. المدير: يبقى المندوب مع مديره الحالي لو فريق المدير في نفس المنطقة، وإلا ينتقل لمدير المنطقة الجديدة (علامة ↪).</div></div>
 <div class="kpis" style="margin-top:10px">${kp.map(k=>`<div class="kpi"><div class="l">${k[0]}</div><div class="v">${k[1]}</div><div class="n">${k[2]}</div></div>`).join('')}</div>
 <div class="ctl" style="margin-top:10px"><select id="tdl-sR"><option value="">All regions</option>${REGO.map(r=>`<option${r===SREG?' selected':''}>${r}</option>`).join('')}</select><input id="tdl-sQ" placeholder="Search rep code, name, DM, brick or micro-brick…" style="min-width:300px" value="${SQ.replace(/"/g,'&quot;')}"><span class="note">${vis.length} reps</span><button class="btn" id="tdl-sX">Expand all</button><button class="btn" id="tdl-sC">Collapse</button><button class="btn" id="tdl-sCSV" style="margin-left:auto">⬇ Structure CSV</button></div>`;
 const HD=`<tr><th class="l">Rep</th><th class="l">Assigned position / person</th><th>Tier ${ar('تصنيف الإمكانية: A = أعلى ثلث في حجم السوق داخل الخط، B = الثلث الأوسط، C = الأقل.')}</th><th>148 bricks</th><th>702 micro</th><th>Potential ${ar('الإمكانية = حجم سوق الخط في بريكات المندوب (حسب القيمة/الوحدات والقناة المختارة).')}</th><th>${BRN[LINE]}</th><th>Penetration ${ar('الاختراق = مبيعات منتجنا ÷ سوق الخط في منطقة المندوب (حصة السوق).')}</th><th>Geo share ${ar('حصة السوق الجغرافية = سوق منطقة المندوب ÷ سوق الخط على مستوى الجمهورية.')}</th><th>HCP list</th><th>HCO list</th><th>HCP to add ${ar('عدد الأطباء الناقصين للوصول لقائمة الـ Promo Grid للخط.')}</th><th>PM visits target ${ar('زيارات الأطباء المطلوبة في الدورة = عدد الأطباء × تكرار الـ Promo Grid (زيارات الجريد ÷ قائمة الجريد).')}</th><th>PM call rate ${ar('معدل الزيارات اليومي المطلوب = زيارات الأطباء ÷ 20 يوم عمل. المعيار = زيارات الجريد ÷ 20.')}</th><th>AM visits target ${ar('زيارات المستشفيات/الحسابات = عدد الـ HCO × 5 (40 زيارة على 8 حسابات).')}</th><th>AM call rate ${ar('زيارات الحسابات ÷ 22 يوم عمل.')}</th><th>Index</th><th class="l">Status</th></tr>`;
 let lastR='',lastD='';
 const body=vis.map(r=>{const t=r.t;let x='';
  if(t.region!==lastR){lastR=t.region;lastD='';const rr=rs.filter(y=>y.t.region===t.region),M=sum(rr.map(y=>y.t),'M'),Z=sum(rr.map(y=>y.t),'Z'),w=rr.reduce((s,y)=>s+y.t.idx,0);
   x+=`<tr class="sreg"><td class="l" colspan="18"><b>${t.region}</b> — ${rr.length} reps (${rr.filter(y=>y.t.vac).length} to hire) · workload ${f1(w)} rep-equivalents · potential ${Mf(M)} · penetration ${pc1(Z/M)} · geo share ${pc1(rr.reduce((s,y)=>s+y.t.geo,0))}</td></tr>`}
  if(r.dmNew!==lastD){lastD=r.dmNew;const n=rs.filter(y=>y.dmNew===r.dmNew).length;x+=`<tr class="sdm"><td class="l" colspan="18">👤 DM: <b>${r.dmNew}</b> — ${n} reps${n>10?' <span class="dn">· span above 10, consider splitting the team</span>':n<5?' <span class="dn">· small team</span>':''}</td></tr>`}
  const op=SOPEN.has(r.code);
  x+=`<tr class="srow" data-c="${r.code}" style="cursor:pointer"><td class="l"><b>${op?'▾':'▸'} ${r.code}</b></td><td class="l">${t.vac?`<span class="dn"><b>VACANT — hire</b></span>`:t.rep}<div class="note">${t.pos}${r.dmMoved?` · ↪ from DM ${t.dm}`:''} · ${t.name}</div></td><td><b>${r.tier}</b></td><td>${t.bl.length}</td><td>${t.nmi}</td><td>${Mf(t.M)}</td><td>${Mf(t.Z)}</td><td>${pc1(t.sh)}</td><td>${pc1(t.geo)}</td><td>${f0(t.h)}</td><td>${f0(t.c)}</td><td class="${r.add>0?'dn':''}">${r.add>0?f0(r.add):'—'}</td><td>${f0(r.pmV)}</td><td class="${r.cr>crPM*1.1?'dn':r.cr<crPM*0.8?'dn':'up'}"><b>${f1(r.cr)}</b></td><td>${f0(r.amV)}</td><td>${f1(r.ca)}</td><td class="${band(t.idx)}">${f2(t.idx)}</td><td class="l"><span class="chip ${r.sc}">${r.st}</span></td></tr>`;
  if(op){x+=`<tr class="sdet"><td colspan="18" style="background:#f8fafc;padding:8px 12px"><table style="width:100%"><thead><tr><th class="l">148 brick</th><th class="l">IQVIA territory today</th><th>Share of brick</th><th>Market</th><th>HCP</th><th class="l">702 micro-bricks</th><th class="l">Shared with</th></tr></thead><tbody>${t.bl.map(b=>{const mi=D.MB[b[0]]||[],sh=(S.bk[b[0]]||[]).filter(y=>y[0]!==r.code);return `<tr><td class="l"><b>${b[0]}</b></td><td class="l">${b[2]||'—'}</td><td>${b[1]<1?pc(b[1]):'100%'}</td><td>${Mf(b[4])}</td><td>${f0(b[5])}</td><td class="l" style="white-space:normal">${mi.length} — ${mi.join(' · ')}</td><td class="l">${sh.length?sh.map(y=>y[0]+' ('+pc(y[1])+')').join(', '):'—'}</td></tr>`}).join('')}</tbody></table>
   <div class="note" style="margin-top:6px">Visits target = ${f0(t.h)} HCP × ${f2(S.fPM)} (grid ${g.pm} ÷ ${g.hcp}) = <b>${f0(r.pmV)}</b> PM visits → <b>${f1(r.cr)}</b>/day vs standard ${f1(crPM)} · ${f0(t.c)} HCO × ${f1(S.fAM)} = ${f0(r.amV)} AM visits → ${f1(r.ca)}/day vs ${f1(crAM)}. Today this position: index ${f2(t.curIdx)}, HCP ${f0((t.cur||{}).h)}, geo share ${pc1((t.cur||{}).geo||0)}; ${pc(t.keepOld)} of the business stays with the same rep.</div></td></tr>`}
  return x}).join('');
 h+=`<div class="tbl" style="margin-top:8px"><table class="stbl"><thead>${HD}</thead><tbody>${body}</tbody></table></div>
 <div class="note" style="margin-top:6px">Planning view only — not for incentives, targets or payout. Customer counts are CRM lists allocated to bricks (decimals where a rep's list spans bricks). Call rate is what the list needs at Promo Grid frequency, not today's actual CRM call rate.</div>`;
 box.innerHTML=h;
 $('sR').onchange=e=>{SREG=e.target.value;drawStruct()};const qi=$('sQ');qi.oninput=e=>{SQ=e.target.value.trim().toLowerCase();const p=qi.selectionStart;drawStruct();const n=$('sQ');n.focus();n.setSelectionRange(p,p)};
 $('sX').onclick=()=>{vis.forEach(r=>SOPEN.add(r.code));drawStruct()};$('sC').onclick=()=>{SOPEN.clear();drawStruct()};
 box.querySelectorAll('tr.srow').forEach(tr=>tr.onclick=()=>{const c=tr.dataset.c;SOPEN.has(c)?SOPEN.delete(c):SOPEN.add(c);drawStruct()});
 $('sCSV').onclick=()=>{const out=[['Rep code','Line','Region','DM (proposed)','DM today','Position','Person','Proposed territory','Tier','148 bricks (n)','148 bricks (share)','702 micro-bricks (n)','702 micro-bricks','Potential','Zeta sales','Penetration','Geo share','HCP list','HCO list','HCP to add','PM visits target','PM call rate','AM visits target','AM call rate','Index proposed','Index today','Business kept','Status']];
  rs.forEach(r=>{const t=r.t;out.push([r.code,LINE,t.region,r.dmNew,t.dm,t.pos,t.vac?'VACANT':t.rep,t.name,r.tier,t.bl.length,t.bl.map(b=>b[0]+(b[1]<1?' ('+pc(b[1])+')':'')).join('; '),t.nmi,t.bl.map(b=>(D.MB[b[0]]||[]).join('; ')).join('; '),Math.round(t.M),Math.round(t.Z),(t.sh*100).toFixed(1)+'%',(t.geo*100).toFixed(2)+'%',f0(t.h),f0(t.c),f0(r.add),f0(r.pmV),f1(r.cr),f0(r.amV),f1(r.ca),f2(t.idx),f2(t.curIdx),pc(t.keepOld),r.st])});
  const csv=out.map(a=>a.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+csv],{type:'text/csv'}));a.download=`${LINE}_Logical_Structure_${MEAS}_${SEC}_${LK}.csv`;a.click()}}


function hav(a,b){const R=6371,t=x=>x*Math.PI/180,dl=t(b[0]-a[0]),dn=t(b[1]-a[1]);const h=Math.sin(dl/2)**2+Math.cos(t(a[0]))*Math.cos(t(b[0]))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
function geoStats(items){/* items: [brick, fraction, weight]; projected units ~ degrees latitude (111.32 km) */const G=D.GEO||{};const pts=items.filter(x=>G[x[0]]);if(!pts.length)return null;
 const area=pts.reduce((s,x)=>s+G[x[0]][4]*x[1],0),W=pts.reduce((s,x)=>s+(x[2]||1),0);
 const c=[pts.reduce((s,x)=>s+G[x[0]][5]*(x[2]||1),0)/W,pts.reduce((s,x)=>s+G[x[0]][6]*(x[2]||1),0)/W];
 let a=[1e9,1e9,-1e9,-1e9];pts.forEach(x=>{const bb=G[x[0]][1];a=[Math.min(a[0],bb[0]),Math.min(a[1],bb[1]),Math.max(a[2],bb[2]),Math.max(a[3],bb[3])]});
 const span=Math.hypot(a[2]-a[0],a[3]-a[1])*111.32;
 const avg=pts.reduce((s,x)=>{const r=Math.sqrt(G[x[0]][4]*x[1]/Math.PI)*0.67;return s+(hav(c,[G[x[0]][5],G[x[0]][6]])+r)*(x[2]||1)},0)/W;return {area,span,avg,n:pts.length}}
function terrGeo(r){const G=D.GEO||{},cb=(D.CUR||{})[r.line+'|'+r.pos]||[];
 const BM={};cur().forEach(t=>t.bl.forEach(x=>{if(x[1]>0)BM[x[0]]=x[4]/x[1]}));const today=cb.map(([b,sh,mic])=>{const f=Math.min(1,mic.length/Math.max(1,(D.MB[b]||[]).length));return [b,f,Math.max(1e-3,(BM[b]||0)*f)]});
 const prop=r.bl.map(b=>[b[0],b[1],Math.max(1e-3,b[4])]);return {today,prop,ts:geoStats(today),ps:geoStats(prop)}}
function km(n){return n==null?'—':(n>=100?Math.round(n).toLocaleString('en-US'):n.toFixed(1))+' km'}
function miniMap(r){const G=D.GEO||{};if(!Object.keys(G).length)return '';const x=terrGeo(r);const tb=new Set(x.today.map(t=>t[0])),pb=new Set(x.prop.map(t=>t[0]));
 const all=[...new Set([...tb,...pb])].filter(b=>G[b]);if(!all.length)return '';
 let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;all.forEach(b=>{const bb=G[b][1];x0=Math.min(x0,bb[0]);y0=Math.min(y0,bb[1]);x1=Math.max(x1,bb[2]);y1=Math.max(y1,bb[3])});
 let w=(x1-x0)*1.25,h=(y1-y0)*1.25;const ar=1.6;if(w/h<ar)w=h*ar;else h=w/ar;const vb=[(x0+x1)/2-w/2,(y0+y1)/2-h/2,w,h];
 const near=Object.keys(G).filter(b=>{const bb=G[b][1];return bb[2]>vb[0]&&bb[0]<vb[0]+vb[2]&&bb[3]>vb[1]&&bb[1]<vb[1]+vb[3]});
 const fill=b=>tb.has(b)&&pb.has(b)?'#16a34a':pb.has(b)?'#2563eb':tb.has(b)?'#dc2626':'#e2e8f0';
 const paths=near.map(b=>`<path d="${G[b][0]}" fill="${fill(b)}" fill-opacity="${tb.has(b)||pb.has(b)?.75:.6}" stroke="#fff" stroke-width=".8" vector-effect="non-scaling-stroke"><title>${b}${pb.has(b)?' · proposed':''}${tb.has(b)?' · today':''}</title></path>`).join('');
 const ol=[...pb].filter(b=>G[b]).map(b=>`<path d="${G[b][0]}" fill="none" stroke="#0f172a" stroke-width="1.6" vector-effect="non-scaling-stroke"/>`).join('');
 const lab=all.map(b=>{const bb=G[b][1];return `<text x="${(bb[0]+bb[2])/2}" y="${(bb[1]+bb[3])/2}" font-size="${Math.max(w,h)/48}" text-anchor="middle" fill="#0f172a" style="paint-order:stroke;stroke:#fff;stroke-width:${Math.max(w,h)/300}">${b.replace(/^BRICK(\d) /,'B$1 ')}</text>`}).join('');
 const T=x.ts,P=x.ps,dl=(a,b,lower)=>a&&b?`<span class="${(lower?b.avg<=a.avg:true)?'up':'dn'}"></span>`:'';
 const row=(l,a,b,f,ar)=>`<tr><td class="l">${l} <span class="hint" data-ar="${ar}">ⓘ</span></td><td>${a?f(a):'—'}</td><td><b>${b?f(b):'—'}</b></td><td class="${a&&b?(f===fA?'':((b[f===fS?'span':'avg'])<=(a[f===fS?'span':'avg'])?'up':'dn')):''}">${a&&b?(f===fA?`${b.area>=a.area?'+':''}${Math.round(b.area-a.area).toLocaleString('en-US')} km²`:`${(b[f===fS?'span':'avg']-a[f===fS?'span':'avg'])>=0?'+':''}${km(b[f===fS?'span':'avg']-a[f===fS?'span':'avg'])}`):''}</td></tr>`;
 const fA=s=>Math.round(s.area).toLocaleString('en-US')+' km²',fS=s=>km(s.span),fV=s=>km(s.avg);
 return `<h2 style="margin-top:14px;display:flex;align-items:center;gap:10px">Map — today vs proposed <span class="hint" data-ar="خريطة المنطقة: الأخضر = بريك يبقى مع نفس المندوب، الأزرق = بريك جديد في المقترح، الأحمر = بريك يخرج منه، والخط الأسود = حدود المنطقة المقترحة. المساحة بالكيلومتر المربع، والامتداد = الامتداد = المسافة القطرية للمنطقة، ونصف قطر السفر = متوسط المسافة من مركز المنطقة للعملاء (مرجّح بالسوق) كمؤشر على مسافات السفر.">ⓘ</span><button class="btn" id="tdl-bigmap" style="margin-left:auto">Show on big map</button></h2>
 <div class="minimap"><svg viewBox="${vb.join(' ')}" preserveAspectRatio="xMidYMid meet">${paths}${ol}${lab}</svg></div>
 <div class="mleg"><span><i style="background:#16a34a"></i>Kept</span><span><i style="background:#2563eb"></i>New in proposal</span><span><i style="background:#dc2626"></i>Leaves</span><span><i style="background:#fff;border:2px solid #0f172a"></i>Proposed boundary</span></div>
 <table style="margin-top:8px"><thead><tr><th class="l"></th><th>Today</th><th>Proposed</th><th>Change</th></tr></thead><tbody>
 ${row('Area covered',T,P,fA,'مساحة المنطقة بالكيلومتر المربع (البريك الجزئي يُحسب بنسبة المايكرو بريك).')}
 ${row('Span (corner to corner)',T,P,fS,'المسافة القطرية من أقصى طرف لأقصى طرف في المنطقة — الأقل = منطقة أكثر تماسكًا.')}
 ${row('Typical travel radius',T,P,fV,'متوسط المسافة من مركز المنطقة إلى العملاء داخل البريكات (مرجّح بحجم السوق، ويشمل حجم البريك نفسه) — مؤشر لمسافة السفر اليومية؛ الأقل أفضل.')}
 </tbody></table><div class="note">Straight-line km from brick boundaries and centres (not road km). ${T?T.n:0} bricks today → ${P?P.n:0} proposed.</div>`}
function draw(){tabs.querySelectorAll('.tab').forEach(b=>b.classList.toggle('on',b.dataset.l==LINE));
 root.querySelectorAll('#tdl-fM button').forEach(b=>b.classList.toggle('on',b.dataset.v==MEAS));root.querySelectorAll('#tdl-fS button').forEach(b=>b.classList.toggle('on',b.dataset.v==SEC));root.querySelectorAll('#tdl-fK button').forEach(b=>b.classList.toggle('on',b.dataset.v==LK));root.querySelectorAll('#tdl-fG button').forEach(b=>b.classList.toggle('on',b.dataset.v==MTH));
 const R=D.R[LINE+'|'+SCK()],T=cur(),TM=sum(T,'M'),TZ=sum(T,'Z');scorecard(R);brief(R,T);const KH=kpiHelp(R);
 $('warn').innerHTML=SEC=='PH'?'':`⚠ <b>${SECN[SEC]}</b> basis: Stores sales sit in a few wholesale-hub bricks, so territories follow where distributors are, not where patients and doctors are. Use for comparison; Pharmacies is the recommended basis. <span dir="rtl" style="display:block;margin-top:4px">⚠ مبيعات المخازن متركزة في بريكات قليلة فيها مخازن كبيرة، فالتقسيم هنا يتبع مكان الموزعين وليس مكان المرضى والأطباء. يُستخدم للمقارنة فقط — الأساس المُوصى به هو الصيدليات.</span>`;
 $('warn').style.display=SEC=='PH'?'none':'block';
 $('kpis').innerHTML=[
  ['Positions (kept)'+H('pos'),R.N,`${R.vac} vacant today · 148 bricks · 702 micro-bricks`],
  ['Balance spread (CV)'+KH.cv,pc(R.cvCur)+' → '+pc(R.cvNew),`lower = more even · today ${pc(R.cvCur)}, proposed ${pc(R.cvNew)} (${R.cvNew<0.2?'good':R.cvNew<0.35?'acceptable':'unbalanced'})`],
  ['Territories in 0.8–1.2'+H('band'),R.inBandCur+' → '+R.inBandNew,`of ${R.N}`],
  ['Smallest / largest'+KH.mm,f2(R.minCur)+'–'+f2(R.maxCur),`today (largest = ${f1(R.maxCur/R.minCur)}× smallest) → proposed ${f2(R.minNew)}–${f2(R.maxNew)} (${f1(R.maxNew/R.minNew)}×)`],
  ['Business kept by same rep'+KH.kp,pc(R.keep),`${pc(1-R.keep)} of the market changes rep · ${R.keep>=0.7?'limited change':R.keep>=0.5?'medium change — plan handover':'large change'}`],
  ['Line market MAT'+H('mkt'),Mf(TM),`${BRN[LINE]} ${Mf(TZ)} · share ${pc1(TZ/TM)} · ${SECN[SEC]}`]
 ].map(k=>`<div class="kpi"><div class="l">${k[0]}</div><div class="v">${k[1]}</div><div class="n">${k[2]}</div></div>`).join('');
 const ci=Object.entries(R.curIdx),big=[...ci].sort((a,b)=>b[1]-a[1]).slice(0,2),small=[...ci].sort((a,b)=>a[1]-b[1]).slice(0,2);
 $('story').innerHTML=`<b>Reading — ${LINE} · ${MEASN[MEAS]} · ${SECN[SEC]}:</b> same ${R.N} positions re-cut on the 148 bricks. Today the heaviest territories carry ${big.map(b=>b[0]+' '+f2(b[1])).join(', ')}× a fair share and ${small.map(b=>b[0]+' '+f2(b[1])).join(', ')} carry much less; the proposal brings ${R.inBandNew} of ${R.N} territories inside 0.8–1.2 (today ${R.inBandCur}) while ${pc(R.keep)} of the market stays with today's rep. Positions by region: ${Object.entries(R.regions).map(([k,v])=>k+' '+v).join(' · ')}.${R.split?` ${R.split} large brick(s) shared between two reps.`:''}`;
 $('idxNote').textContent=`Index = 50% share of the line's ${SECN[SEC]} market (${MEASN[MEAS]}) + 50% share of the line's listed HCPs, × number of positions. Band 0.8–1.2 shaded.`;
 const c=Object.values(R.curIdx).sort((a,b)=>b-a),nw=T.map(t=>t.idx).sort((a,b)=>b-a),W=1200,Hh=220,n=Math.max(c.length,nw.length),mx=Math.min(4,Math.max(2.2,...c,...nw)),bw=W/n,y=v=>Hh-Math.min(v,mx)/mx*Hh;
 const bars=(a,col,off)=>a.map((v,i)=>`<rect x="${i*bw+off}" y="${y(v)}" width="${bw/2-1}" height="${Hh-y(v)}" fill="${col}"><title>${f2(v)}</title></rect>`).join('');
 $('chart').innerHTML=`<svg viewBox="0 -10 ${W} ${Hh+30}" width="100%" height="250"><rect x="0" y="${y(1.2)}" width="${W}" height="${y(0.8)-y(1.2)}" fill="#DCFCE7"/><line x1="0" x2="${W}" y1="${y(1)}" y2="${y(1)}" stroke="#15803D" stroke-dasharray="4"/>${bars(c,'#CBD5E1',0)}${bars(nw,'#2a78d6',bw/2)}
 <text x="4" y="${y(1)-4}" font-size="11" fill="#15803D">1.0 fair share</text><rect x="${W-250}" y="${Hh+8}" width="10" height="10" fill="#CBD5E1"/><text x="${W-235}" y="${Hh+17}" font-size="11">Today (sorted)</text><rect x="${W-130}" y="${Hh+8}" width="10" height="10" fill="#2a78d6"/><text x="${W-115}" y="${Hh+17}" font-size="11">Proposed (sorted)</text></svg>`;
 {const rv=T.map(rowVerdict),cnt=k=>rv.filter(x=>x.vd==k).length;$('story').innerHTML+=` <b>Per position:</b> proposed better for ${cnt('Proposed')}, similar ${cnt('Similar')}, current better ${cnt('Current')}, relocations ${cnt('Relocation')}.`}
 $('tT').textContent=`Proposed ${LINE} territories (${R.N}) — ${MEASN[MEAS]} · ${SECN[SEC]}`;render()}
const C=[['name','Proposed territory','l','terr'],['region','Region','l','region'],['rep','Assigned position / rep','l','rep'],['nb','Bricks','','nb'],['nmi','Micro-bricks','','nmi'],['M','Market MAT','','M'],['cgeo','Geo share today','','cgeo'],['geo','Geo share proposed','','geo'],['dgeo','Δ pts','','dgeo'],['sh','Zeta share','','sh'],['bzt','{B} sales today','','bzt'],['bzp','{B} sales proposed','','bzp'],['cct','Contribution today','','cct'],['ccp','Contribution proposed','','ccp'],['dcc','Δ pts','','dcc'],['h','HCP listed','','h'],['c','HCO listed','','c'],['sH','HCP supposed','','sH'],['curIdx','Index today','','curIdx'],['idx','Index proposed','','idx'],['keepOld','Business kept','','keepOld'],['vd','Better','l','vd']];
function rows(){const r=fR.value,s=q.value.trim().toLowerCase();return cur().filter(t=>(!r||t.region==r)&&(!s||(t.name+' '+t.pos+' '+t.rep+' '+t.bl.map(b=>b[0]+' '+b[2]+' '+(D.MB[b[0]]||[]).join(' ')).join(' ')).toLowerCase().includes(s))).sort((a,b)=>{const x=a[sk],y=b[sk];return (typeof x=='string'?x.localeCompare(y):(x||0)-(y||0))*sd})}
function prep(rs){const A=cur(),TZp=sum(A,'Z')||1,TZc=A.reduce((s,t)=>s+((t.cur||{}).Z||0),0)||1;rs.forEach(t=>{t.nb=t.bl.length;t.cgeo=(t.cur||{}).geo||0;t.dgeo=(t.geo-t.cgeo)*100;t.bzt=(t.cur||{}).Z||0;t.bzp=t.Z;t.cct=t.bzt/TZc;t.ccp=t.Z/TZp;t.dcc=(t.ccp-t.cct)*100;Object.assign(t,rowVerdict(t))});return rs}
function render(){if(VIEW==='map')drawMap();if(VIEW==='struct')drawStruct();const rs=prep(rows());$('cnt').textContent=rs.length+' territories';
 const t=$('t');
 t.innerHTML=`<thead><tr class="gh"><th class="g1" colspan="3">Territory</th><th class="g2" colspan="7">Geography & market</th><th class="g4" colspan="5">${BRN[LINE]} contribution within Zeta</th><th class="g5" colspan="3">Customers</th><th class="g3" colspan="4">Balance, continuity & verdict</th></tr><tr>`+C.map(c=>`<th class="${c[2]}" data-k="${c[0]}">${c[1].replace('{B}',BRN[LINE])}${H(c[3])}${sk==c[0]?(sd<0?' ▼':' ▲'):''}</th>`).join('')+'</tr></thead><tbody>'+
 rs.map(r=>`<tr data-i="${D.T.indexOf(r)}"><td class="l"><b>${r.name}</b><div class="note">${r.bl.slice(0,3).map(b=>b[0]).join(' · ')}${r.bl.length>3?' …':''}</div></td><td class="l">${r.region}</td><td class="l">${r.vac?`<span class="dn"><b>${r.rep}</b></span>`:r.rep}<div class="note">${r.pos} · DM ${r.dm}</div></td><td>${r.nb}</td><td>${r.nmi}</td><td>${Mf(r.M)}</td><td>${pc1(r.cgeo)}</td><td><b>${pc1(r.geo)}</b></td><td class="${r.dgeo>0?'up':'dn'}">${r.dgeo>0?'+':''}${r.dgeo.toFixed(1)}</td><td>${pc1(r.sh)}</td><td>${Mf(r.bzt)}</td><td><b>${Mf(r.bzp)}</b></td><td>${pc1(r.cct)}</td><td><b>${pc1(r.ccp)}</b></td><td class="${r.dcc>0?'up':r.dcc<0?'dn':''}">${r.dcc>0?'+':''}${r.dcc.toFixed(1)}</td><td>${f0(r.h)}</td><td>${f0(r.c)}</td><td>${f0(r.sH)}</td>
 <td class="${band(r.curIdx)}">${f2(r.curIdx)}</td><td class="${band(r.idx)}"><b>${f2(r.idx)}</b></td><td>${pc(r.keepOld)}</td><td class="l" style="white-space:normal;min-width:260px">${r.vd=='Proposed'?'<span class="chip a-def">Proposed</span>':r.vd=='Current'?'<span class="chip a-split">Current</span>':r.vd=='Relocation'?'<span class="chip a-build">Relocation</span>':'<span class="chip a-main">Similar</span>'}<div class="note">${r.why}</div><div class="note" dir="rtl">${r.whyAr}</div></td></tr>`).join('')+'</tbody>';
 t.querySelectorAll('th[data-k]').forEach(th=>th.onclick=e=>{if(e.target.closest('.hint'))return;const k=th.dataset.k;sd=sk==k?-sd:-1;sk=k;render()});
 t.querySelectorAll('tbody tr').forEach(tr=>tr.onclick=()=>open(+tr.dataset.i))}
fR.onchange=render;q.oninput=render;const dr=$('dr');
function curBlock(r){const cb=(D.CUR||{})[r.line+'|'+r.pos]||[];if(!cb.length)return '';
 const cur=new Set(cb.flatMap(x=>x[2])),nw=new Set(r.bl.flatMap(b=>D.MB[b[0]]||[]));
 const kept=[...cur].filter(m=>nw.has(m)),lost=[...cur].filter(m=>!nw.has(m)),gain=[...nw].filter(m=>!cur.has(m));
 const chip=(m,c)=>`<span class="mb" style="${c=='k'?'border-color:#86efac;background:#f0fdf4':c=='l'?'border-color:#fca5a5;background:#fef2f2;text-decoration:line-through':'border-color:#93c5fd;background:#eff6ff'}">${m}</span>`;
 const rows=cb.map(([b,sh,mic,oth])=>{const shared=oth.length>0;const full=(D.MB[b]||[]).length;
  const who=oth.map(o=>`<div class="note">${o[0]} · ${o[1]}${o[3].length?` — <b>same micro-bricks:</b> ${o[3].join(', ')}`:` — other micro-bricks (${o[4]})`}</div>`).join('');
  return `<tr><td class="l"><b>${b}</b><div class="note">${mic.length} of ${full} micro-bricks · responsibility ${pc(sh)}</div></td><td class="l">${shared?'<span class="chip a-build">Shared</span>':'<span class="chip a-def">Sole</span>'}${who}</td></tr><tr><td colspan="2" class="l"><div class="mbs">${mic.map(m=>chip(m,nw.has(m)?'k':'l')).join('')}</div></td></tr>`}).join('');
 return `<h2 style="margin-top:14px">Today — ${r.pos}: ${cb.length} bricks, ${cur.size} micro-bricks <span class="hint" data-ar="الوضع الحالي لنفس الوظيفة: البريكات والمايكرو بريك المسؤول عنها اليوم من الهيكل التنظيمي. مشترك = نفس البريك عليه مندوب آخر من نفس الخط (مع توضيح هل يتقاسمون نفس المايكرو بريك أم مايكرو بريك مختلفة). الأخضر = يبقى معه، الأحمر المشطوب = يخرج منه.">ⓘ</span></h2>
 <div class="minis" style="grid-template-columns:repeat(3,1fr)"><div class="mini"><div class="l">Micro-bricks kept</div><div class="v up">${kept.length}</div></div><div class="mini"><div class="l">Micro-bricks lost</div><div class="v dn">${lost.length}</div></div><div class="mini"><div class="l">Micro-bricks gained</div><div class="v" style="color:#1d4ed8">${gain.length}</div></div></div>
 <table><thead><tr><th class="l">148 brick today</th><th class="l">Shared with (same line)</th></tr></thead><tbody>${rows}</tbody></table>
 ${gain.length?`<div class="note" style="margin-top:8px"><b>Gained in the proposal:</b></div><div class="mbs">${gain.map(m=>chip(m,'g')).join('')}</div>`:''}
 <div class="note" style="margin-top:6px">Green = stays · red struck = leaves · blue = new.</div>`}
function open(i){const r=D.T[i];
 dr.innerHTML=`<button class="x" onclick="this.closest('.drawer').classList.remove('open')">×</button><h1>${r.name}</h1><div class="sub">${r.region} · ${r.line} · ${BRN[r.line]} · ${MEASN[MEAS]} · ${SECN[SEC]}</div>
 <div class="minis"><div class="mini"><div class="l">Assigned</div><div class="v" style="font-size:13px">${r.rep}</div><div class="note">${r.pos}</div></div>
 <div class="mini"><div class="l">Index ${H('idx')}</div><div class="v">${f2(r.curIdx)} → ${f2(r.idx)}</div><div class="note">today → proposed</div></div>
 <div class="mini"><div class="l">Market / share ${H('sh')}</div><div class="v">${Mf(r.M)}</div><div class="note">${pc1(r.sh)} share</div></div>
 <div class="mini"><div class="l">Business kept ${H('keepOld')}</div><div class="v">${pc(r.keepOld)}</div><div class="note">of his current territory market stays with him</div></div></div>
 ${(()=>{const ns=natSh(cur()),x=decide(r,ns);return `<div class="dbox"><div class="bh"><span class="chip ${x.cls}" style="font-size:13px;padding:5px 12px">${x.d}</span><b>Decision for this territory</b></div><ul>${x.why.map(w=>`<li>${w}</li>`).join('')}</ul><div class="note"><b>Action:</b> ${x.act.join(' · ')}</div><div class="note" dir="rtl" style="margin-top:4px">${x.ar.join(' · ')}</div></div>`})()}
 ${miniMap(r)}
 <h2 style="margin-top:14px">Current vs proposed — ${r.pos}</h2><table><thead><tr><th class="l"></th><th>Current</th><th>Proposed</th></tr></thead><tbody>
 <tr><td class="l">Geo share of line market ${H('geo')}</td><td>${pc1((r.cur||{}).geo||0)}</td><td><b>${pc1(r.geo)}</b></td></tr>
 <tr><td class="l">Market</td><td>${Mf((r.cur||{}).M||0)}</td><td>${Mf(r.M)}</td></tr>
 <tr><td class="l">Zeta share</td><td>${pc1(((r.cur||{}).Z||0)/((r.cur||{}).M||1))}</td><td>${pc1(r.sh)}</td></tr>
 <tr><td class="l">Workload index</td><td>${f2(r.curIdx)}</td><td><b>${f2(r.idx)}</b></td></tr>
 <tr><td class="l">HCP / HCO listed</td><td>${f0((r.cur||{}).h)} / ${f0((r.cur||{}).c)}</td><td>${f0(r.h)} / ${f0(r.c)}</td></tr>
 <tr><td class="l">Bricks (shared)</td><td>${(r.cur||{}).nb||0} (${(r.cur||{}).nbShared||0})</td><td>${r.bl.length} (${r.bl.filter(b=>b[1]<1).length})</td></tr>
 <tr><td class="l">Governorates</td><td>${(r.cur||{}).ngov||0}</td><td>${r.ngov}</td></tr></tbody></table>
 ${curBlock(r)}
 <h2 style="margin-top:14px">Proposed — bricks (${r.bl.length}) and their micro-bricks (${r.nmi})</h2>
 <table><thead><tr><th class="l">148 brick</th><th>Part</th><th>Market</th><th>HCP</th><th>Index</th><th class="l">Today with</th></tr></thead><tbody>${r.bl.map(b=>`<tr><td class="l"><b>${b[0]}</b><div class="note">${b[2]}</div></td><td>${b[1]<1?pc(b[1]):'100%'}</td><td>${Mf(b[4])}</td><td>${f1(b[5])}</td><td>${f2(b[3])}</td><td class="l ${b[6]==r.pos?'up':'dn'}">${b[6]==r.pos?'same position':b[6]}</td></tr><tr><td colspan="6" class="l"><div class="mbs">${(D.MB[b[0]]||[]).map(m=>`<span class="mb">${m}</span>`).join('')}</div></td></tr>`).join('')}</tbody></table>`;
 dr.classList.add('open');const bm=$('bigmap');if(bm)bm.onclick=()=>{VIEW='map';setView();MSEL=r.name;MREG='';const G=D.GEO;let a=[1e9,1e9,-1e9,-1e9];r.bl.forEach(b=>{const bb=(G[b[0]]||[])[1];if(bb){a[0]=Math.min(a[0],bb[0]);a[1]=Math.min(a[1],bb[1]);a[2]=Math.max(a[2],bb[2]);a[3]=Math.max(a[3],bb[3])}});const svg=$('map'),bw=svg.clientWidth||900,bh=svg.clientHeight||560;let w=(a[2]-a[0])*2.2,h=(a[3]-a[1])*2.2;if(w/h<bw/bh)w=h*bw/bh;else h=w*bh/bw;MVB=[(a[0]+a[2])/2-w/2,(a[1]+a[3])/2-h/2,w,h];svg.setAttribute('viewBox',MVB.join(' '));drawMap();dr.classList.remove('open');$('mapwrap').scrollIntoView({behavior:'smooth',block:'center'})}}
$('xt').onclick=()=>{const rs=prep(rows()),B=BRN[LINE],out=[['Line','Measure','Sector','Headcount mode','Proposed territory','Region','Position','Rep','DM','Bricks (148)','Micro-bricks (702)','Bricks list','Market MAT','Geo share today','Geo share proposed','Geo Δ pts','Zeta share (penetration)',B+' sales today',B+' sales proposed','Contribution today (within Zeta)','Contribution proposed (within Zeta)','Contribution Δ pts','HCP listed','HCO listed','HCP supposed','Index today','Index proposed','Business kept','Better','Why']];
 rs.forEach(r=>out.push([LINE,MEASN[MEAS],SECN[SEC],{'1':'Keep per region','v':'Move vacancies only','0':'Rebalance all'}[LK],r.name,r.region,r.pos,r.vac?'VACANT':r.rep,r.dm,r.nb,r.nmi,r.bl.map(b=>b[0]+(b[1]<1?' ('+pc(b[1])+')':'')).join('; '),Math.round(r.M),(r.cgeo*100).toFixed(2)+'%',(r.geo*100).toFixed(2)+'%',r.dgeo.toFixed(2),(r.sh*100).toFixed(1)+'%',Math.round(r.bzt),Math.round(r.bzp),(r.cct*100).toFixed(2)+'%',(r.ccp*100).toFixed(2)+'%',r.dcc.toFixed(2),f0(r.h),f0(r.c),f0(r.sH),f2(r.curIdx),f2(r.idx),pc(r.keepOld),r.vd,r.why]));
 const csv=out.map(a=>a.map(v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));a.download=`${LINE}_Proposed_Territories_Table_${MEAS}_${SEC}_${LK}.csv`;a.click()};
$('xl').onclick=()=>{const h=['Line','Measure','Sector','Proposed territory','Region','Position','Rep','DM','148 Brick','Part of brick','IQVIA Territory','Micro-bricks (702)','Brick market (part)','HCP (part)','Index (part)','Brick today with','Territory index today','Territory index proposed','Geo share today','Geo share proposed'];
 const out=[h];rows().forEach(t=>t.bl.forEach(b=>out.push([t.line,MEASN[MEAS],SECN[SEC],t.name,t.region,t.pos,t.rep,t.dm,b[0],b[1],b[2],(D.MB[b[0]]||[]).join(' | '),Math.round(b[4]),b[5],b[3],b[6],t.curIdx,t.idx,((t.cur||{}).geo||0).toFixed(4),t.geo.toFixed(4)])));
 const csv=out.map(a=>a.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+csv],{type:'text/csv'}));a.download=`${LINE}_realignment_${MEAS}_${SEC}.csv`;a.click()};
$('defsAr').innerHTML=[
['البريك (148)','وحدة جغرافية في بيانات IQVIA لمصر؛ كل بريك يضم عدة مايكرو بريك.'],['المايكرو بريك (702)','أصغر وحدة جغرافية (حي/مركز) داخل البريك — تنتقل مع البريك كاملة ولا تتقسم.'],
['HCP','طبيب مسجل في قائمة الـ CRM.'],['HCO','مستشفى أو تعاقد (جهة) مسجلة في قائمة الحسابات.'],['مؤشر عبء العمل','نصيب المنطقة من السوق والأطباء مقارنة بالنصيب العادل؛ 1.0 = عادل، أكبر من 1.2 = عبء زائد، أقل من 0.8 = عبء ناقص.'],
['معامل الاختلاف CV','الانحراف المعياري ÷ المتوسط لمؤشرات المناطق؛ كلما قل كان التوزيع أعدل.'],['نصيب زيتا','مبيعات منتج زيتا ÷ (زيتا + المنافسين المتابَعين في IQVIA) — ليس السوق الكلي.'],
['البزنس المحتفظ به','نسبة سوق المندوب الحالي التي تبقى معه بعد إعادة التقسيم.'],['الوظيفة الشاغرة','وظيفة بدون مندوب حاليًا — يظهر اسمها بالأحمر وتحتاج تعيين.'],
['قيمة / وحدات','القيمة بالجنيه المصري (LC Value) أو عدد العلب (Units) — آخر 12 شهر.'],['Market Geo Share','نصيب المنطقة من سوق الخط على مستوى الجمهورية = سوق المنطقة ÷ سوق الخط القومي. النصيب العادل لكل مندوب = 1 ÷ عدد المندوبين.'],['صيدليات / مخازن','قطاع البيع في IQVIA: الصيدليات (طلب المريض) أو المخازن (التوزيع).']
].map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('');
initMap();setView();draw();

    } catch (e) { console.error('[TerritoryDesign]', e); }
  }
  function destroy() { document.body.classList.remove('tdl-mode'); if (root && root.parentNode) root.parentNode.removeChild(root); root = null; }
  global.TerritoryDesignDashboard = { init: init, destroy: destroy };
})(window);
