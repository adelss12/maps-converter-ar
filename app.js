const $ = s => document.querySelector(s);
const fileInput=$("#fileInput"), chooseBtn=$("#chooseBtn"), dropZone=$("#dropZone");
const placesPanel=$("#placesPanel"), placesList=$("#placesList"), searchInput=$("#searchInput"), filterSelect=$("#filterSelect");
const selectAll=$("#selectAll"), stats=$("#stats"), summary=$("#summary"), exportBtn=$("#exportBtn");
const modal=$("#previewModal"), previewTitle=$("#previewTitle"), previewAddress=$("#previewAddress"), previewCoords=$("#previewCoords");
const previewStatus=$("#previewStatus"), renameInput=$("#renameInput"), mapArea=$("#mapArea"), openApple=$("#openApple"), openGoogle=$("#openGoogle");
const manualRecovery=$("#manualRecovery"), recoveryInput=$("#recoveryInput"), recoveryMessage=$("#recoveryMessage");
const manualPicker=$("#manualPicker"), pickerMapEl=$("#pickerMap"), pickedCoords=$("#pickedCoords"), confirmPicked=$("#confirmPicked");
let leafletPromise=null, pickerMap=null, pickerMarker=null, pendingPicked=null, approximateCenter=null;
let places=[], activeId=null, draftPlace=null;
let convertMode = "g2a"; // "g2a" | "a2g" | "to_hudhud"

const appTitle=$("#appTitle"), appSubtitle=$("#appSubtitle");
const dropTitle=$("#dropTitle"), dropDesc=$("#dropDesc");
const dirGoogleToApple=$("#dirGoogleToApple"), dirAppleToGoogle=$("#dirAppleToGoogle"), dirToHudhud=$("#dirToHudhud");
const pasteLinks=$("#pasteLinks"), parseLinksBtn=$("#parseLinksBtn"), pasteLabel=$("#pasteLabel"), pasteHint=$("#pasteHint");
const expandShortLinksEl=$("#expandShortLinks"), pasteStatus=$("#pasteStatus");

function applyModeUI(){
  const manualText=$("#manualRecovery p"), recoveryInputEl=$("#recoveryInput");

  if(convertMode==="g2a"){
    appTitle.textContent="تحويل مواقع Google إلى خرائط Apple";
    appSubtitle.textContent="حوّل مواقعك المحفوظة في خرائط Google إلى قائمة سهلة الفتح في خرائط Apple";
    dropTitle.textContent="اختر ملف Google Takeout";
    dropDesc.textContent="يدعم ملفات JSON أو GeoJSON";
    fileInput.accept=".json,.geojson,application/json";
    exportBtn.textContent="إنشاء ملف خرائط Apple";
    dirGoogleToApple.classList.add("active");
    dirAppleToGoogle.classList.remove("active");
    dirToHudhud && dirToHudhud.classList.remove("active");
    if(pasteLabel) pasteLabel.textContent="أو الصق روابط Google Maps أو نص المشاركة هنا:";
    if(pasteHint) pasteHint.textContent="يمكنك لصق نص المشاركة كاملًا (الاسم في سطر والرابط في الذي يليه)، أو عدة روابط مباشرة كل رابط بسطر.";
    if(manualText) manualText.textContent="ألصق رابط خرائط Google الكامل. إذا احتوى الرابط على إحداثيات المكان نفسه سيتم استخراجها تلقائيًا. أما إذا احتوى فقط على مركز عرض الخريطة، فلن يعتمد البرنامج الموقع قبل موافقتك.";
    if(recoveryInputEl) recoveryInputEl.placeholder="الصق رابط خرائط Google أو الإحداثيات";
  }else if(convertMode==="a2g"){
    appTitle.textContent="تحويل مواقع Apple Maps إلى خرائط Google";
    appSubtitle.textContent="حوّل مواقعك (من ملف/روابط Apple) إلى ملف JSON بصيغة Takeout";
    dropTitle.textContent="اختر ملف Apple (HTML من هذا الموقع أو JSON/GeoJSON)";
    dropDesc.textContent="يدعم ملف my_apple_maps.html أو JSON/GeoJSON يحتوي إحداثيات";
    fileInput.accept=".html,.htm,.json,.geojson,application/json,text/html";
    exportBtn.textContent="تصدير ملف JSON (Takeout)";
    dirGoogleToApple.classList.remove("active");
    dirAppleToGoogle.classList.add("active");
    dirToHudhud && dirToHudhud.classList.remove("active");
    if(pasteLabel) pasteLabel.textContent="أو الصق روابط Apple Maps أو نص المشاركة هنا:";
    if(pasteHint) pasteHint.textContent="الصق رابط maps.apple.com مباشرة (مع q أو ll)، أو اكتب الاسم في سطر والرابط في الذي يليه.";
    if(manualText) manualText.textContent="ألصق رابط خرائط Apple الكامل أو الإحداثيات مباشرة. إذا احتوى الرابط على إحداثيات المكان نفسه سيتم استخراجها تلقائيًا.";
    if(recoveryInputEl) recoveryInputEl.placeholder="الصق رابط خرائط Apple أو الإحداثيات";
  }else{
    appTitle.textContent="تحويل المواقع إلى خرائط هدهد";
    appSubtitle.textContent="حوّل مواقعك من Google أو Apple إلى قائمة سهلة الفتح في خرائط هدهد";
    dropTitle.textContent="اختر ملف Google Takeout أو Apple";
    dropDesc.textContent="يدعم JSON/GeoJSON وملف my_apple_maps.html";
    fileInput.accept=".json,.geojson,.html,.htm,application/json,text/html";
    exportBtn.textContent="إنشاء ملف خرائط هدهد";
    dirGoogleToApple.classList.remove("active");
    dirAppleToGoogle.classList.remove("active");
    dirToHudhud && dirToHudhud.classList.add("active");
    if(pasteLabel) pasteLabel.textContent="أو الصق روابط Google/Apple/هدهد أو نص المشاركة هنا:";
    if(pasteHint) pasteHint.textContent="الصق رابط Google/Apple أو روابط هدهد (/p/ أو /l/lat,lon أو geohash). للتصدير: عند توفر الإحداثيات + اسم يُنشأ رابط l.hudhud.sa/l/lat,lon?label=...؛ عند غياب الإحداثيات يُستخدم البحث q=....";
    if(manualText) manualText.textContent="ألصق رابط خرائط Google أو Apple أو هدهد، أو الإحداثيات مباشرة بصيغة lat,lon.";
    if(recoveryInputEl) recoveryInputEl.placeholder="الصق رابط خريطة أو lat,lon";
  }
  placesPanel.classList.add("hidden");
  places=[];
  $("#fileName").textContent="لم يتم اختيار ملف بعد";
  if(pasteLinks) pasteLinks.value="";
  if(pasteStatus) pasteStatus.textContent="";
  render();
}

dirGoogleToApple && dirGoogleToApple.addEventListener("click",()=>{convertMode="g2a";applyModeUI();});
dirAppleToGoogle && dirAppleToGoogle.addEventListener("click",()=>{convertMode="a2g";applyModeUI();});
dirToHudhud && dirToHudhud.addEventListener("click",()=>{convertMode="to_hudhud";applyModeUI();});

if(parseLinksBtn){
  parseLinksBtn.addEventListener("click",async()=>{
    const txt = (pasteLinks && pasteLinks.value || "").trim();
    if(!txt){ alert("الصق رابط واحد على الأقل."); return; }
    parseLinksBtn.disabled=true;
    if(pasteStatus) pasteStatus.textContent="جارٍ تحليل الروابط وتوسيع الروابط القصيرة…";
    try{
      const parsed = await parseLinksText(txt);
      if(!parsed.length){ alert("لم أجد روابط صالحة."); return; }
      const startId = places.length;
      const mapped = parsed.map((p,i)=>({...p, id:startId+i}));
      places = places.concat(mapped);
      placesPanel.classList.remove("hidden");
      updateMetrics();
      render();
      const withCoords=parsed.filter(hasCoords).length;
      const searchOnly=parsed.filter(p=>p.source==="query_text").length;
      const bad=parsed.length-withCoords-searchOnly;
      const notes=parsed.filter(p=>p.expansionNote).length;
      const msg=`تمت إضافة ${parsed.length} رابط: ${withCoords} بإحداثيات${searchOnly?`، ${searchOnly} بالبحث بالاسم`:""}${bad?`، ${bad} تحتاج مراجعة`:""}${notes?` — تعذر توسيع ${notes} رابط قصير`:""}.`;
      if(pasteStatus) pasteStatus.textContent=msg;
      if(bad) alert(msg+"\nيمكنك إدخال الإحداثيات من زر «معاينة».");
      pasteLinks.value="";
      placesPanel.scrollIntoView({behavior:"smooth",block:"start"});
    }catch(err){
      if(pasteStatus) pasteStatus.textContent="تعذر تحليل الروابط: "+err.message;
      alert("تعذر تحليل الروابط:\n"+err.message);
    }finally{
      parseLinksBtn.disabled=false;
    }
  });
}

chooseBtn.onclick=()=>fileInput.click();
fileInput.onchange=e=>e.target.files[0]&&loadFile(e.target.files[0]);
["dragenter","dragover"].forEach(ev=>dropZone.addEventListener(ev,e=>{e.preventDefault();dropZone.classList.add("drag")}));
["dragleave","drop"].forEach(ev=>dropZone.addEventListener(ev,e=>{e.preventDefault();dropZone.classList.remove("drag")}));
dropZone.addEventListener("drop",e=>e.dataTransfer.files[0]&&loadFile(e.dataTransfer.files[0]));

function parseAppleMapsUrl(url){
  if(!url) return null;
  try{
    const u=new URL(url);
    const ll = u.searchParams.get("ll");
    if(ll){
      const parts = ll.split(",");
      if(parts.length>=2){
        const lat=Number(parts[0]), lon=Number(parts[1]);
        if(Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180) return {lat,lon};
      }
    }
    const q = u.searchParams.get("q");
    if(q){
      const decoded=decodeURIComponent(q.replace(/\+/g," ")).trim();
      const m=decoded.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
      if(m){
        const lat=Number(m[1]), lon=Number(m[2]);
        if(Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180) return {lat,lon};
      }
    }
  }catch{}
  return null;
}

function parseHudhudUrl(url){
  if(!url) return null;
  try{
    const u=new URL(url);
    const latRaw=u.searchParams.get("lat");
    const lonRaw=u.searchParams.get("lng") || u.searchParams.get("lon");
    if(!latRaw || !lonRaw) return null;
    const lat=Number(latRaw), lon=Number(lonRaw);
    if(Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180) return {lat,lon};
  }catch{}
  return null;
}

const GEOHASH_ALPHABET="0123456789bcdefghjkmnpqrstuvwxyz";

// فك تشفير geohash المحلي المستخدم في روابط l.hudhud.sa/l/<geohash>.
function decodeGeohash(hash){
  const s=String(hash||"").toLowerCase();
  if(!s || !/^[0-9bcdefghjkmnpqrstuvwxyz]+$/.test(s)) return null;
  let latMin=-90, latMax=90, lonMin=-180, lonMax=180, isLon=true;
  for(const ch of s){
    const idx=GEOHASH_ALPHABET.indexOf(ch);
    if(idx<0) return null;
    for(let bit=4;bit>=0;bit--){
      const on=(idx>>bit)&1;
      if(isLon){
        const mid=(lonMin+lonMax)/2;
        if(on) lonMin=mid; else lonMax=mid;
      }else{
        const mid=(latMin+latMax)/2;
        if(on) latMin=mid; else latMax=mid;
      }
      isLon=!isLon;
    }
  }
  return {lat:(latMin+latMax)/2, lon:(lonMin+lonMax)/2};
}

// رابط مكان هدهد الدقيق: https://l.hudhud.sa/p/<place-id>
function parseHudhudPlaceLink(url){
  try{
    const u=new URL(normalizeLink(url));
    const h=u.hostname.toLowerCase().replace(/^www\./,"");
    if(h!=="l.hudhud.sa") return null;
    const m=u.pathname.match(/^\/p\/([A-Za-z0-9]+)\/?$/);
    if(!m) return null;
    return {placeId:m[1], url:`https://l.hudhud.sa/p/${m[1]}`};
  }catch{ return null; }
}

// رابط دبوس هدهد: /l/<geohash> أو /l/<lat>,<lon>
function parseHudhudPinLink(url){
  try{
    const u=new URL(normalizeLink(url));
    const h=u.hostname.toLowerCase().replace(/^www\./,"");
    if(h!=="l.hudhud.sa") return null;
    const m=u.pathname.match(/^\/l\/([^/]+)\/?$/);
    if(!m) return null;
    let raw=m[1];
    try{ raw=decodeURIComponent(raw); }catch{}
    if(isCoordinatePairString(raw)){
      const parts=raw.split(",");
      return coordsFromTextPair(parts[0],parts[1]);
    }
    return decodeGeohash(raw);
  }catch{ return null; }
}

function extractQueryLabel(url){
  return extractSearchQueryFromLink(url);
}


function analyzeCoordinatesFromAnyInput(text){
  if(!text) return {kind:"none"};
  const raw=String(text).trim();

  // 1) Direct coordinates typed by the user = explicit/confirmed.
  let m=raw.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
  if(m){
    const lat=Number(m[1]), lon=Number(m[2]);
    if(Math.abs(lat)<=90&&Math.abs(lon)<=180) return {kind:"confirmed",lat,lon,source:"direct"};
  }

  // 2) Google place coordinates: !3dLAT!4dLON = selected place.
  m=raw.match(/!3d(-?\d{1,2}(?:\.\d+)?)!4d(-?\d{1,3}(?:\.\d+)?)/);
  if(m){
    const lat=Number(m[1]), lon=Number(m[2]);
    if(Math.abs(lat)<=90&&Math.abs(lon)<=180) return {kind:"confirmed",lat,lon,source:"google_place"};
  }

  // 2b) Google also uses !2dLON!3dLAT in place/data links.
  m=raw.match(/!2d(-?\d{1,3}(?:\.\d+)?)!3d(-?\d{1,2}(?:\.\d+)?)/);
  if(m){
    const c=coordsFromTextPair(m[2],m[1]);
    if(c) return {kind:"confirmed",lat:c.lat,lon:c.lon,source:"google_place"};
  }

  // 3) Query parameters that explicitly contain coordinates.
  try{
    const u=new URL(raw);
    const latRaw=u.searchParams.get("lat");
    const lonRaw=u.searchParams.get("lng") || u.searchParams.get("lon");
    if(latRaw && lonRaw){
      const lat=Number(latRaw), lon=Number(lonRaw);
      if(Math.abs(lat)<=90&&Math.abs(lon)<=180) return {kind:"confirmed",lat,lon,source:"hudhud"};
    }
    for(const key of ["q","query","ll","destination","daddr","center","sll"]){
      const value=u.searchParams.get(key);
      if(!value) continue;
      const d=decodeURIComponent(value.replace(/\+/g," "));
      const mm=d.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
      if(mm){
        const lat=Number(mm[1]), lon=Number(mm[2]);
        if(Math.abs(lat)<=90&&Math.abs(lon)<=180) return {kind:"confirmed",lat,lon,source:"query"};
      }
    }
  }catch{}

  // 4) @lat,lon can be only the viewport center.
  // Never auto-confirm it. Use it only to center the manual picker.
  m=raw.match(/@(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)/);
  if(m){
    const lat=Number(m[1]), lon=Number(m[2]);
    if(Math.abs(lat)<=90&&Math.abs(lon)<=180) return {kind:"approximate",lat,lon,source:"viewport"};
  }

  return {kind:"none"};
}

function parseLatLonFromGoogleUrl(url){
  const result=analyzeCoordinatesFromAnyInput(url);
  if(result.kind==="confirmed") return {lat:result.lat,lon:result.lon};
  // روابط Takeout قد تحتوي على @lat,lon داخل المسار فقط؛ نقبله هنا للملفات فقط.
  const m=String(url||"").replace(/،/g,",").match(/@(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)/);
  return m ? coordsFromTextPair(m[1],m[2]) : null;
}


function parseAppleHtmlFile(htmlText){
  const doc = new DOMParser().parseFromString(htmlText, "text/html");
  const cards = Array.from(doc.querySelectorAll("article.card"));
  const out = [];
  for(let i=0;i<cards.length;i++){
    const card = cards[i];
    const nameEl = card.querySelector("strong");
    const name = (nameEl && nameEl.textContent || "").trim() || "موقع بدون اسم";
    const spans = Array.from(card.querySelectorAll("span"));
    const address = spans.map(s=>s.textContent.trim()).find(t=>t.length>0) || "";
    const small = card.querySelector("small");
    let lat=null, lon=null;
    if(small){
      const m = small.textContent.trim().match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
      if(m){
        const la=Number(m[1]), lo=Number(m[2]);
        if(Number.isFinite(la)&&Number.isFinite(lo)&&Math.abs(la)<=90&&Math.abs(lo)<=180){lat=la;lon=lo;}
      }
    }
    const a = card.querySelector('a[href*="maps.apple.com"], a[href*="google.com/maps"], a[href*="maps.google.com"], a[href*="hudhud.sa"]');
    const href = a ? a.href : "";
    if((lat===null||lon===null) && href){
      const parsed = parseAppleMapsUrl(href) || parseLatLonFromGoogleUrl(href) || parseHudhudUrl(href) || extractCoordsFromPastedLink(href);
      if(parsed){lat=parsed.lat;lon=parsed.lon;}
    }
    const resolved = Number.isFinite(lat)&&Number.isFinite(lon);
    out.push({
      id:i,name,address,lat,lon,
      source: resolved ? "apple_html" : "unresolved",
      resolved,
      originalUrl: href || "",
      date:"",
      selected: resolved,
      excluded:false,
      hasOfficialName: name!=="موقع بدون اسم"
    });
  }
  return out;
}

function normalizeLink(raw){
  let s=String(raw||"").trim().replace(/^[<"]+|[>"]$/g,"").replace(/،/g,",");
  if(!s) return "";
  if(/^\/\//.test(s)) return "https:"+s;
  if(!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)){
    if(/^(www\.)?(google\.com|maps\.google\.com|maps\.apple\.com|web\.hudhud\.sa|l\.hudhud\.sa|goo\.gl|maps\.app\.goo\.gl)/i.test(s)) return "https://"+s;
  }
  return s;
}

function linkCandidatesFromLine(line){
  const trimmed=String(line||"").trim();
  if(!trimmed) return [];
  const schemeCount=(trimmed.match(/https?:\/\//gi)||[]).length;
  let list;
  if(/^https?:\/\//i.test(trimmed) && schemeCount===1){
    // سطر يحتوي رابطًا واحدًا فقط؛ احتفظ بالمسافات داخل المعاملات غير المشفّرة.
    list=[trimmed];
  }else{
    const re=/(?:https?:\/\/|maps:\/\/|googlemaps:\/\/|hudhud:\/\/|[a-z0-9-]+(?:\.[a-z0-9-]+)+)[^\s"'<>]+/gi;
    const found=trimmed.match(re)||[];
    if(found.length){
      list=found;
    }else{
      const coord=trimmed.match(/(-?\d{1,2}(?:[.,]\d+)?)\s*[,،]\s*(-?\d{1,3}(?:[.,]\d+)?)/);
      list=coord?[coord[0]]:[trimmed];
    }
  }
  return list.map(normalizeLink).filter(Boolean);
}

function isShortLink(url){
  try{
    const u=new URL(url), h=u.hostname.toLowerCase().replace(/^www\./,"");
    return h==="maps.app.goo.gl" || h==="goo.gl" || (h==="l.hudhud.sa" && !/^\/s\/?(?:$|[?#])/.test(u.pathname + u.search)) || (h==="hudhud.sa" && /^\/l\//.test(u.pathname));
  }catch{return false}
}

const SHORT_LINK_RESOLVER="https://mapswitch.boo/api/resolve-google-maps";

function shortLinkHelp(url){
  let h="";
  try{ h=new URL(url).hostname.toLowerCase(); }catch{}
  if(h.includes("hudhud.sa")) return "رابط هدهد القصير لا يمكن توسيعه تلقائيًا؛ افتحه ثم انسخ الرابط النهائي من شريط العنوان";
  return "تعذر توسيع رابط Google القصير عبر خدمة mapswitch.boo؛ افتحه ثم انسخ الرابط النهائي من شريط العنوان";
}

async function expandShortLink(url){
  if(!expandShortLinksEl || !expandShortLinksEl.checked || !isShortLink(url)) return {url,expanded:false,note:""};
  let host="";
  try{ host=new URL(url).hostname.toLowerCase().replace(/^www\./,""); }catch{}
  if(host.includes("hudhud.sa")) return {url,expanded:false,note:shortLinkHelp(url)};

  // المتصفح لا يستطيع قراءة الرابط النهائي من fetch(no-cors)؛ نستخدم خدمة mapswitch.boo.
  const ctrl=new AbortController();
  const timer=setTimeout(()=>ctrl.abort(),12000);
  try{
    const res=await fetch(SHORT_LINK_RESOLVER,{
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({url}),
      signal:ctrl.signal,
      cache:"no-store"
    });
    clearTimeout(timer);
    if(!res.ok) throw new Error("HTTP "+res.status);
    const data=await res.json();
    const finalUrl=data && data.finalUrl ? data.finalUrl : url;
    const coords=coordsFromTextPair(data && data.latitude,data && data.longitude);
    return {
      url:finalUrl,
      expanded:finalUrl!==url,
      note:coords?"":(finalUrl!==url?"تم التوسيع؛ سيُحاول استخراج الإحداثيات من الرابط":""),
      coords,
      via:"mapswitch"
    };
  }catch(err){
    clearTimeout(timer);
    const note=(err && err.name==="AbortError")?"انتهت مهلة توسيع الرابط القصير عبر mapswitch.boo":shortLinkHelp(url);
    return {url,expanded:false,note};
  }
}

function coordsFromTextPair(a,b){
  const aa=String(a).replace(/،/g,",").trim(), bb=String(b).replace(/،/g,",").trim();
  const lat=Number(aa), lon=Number(bb);
  if(Number.isFinite(lat)&&Number.isFinite(lon)&&Math.abs(lat)<=90&&Math.abs(lon)<=180) return {lat,lon};
  return null;
}

function cleanParamValue(v){
  return String(v||"").replace(/\+/g," ").replace(/،/g,",").trim();
}

function isCoordinatePairString(v){
  return /^\s*-?\d{1,3}(?:[.,]\d+)?\s*[,،]\s*-?\d{1,3}(?:[.,]\d+)?\s*$/.test(String(v||"").trim());
}

function looksLikeLink(s){
  const v=normalizeLink(s);
  if(!v) return false;
  if(/^(?:https?:\/\/|maps:\/\/|googlemaps:\/\/|hudhud:\/\/|\/\/)/i.test(v)) return true;
  if(/^(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:[/?#]|$)/i.test(v)) return true;
  if(isCoordinatePairString(v)) return true;
  return /(-?\d{1,2}(?:[.,]\d+)?)\s*[,،]\s*(-?\d{1,3}(?:[.,]\d+)?)/.test(v);
}

function validNameCandidate(v){
  let d=cleanParamValue(v);
  if(!d) return "";
  if(/^https?:\/\//i.test(d)) return "";
  if(/^@/.test(d)) return "";
  if(isCoordinatePairString(d)) return "";
  if(/!3d|!4d|!2d/i.test(d)) return "";
  if(/^data=/i.test(d)) return "";
  return d;
}

function cleanSharePrefix(s){
  let v=String(s||"").trim().replace(/[：:]\s*$/,"").replace(/[،,]\s*$/,"").trim();
  if(!v || isCoordinatePairString(v) || looksLikeLink(v)) return "";
  return v;
}

function textBeforeFirstUrl(line){
  const s=String(line||"");
  const urlM=s.match(/(?:https?:\/\/|\/\/|maps:\/\/|googlemaps:\/\/|hudhud:\/\/|[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:[/?#]|$))/i);
  const coordM=s.match(/(-?\d{1,2}(?:[.,]\d+)?)\s*[,،]\s*(-?\d{1,3}(?:[.,]\d+)?)/);
  const idxs=[];
  if(urlM) idxs.push(urlM.index);
  if(coordM) idxs.push(coordM.index);
  if(!idxs.length) return s;
  return s.slice(0,Math.min(...idxs));
}

function extractNameFromShare(prefix,url){
  return validNameCandidate(prefix) || extractSearchQueryFromLink(url);
}

function extractPlaceName(feature,index){
  const p=(feature && feature.properties)||{}, loc=p.location||{}, g=(feature && feature.geometry)||{};
  const candidates=[
    loc.name,p.name,p.title,p.label,p.address,p.formatted_address,p.placeName,p.placeTitle,
    p.name_ar,p.title_ar,p["name:ar"],p["title:ar"],p.description,p.note,p.Comment,p.comment,
    loc.address,g.location && g.location.name,g.location && g.location.address,
    feature && feature.name,feature && feature.title,feature && feature.label,feature && feature.address,
    extractQueryLabel(p.google_maps_url||""),
    extractQueryLabel(p.apple_maps_url||"")
  ];
  for(const v of candidates){
    const d=validNameCandidate(v);
    if(d) return d;
  }
  return "موقع بدون اسم";
}

function extractCoordsFromPastedLink(raw){
  const s=normalizeLink(raw).replace(/،/g,",");

  // 1) إحداثيات مباشرة.
  let m=s.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
  if(m){ const c=coordsFromTextPair(m[1],m[2]); if(c) return c; }

  let u=null;
  try{ u=new URL(s); }catch{}

  if(u){
    // 2) lat,lng / lat,lon (روابط هدهد).
    const latRaw=u.searchParams.get("lat");
    const lonRaw=u.searchParams.get("lng") || u.searchParams.get("lon");
    if(latRaw && lonRaw){
      const c=coordsFromTextPair(latRaw,lonRaw);
      if(c) return c;
    }

    // 3) معاملات صريحة تحمل الإحداثيات.
    for(const key of ["query","q","ll","destination","daddr","center","sll","saddr"]){
      const v=u.searchParams.get(key);
      if(!v) continue;
      const d=cleanParamValue(v);
      const mm=d.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
      if(mm){ const c=coordsFromTextPair(mm[1],mm[2]); if(c) return c; }
    }

    // 4) slug من نوع /maps/place/24.7136,46.6753.
    const slugM=u.pathname.match(/\/maps\/place\/([^/]+)/i);
    if(slugM){
      let slug=slugM[1];
      try{ slug=decodeURIComponent(slug); }catch{}
      slug=cleanParamValue(slug);
      if(isCoordinatePairString(slug)){
        const c=coordsFromTextPair(slug.split(",")[0],slug.split(",")[1]);
        if(c) return c;
      }
    }

  }

  // 5) إحداثيات دبوس المكان في روابط Google.
  m=s.match(/!3d(-?\d{1,2}(?:\.\d+)?)!4d(-?\d{1,3}(?:\.\d+)?)/);
  if(m){ const c=coordsFromTextPair(m[1],m[2]); if(c) return c; }

  // 6) الصيغة الأخرى: !2dLON!3dLAT.
  m=s.match(/!2d(-?\d{1,3}(?:\.\d+)?)!3d(-?\d{1,2}(?:\.\d+)?)/);
  if(m){ const c=coordsFromTextPair(m[2],m[1]); if(c) return c; }

  // 8) أي @lat,lon داخل النص (بما في ذلك روابط place/search/dir).
  m=s.match(/@(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)/);
  if(m){ const c=coordsFromTextPair(m[1],m[2]); if(c) return c; }

  // 9) زوج إحداثيات داخل النص، بشرط الدقة العالية كما في mapswitch.
  m=s.match(/(-?\d{1,2}(?:\.\d{4,})),(-?\d{1,3}(?:\.\d{4,}))/);
  if(m){ const c=coordsFromTextPair(m[1],m[2]); if(c) return c; }

  return null;
}

function extractSearchQueryFromLink(raw){
  const s=normalizeLink(raw);
  try{
    const u=new URL(s);
    // ترتيب switchmaps: اسم المسار أولًا، ثم المعاملات الصريحة.
    const slugM=u.pathname.match(/\/(?:maps\/)?place\/([^/]+)/i) || s.match(/\/(?:maps\/)?place\/([^/?#]+)/i);
    if(slugM){
      let slug=slugM[1];
      try{ slug=decodeURIComponent(slug); }catch{}
      const name=validNameCandidate(slug);
      if(name) return name;
    }
    for(const key of ["query","q","destination","ll","address","name","title"]){
      const name=validNameCandidate(u.searchParams.get(key));
      if(name) return name;
    }
  }catch{}
  return "";
}

function nameFromPastedLink(raw){
  return extractSearchQueryFromLink(raw);
}

function hasCoords(p){
  return Boolean(p) && Number.isFinite(p.lat) && Number.isFinite(p.lon);
}

async function parseLinksText(text){
  const lines=String(text||"").split(/\r?\n/).map(l=>l.trim()).filter(Boolean);
  const results=[];
  let pendingPrefix="";

  for(const line of lines){
    const candidates=linkCandidatesFromLine(line);

    // سطر بلا رابط يُحفظ كاسم المكان المخزّن للرابط الذي يليه (نص مشاركة Google).
    if(!candidates.some(looksLikeLink)){
      const prefix=cleanSharePrefix(line);
      if(prefix) pendingPrefix=pendingPrefix?`${pendingPrefix} ${prefix}`:prefix;
      continue;
    }

    for(const original of candidates){
      if(!looksLikeLink(original)) continue;
      const hudhudPlace=convertMode==="to_hudhud"?parseHudhudPlaceLink(original):null;
      const hudhudPin=hudhudPlace?null:parseHudhudPinLink(original);
      const prefix=pendingPrefix || cleanSharePrefix(textBeforeFirstUrl(line));

      // روابط هدهد المباشرة: /p/<place-id> مكان محدد بالاسم، و/l/<geohash> دبوس بإحداثيات.
      if(hudhudPlace || hudhudPin){
        const label=validNameCandidate(prefix) || "";
        results.push({
          name: label || "موقع بدون اسم",
          address: "",
          lat: hudhudPin?hudhudPin.lat:null,
          lon: hudhudPin?hudhudPin.lon:null,
          coordsKnown: !!hudhudPin,
          searchQuery: label,
          source: hudhudPlace?"hudhud_place":"hudhud_url",
          resolved: true,
          originalUrl: original,
          resolvedUrl: hudhudPlace?hudhudPlace.url:original,
          hudhudAppUrl: hudhudPlace?hudhudPlace.url:"",
          expansionNote: "",
          date:"",
          selected: true,
          excluded:false,
          hasOfficialName: !!label
        });
        pendingPrefix="";
        continue;
      }

      const expansion=await expandShortLink(original);
      const url=expansion.url;
      const coords=expansion.coords || extractCoordsFromPastedLink(url);
      const label=extractNameFromShare(prefix,url);
      const coordsKnown=!!coords;
      // البحث بالاسم يناسب Google وApple وهدهد؛ روابط هدهد الجديدة تحمل الاسم في q.
      const queryOnly=!coordsKnown && !!label;
      const canConvert=coordsKnown || queryOnly;
      const source=coordsKnown
        ? (convertMode==="g2a"?"google_url":convertMode==="a2g"?"apple_url":"pasted_url")
        : queryOnly ? "query_text" : "unresolved";
      results.push({
        name: label || "موقع بدون اسم",
        address: "",
        lat: coords?coords.lat:null,
        lon: coords?coords.lon:null,
        coordsKnown,
        searchQuery: label || "",
        source,
        resolved: canConvert,
        originalUrl: original,
        resolvedUrl: url,
        expansionNote: expansion.note || "",
        date:"",
        selected: canConvert,
        excluded:false,
        hasOfficialName: !!label
      });
    }
    pendingPrefix="";
  }
  return results;
}

async function loadFile(file){
  $("#fileName").textContent=file.name;
  const fname = (file.name||"").toLowerCase();
  try{
    const text = await file.text();
    if(convertMode==="a2g"){
      if(fname.endsWith(".html") || fname.endsWith(".htm") || text.trim().startsWith("<!doctype") || text.trim().startsWith("<html")){
        places = parseAppleHtmlFile(text);
        if(!places.length) throw new Error("لم أجد بطاقات (article.card) في ملف HTML.");
      }else{
        const data = JSON.parse(text);
        const features = Array.isArray(data.features) ? data.features : [];
        places = features.map((feature,i)=>{
          const p=feature.properties||{}, loc=p.location||{}, g=feature.geometry||{};
          const c=Array.isArray(g.coordinates)?g.coordinates:[];
          let lon=Number(c[0]), lat=Number(c[1]);
          const geomValid=Number.isFinite(lat)&&Number.isFinite(lon)&&!(lat===0&&lon===0)&&Math.abs(lat)<=90&&Math.abs(lon)<=180;
          let source="geometry";
          if(!geomValid){
            const recovered = parseAppleMapsUrl(p.apple_maps_url||p.google_maps_url||"") || null;
            if(recovered){lat=recovered.lat;lon=recovered.lon;source="apple_url";}
            else{lat=null;lon=null;source="unresolved";}
          }
          const name = extractPlaceName(feature,i);
          const address = String(loc.address||p.address||"").trim();
          const resolved = Number.isFinite(lat)&&Number.isFinite(lon);
          return {id:i,name,address,lat,lon,source,resolved,originalUrl:p.apple_maps_url||p.google_maps_url||"",date:p.date||"",selected:resolved,excluded:false,hasOfficialName:name!=="موقع بدون اسم",countryCode:"",comment:""};
        });
        if(!places.length) throw new Error("لم أجد عناصر داخل features.");
      }
    }else if(convertMode==="to_hudhud"){
      const trimmed=text.trim();
      if(fname.endsWith(".html") || fname.endsWith(".htm") || trimmed.startsWith("<!doctype") || trimmed.startsWith("<html")){
        places = parseAppleHtmlFile(text);
        if(!places.length) throw new Error("لم أجد بطاقات (article.card) في ملف HTML.");
      }else{
        const data=JSON.parse(text);
        const features=Array.isArray(data.features)?data.features:[];
        places = features.map((feature,i)=>{
          const p=feature.properties||{}, loc=p.location||{}, g=feature.geometry||{};
          const c=Array.isArray(g.coordinates)?g.coordinates:[];
          let lon=Number(c[0]), lat=Number(c[1]), source="geometry";
          const geomValid=Number.isFinite(lat)&&Number.isFinite(lon)&&!(lat===0&&lon===0)&&Math.abs(lat)<=90&&Math.abs(lon)<=180;
          if(!geomValid){
            const candidates=[
              [p.google_maps_url,"google_url",parseLatLonFromGoogleUrl],
              [p.apple_maps_url,"apple_url",parseAppleMapsUrl],
              [p.hudhud_maps_url,"hudhud_url",parseHudhudUrl]
            ];
            let recovered=null;
            for(const [url,label,fn] of candidates){
              recovered=fn(url||"");
              if(recovered){source=label;break;}
            }
            if(recovered){lat=recovered.lat;lon=recovered.lon;}
            else{lat=null;lon=null;source="unresolved";}
          }
          const name=extractPlaceName(feature,i);
          const address=String(loc.address||p.address||"").trim();
          const resolved=Number.isFinite(lat)&&Number.isFinite(lon);
          return {
            id:i,name,address,lat,lon,source,resolved,
            originalUrl:p.google_maps_url||p.apple_maps_url||p.hudhud_maps_url||"",
            date:p.date||"",
            selected:resolved,
            excluded:false,
            hasOfficialName:name!=="موقع بدون اسم",
            countryCode:String(loc.country_code||""),
            comment:String(p.Comment||p.comment||"")
          };
        });
        if(!places.length) throw new Error("لم أجد عناصر داخل features.");
      }
    }else{
      const data=JSON.parse(text);
      const features=Array.isArray(data.features)?data.features:[];
      places=features.map((feature,i)=>{
        const p=feature.properties||{}, loc=p.location||{}, g=feature.geometry||{};
        const c=Array.isArray(g.coordinates)?g.coordinates:[];
        let lon=Number(c[0]), lat=Number(c[1]), source="geometry";
        const geomValid=Number.isFinite(lat)&&Number.isFinite(lon)&&!(lat===0&&lon===0)&&Math.abs(lat)<=90&&Math.abs(lon)<=180;
        if(!geomValid){
          const recovered=parseLatLonFromGoogleUrl(p.google_maps_url||"");
          if(recovered){lat=recovered.lat;lon=recovered.lon;source="google_url"}
          else{lat=null;lon=null;source="unresolved"}
        }
        const name=extractPlaceName(feature,i);
        const address=String(loc.address||"").trim();
        const resolved=Number.isFinite(lat)&&Number.isFinite(lon);
        return {
          id:i,name,address,lat,lon,source,resolved,
          originalUrl:p.google_maps_url||"",
          date:p.date||"",
          selected:resolved,
          excluded:false,
          hasOfficialName:name!=="موقع بدون اسم",
          countryCode:String(loc.country_code||""),
          comment:String(p.Comment||p.comment||"")
        };
      });
      if(!places.length) throw new Error("لم أجد عناصر داخل features.");
    }
    placesPanel.classList.remove("hidden");
    updateMetrics(); render();
    placesPanel.scrollIntoView({behavior:"smooth",block:"start"});
  }catch(err){alert("تعذر قراءة الملف:\n"+err.message)}
}

function updateMetrics(){
  $("#totalCount").textContent=places.length;
  $("#namedCount").textContent=places.filter(p=>p.hasOfficialName).length;
  $("#recoveredCount").textContent=places.filter(p=>["google_url","apple_url","hudhud_url","pasted_url"].includes(p.source)).length;
  $("#unresolvedCount").textContent=places.filter(p=>!p.resolved).length;
}

function filteredPlaces(){
  const q=searchInput.value.trim().toLowerCase(), f=filterSelect.value;
  return places.filter(p=>{
    const hay=(p.name+" "+p.address).toLowerCase();
    if(q&&!hay.includes(q)) return false;
    if(f==="named"&&!p.hasOfficialName) return false;
    if(f==="unnamed"&&p.name!=="موقع بدون اسم") return false;
    if(f==="unresolved"&&p.resolved) return false;
    return true;
  });
}

function render(){
  placesList.innerHTML="";
  filteredPlaces().forEach(p=>{
    const row=document.createElement("div");row.className="place"+(!p.resolved?" unresolved":"")+(p.excluded?" excluded":"");
    const check=document.createElement("input");check.type="checkbox";check.className="place-check";check.checked=p.selected&&!p.excluded;check.disabled=!p.resolved||p.excluded;
    check.onchange=()=>{p.selected=check.checked;updateStats()};
    const main=document.createElement("div");main.className="place-main";
    const name=document.createElement("div");name.className="place-name";name.textContent=p.name;
    if(["google_url","apple_url","hudhud_url","pasted_url"].includes(p.source)){const b=document.createElement("span");b.className="badge";b.textContent="تم استرجاع الإحداثيات";name.appendChild(b)}
    if(p.source==="hudhud_place"){const b=document.createElement("span");b.className="badge";b.textContent="مكان محدد في هدهد";name.appendChild(b)}
    if(p.source==="query_text"){const b=document.createElement("span");b.className="badge";b.textContent="بحث بالاسم";name.appendChild(b)}
    if(!p.resolved){const b=document.createElement("span");b.className="badge warn";b.textContent=p.expansionNote||"تحتاج مراجعة";name.appendChild(b)}
    if(p.excluded){const b=document.createElement("span");b.className="badge excluded";b.textContent="مستبعد";name.appendChild(b)}
    const address=document.createElement("div");address.className="place-address";address.textContent=p.address||(!p.resolved?(p.expansionNote||"لا توجد إحداثيات قابلة للاستخراج تلقائيًا"):"");
    const detail=hasCoords(p)?`${p.lat.toFixed(6)}, ${p.lon.toFixed(6)}`:p.hudhudAppUrl?"رابط مكان مباشر في هدهد":(p.searchQuery?`بحث: ${p.searchQuery}`:"—");
    const coords=document.createElement("div");coords.className="place-coords";coords.textContent=detail;
    main.append(name,address,coords);
    const preview=document.createElement("button");preview.className="preview-btn";preview.textContent="📍 معاينة";preview.onclick=()=>showPreview(p.id);
    row.append(check,main,preview);placesList.append(row);
  });
  updateStats();
}

function updateStats(){
  const convertible=places.filter(p=>p.resolved&&!p.excluded), chosen=convertible.filter(p=>p.selected).length;
  stats.textContent=`${chosen} من ${convertible.length} محدد`;
  const unresolved=places.filter(p=>!p.resolved&&!p.excluded).length;
  const excluded=places.filter(p=>p.excluded).length;
  summary.textContent=`سيتم تصدير ${chosen} موقع`+(unresolved?` — ${unresolved} تحتاج مراجعة`:"")+(excluded?` — ${excluded} مستبعد`:"");
  selectAll.checked=chosen===convertible.length&&convertible.length>0;
  selectAll.indeterminate=chosen>0&&chosen<convertible.length;
  exportBtn.disabled=chosen===0;
}

selectAll.onchange=()=>{places.forEach(p=>{if(p.resolved&&!p.excluded)p.selected=selectAll.checked});render()};
searchInput.oninput=render; filterSelect.onchange=render;

function searchTerm(p){
  return String(p.searchQuery || (p.name!=="موقع بدون اسم"?p.name:"") || "").trim();
}
function appleUrl(p){
  if(hasCoords(p)){
    const q=encodeURIComponent(p.name==="موقع بدون اسم"?"":p.name);
    return `https://maps.apple.com/?q=${q}&ll=${encodeURIComponent(p.lat+","+p.lon)}`;
  }
  return `https://maps.apple.com/?q=${encodeURIComponent(searchTerm(p))}`;
}
function googleMapsUrl(p){
  if(hasCoords(p)) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.lat+","+p.lon)}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(searchTerm(p))}`;
}
function hudhudUrl(p){
  if(hasCoords(p)) return `https://web.hudhud.sa/preview?lat=${encodeURIComponent(p.lat)}&lng=${encodeURIComponent(p.lon)}`;
  return "";
}

function hudhudAppUrl(p){
  if(p && p.hudhudAppUrl) return p.hudhudAppUrl;
  if(hasCoords(p)){
    const base = `https://l.hudhud.sa/l/${encodeURIComponent(p.lat + "," + p.lon)}`;
    const label = (p.name && p.name !== "موقع بدون اسم") ? String(p.name).trim() : "";
    if(label) return base + `?label=${encodeURIComponent(label)}`;
    return base;
  }
  const named = p.name && p.name !== "موقع بدون اسم";
  if(named) return `https://l.hudhud.sa/s?q=${encodeURIComponent(p.name)}`;
  return "";
}
function destinationLink(p){
  if(convertMode==="g2a") return {href:appleUrl(p), text:" فتح في خرائط Apple"};
  if(convertMode==="a2g") return {href:googleMapsUrl(p), text:"فتح في خرائط Google"};
  return {href:hudhudUrl(p), text:"فتح في خرائط هدهد"};
}
function osmEmbedUrl(p){
  const delta=.006;
  const left=p.lon-delta,right=p.lon+delta,bottom=p.lat-delta,top=p.lat+delta;
  return `https://www.openstreetmap.org/export/embed.html?bbox=${left}%2C${bottom}%2C${right}%2C${top}&layer=mapnik&marker=${p.lat}%2C${p.lon}`;
}


function loadLeaflet(){
  if(window.L) return Promise.resolve(window.L);
  if(leafletPromise) return leafletPromise;

  leafletPromise=new Promise((resolve,reject)=>{
    if(!document.querySelector('link[data-leaflet]')){
      const css=document.createElement("link");
      css.rel="stylesheet";
      css.href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      css.integrity="sha256-p4NxAoJBhIINfQ3yn5af+fQZOS8Kxy7BEhGxQz5Y4I=";
      css.crossOrigin="";
      css.dataset.leaflet="1";
      document.head.appendChild(css);
    }

    const script=document.createElement("script");
    script.src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=";
    script.crossOrigin="";
    script.onload=()=>resolve(window.L);
    script.onerror=()=>reject(new Error("تعذر تحميل مكتبة الخريطة. تأكد من اتصال الإنترنت."));
    document.head.appendChild(script);
  });
  return leafletPromise;
}

function resetManualPicker(){
  pendingPicked=null;
  approximateCenter=null;
  pickedCoords.textContent="لم يتم اختيار نقطة بعد";
  confirmPicked.disabled=true;
  manualPicker.classList.add("hidden");

  if(pickerMap){
    pickerMap.remove();
    pickerMap=null;
    pickerMarker=null;
  }
  pickerMapEl.innerHTML="";
}

async function openManualPicker(center){
  approximateCenter=center;
  manualPicker.classList.remove("hidden");
  pickerMapEl.innerHTML='<div class="manual-map-loading">جارٍ تحميل الخريطة…<br><small>المركز الظاهر تقريبي فقط، ولن يتم اعتماده تلقائيًا.</small></div>';

  try{
    const L=await loadLeaflet();

    if(pickerMap){
      pickerMap.remove();
      pickerMap=null;
      pickerMarker=null;
    }
    pickerMapEl.innerHTML="";

    pickerMap=L.map(pickerMapEl).setView([center.lat,center.lon], 16);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{
      maxZoom:19,
      attribution:'&copy; OpenStreetMap contributors'
    }).addTo(pickerMap);

    pickerMap.on("click",e=>{
      pendingPicked={lat:e.latlng.lat,lon:e.latlng.lng};
      if(pickerMarker) pickerMarker.setLatLng(e.latlng);
      else pickerMarker=L.marker(e.latlng).addTo(pickerMap);

      pickedCoords.textContent=`${pendingPicked.lat.toFixed(7)}, ${pendingPicked.lon.toFixed(7)}`;
      confirmPicked.disabled=false;
    });

    setTimeout(()=>pickerMap.invalidateSize(),100);
  }catch(err){
    pickerMapEl.innerHTML=`<div class="manual-map-loading">⚠️ ${err.message}</div>`;
  }
}

function applyRecoveredCoordinates(coords,sourceLabel){
  if(!draftPlace)return;

  draftPlace.lat=coords.lat;
  draftPlace.lon=coords.lon;
  draftPlace.coordsKnown=true;
  draftPlace.resolved=true;
  draftPlace.source="manual";
  draftPlace.selected=true;

  previewCoords.textContent=`${draftPlace.lat}, ${draftPlace.lon}`;
  previewStatus.textContent=sourceLabel;
  const link=destinationLink(draftPlace);
  openApple.href=link.href;
  openApple.textContent=link.text;
  openApple.classList.remove("hidden");

  mapArea.innerHTML=`<div class="map-placeholder"><div><strong>📍 تم استعادة الموقع مؤقتًا</strong><p>يمكنك معاينته الآن. لن يتغير الموقع الأصلي حتى تضغط «حفظ التعديلات».</p><button class="secondary" id="loadMapBtn">تحميل المعاينة على الخريطة</button></div></div>`;
  $("#loadMapBtn").onclick=()=>{mapArea.innerHTML=`<iframe class="map-frame" src="${osmEmbedUrl(draftPlace)}" loading="lazy" referrerpolicy="no-referrer"></iframe>`};
}

function showPreview(id){
  const original=places.find(x=>x.id===id);if(!original)return;

  activeId=id;
  draftPlace={...original};

  const coordsKnown=hasCoords(draftPlace);
  previewTitle.textContent=draftPlace.name;
  previewAddress.textContent=draftPlace.address||"";
  previewCoords.textContent=coordsKnown
    ?`${draftPlace.lat}, ${draftPlace.lon}`
    :(draftPlace.searchQuery?`بحث بالاسم: ${draftPlace.searchQuery}`:"لا توجد إحداثيات مستخرجة");

  if(draftPlace.excluded){
    previewStatus.textContent="مستبعد";
  }else if(draftPlace.source==="query_text"){
    previewStatus.textContent="بحث بالاسم — يمكنك إضافة إحداثيات";
  }else if(draftPlace.source==="hudhud_place"){
    previewStatus.textContent="رابط مكان مباشر في هدهد";
  }else if(coordsKnown){
    const recoveredLabels={google_url:"رابط Google",apple_url:"رابط Apple",hudhud_url:"رابط هدهد",pasted_url:"رابط ملصق"};
    previewStatus.textContent=recoveredLabels[draftPlace.source]
      ?`إحداثيات مستخرجة من ${recoveredLabels[draftPlace.source]}`
      :draftPlace.source==="manual"
        ?"تمت الاستعادة يدويًا"
        :"إحداثيات أصلية";
  }else{
    previewStatus.textContent=draftPlace.expansionNote||"تحتاج مراجعة";
  }

  renameInput.value=draftPlace.name==="موقع بدون اسم"?"":draftPlace.name;
  openGoogle.href=draftPlace.originalUrl||"#";
  openGoogle.classList.toggle("hidden",!draftPlace.originalUrl);

  if(draftPlace.resolved){
    const link=destinationLink(draftPlace);
    if(link.href){
      openApple.href=link.href;
      openApple.textContent=link.text;
      openApple.classList.remove("hidden");
    }else{
      openApple.classList.add("hidden");
    }
    if(coordsKnown){
      mapArea.innerHTML=`<div class="map-placeholder"><div><strong>📍 الموقع جاهز للمعاينة</strong><p>للحفاظ على الخصوصية، لن يتم الاتصال بخدمة خرائط خارجية حتى تضغط الزر.</p><button class="secondary" id="loadMapBtn">تحميل المعاينة على الخريطة</button></div></div>`;
      $("#loadMapBtn").onclick=()=>{mapArea.innerHTML=`<iframe class="map-frame" src="${osmEmbedUrl(draftPlace)}" loading="lazy" referrerpolicy="no-referrer"></iframe>`};
    }else if(draftPlace.source==="hudhud_place"){
      mapArea.innerHTML=`<div class="unresolved-box"><h3>📍 رابط مكان مباشر في هدهد</h3><p>سيُصدَّر هذا الرابط كما هو ليفتح المكان نفسه باسمه الرسمي داخل تطبيق هدهد، ولا يحتاج إلى إحداثيات.</p></div>`;
    }else{
      mapArea.innerHTML=`<div class="unresolved-box"><h3>🔎 سيُصدَّر كرابط بحث بالاسم</h3><p>لا توجد إحداثيات في الرابط، لكن يمكن فتح الاسم كبحث في الخريطة الهدف. إن أردت إحداثيات دقيقة، ألصقها أو حدّدها على الخريطة ثم احفظ التعديلات.</p></div>`;
    }
  }else{
    openApple.classList.add("hidden");
    mapArea.innerHTML=`<div class="unresolved-box"><h3>⚠️ هذا الموقع يحتاج مراجعة</h3><p>${draftPlace.expansionNote?`${draftPlace.expansionNote}. `:""}يمكنك استعادته من رابط أو إدخال الإحداثيات يدويًا. لن يُحفظ أي تغيير إلا بعد الضغط على «حفظ التعديلات».</p></div>`;
  }

  manualRecovery.classList.toggle("hidden",coordsKnown||draftPlace.excluded||draftPlace.hudhudAppUrl);
  recoveryInput.value="";
  recoveryMessage.textContent="";
  recoveryMessage.className="recovery-message";
  resetManualPicker();

  const excludeBtn=$("#excludePlace");
  excludeBtn.textContent=draftPlace.excluded?"إلغاء استبعاد الموقع":"استبعاد هذا الموقع";
  excludeBtn.classList.toggle("active",draftPlace.excluded);

  modal.classList.remove("hidden");
}

$("#recoverBtn").onclick=async()=>{
  if(!draftPlace)return;
  const result=analyzeCoordinatesFromAnyInput(recoveryInput.value);

  recoveryMessage.className="recovery-message";

  if(result.kind==="confirmed"){
    recoveryMessage.textContent="✓ تم العثور على إحداثيات مؤكدة. اضغط «حفظ التعديلات» لاعتمادها.";
    recoveryMessage.className="recovery-message ok";
    resetManualPicker();
    applyRecoveredCoordinates(
      {lat:result.lat,lon:result.lon},
      "استعادة جاهزة للحفظ"
    );
    return;
  }

  if(result.kind==="approximate"){
    recoveryMessage.textContent="وجدت مركز عرض الخريطة فقط. لن أعتمده كموقع. حدّد النقطة الصحيحة بنفسك على الخريطة.";
    await openManualPicker({lat:result.lat,lon:result.lon});
    return;
  }

  recoveryMessage.textContent="لم أجد إحداثيات مؤكدة أو مركز خريطة في الرابط. جرّب نسخ الرابط كاملًا من شريط العنوان، أو اكتب الإحداثيات بصيغة lat,lon.";
  recoveryMessage.className="recovery-message err";
  resetManualPicker();
};

confirmPicked.onclick=()=>{
  if(!draftPlace||!pendingPicked)return;

  applyRecoveredCoordinates(
    {lat:pendingPicked.lat,lon:pendingPicked.lon},
    "تحديد يدوي جاهز للحفظ"
  );

  recoveryMessage.textContent="✓ تم اختيار النقطة مؤقتًا. اضغط «حفظ التعديلات» لاعتمادها.";
  recoveryMessage.className="recovery-message ok";
  resetManualPicker();
};

function closeModal(){resetManualPicker();draftPlace=null;modal.classList.add("hidden");activeId=null}
$("#closeModal").onclick=closeModal;
$("#excludePlace").onclick=()=>{
  if(!draftPlace)return;

  draftPlace.excluded=!draftPlace.excluded;
  if(draftPlace.excluded){
    draftPlace.selected=false;
    previewStatus.textContent="مستبعد — بانتظار الحفظ";
  }else{
    if(draftPlace.resolved) draftPlace.selected=true;
    previewStatus.textContent=draftPlace.resolved?"إلغاء الاستبعاد — بانتظار الحفظ":"تحتاج مراجعة";
  }

  manualRecovery.classList.toggle("hidden",draftPlace.resolved||draftPlace.excluded);

  const btn=$("#excludePlace");
  btn.textContent=draftPlace.excluded?"إلغاء استبعاد الموقع":"استبعاد هذا الموقع";
  btn.classList.toggle("active",draftPlace.excluded);
};

$("#saveName").onclick=()=>{
  if(!draftPlace||activeId===null)return;
  const original=places.find(x=>x.id===activeId);if(!original)return;

  const v=renameInput.value.trim();
  if(v) draftPlace.name=v;

  Object.assign(original,draftPlace);

  updateMetrics();
  render();
  closeModal();
};

function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]))}

function buildMapsHtml(chosen,title,urlFn,linkLabel,color,isHudhud=false){
  const cards=chosen.map(p=>{
    const detail=hasCoords(p)?`${p.lat.toFixed(6)}, ${p.lon.toFixed(6)}`:p.hudhudAppUrl?"رابط مكان مباشر في هدهد":`بحث: ${p.searchQuery||p.name}`;
    const target=isHudhud?"":' target="_blank" rel="noopener"';
    return `<article class="card"><div><strong>${esc(p.name)}</strong>${p.address?`<span>${esc(p.address)}</span>`:""}<small>${esc(detail)}</small></div><a href="${esc(urlFn(p))}"${target}>${esc(linkLabel)}</a></article>`;
  }).join("");
  const hint=isHudhud?'<p class="hint">على iPhone: إن لم تستجب الروابط من معاينة الملفات، افتح هذا الملف في Safari من قائمة المشاركة.</p>':"";
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:#f5f5f7;margin:0;color:#1d1d1f}.wrap{max-width:800px;margin:auto;padding:24px}h1{font-size:26px}p{color:#666}.hint{font-size:12px;color:#8a8a8e;margin-top:-8px}.card{background:#fff;border:1px solid #e5e5e8;border-radius:16px;padding:14px;margin:10px 0;display:flex;justify-content:space-between;align-items:center;gap:12px}.card div{min-width:0}.card strong{display:block}.card span{display:block;color:#666;font-size:13px;margin-top:4px}.card small{display:block;color:#888;direction:ltr;text-align:right;margin-top:5px}.card a{background:${color};color:#fff;text-decoration:none;padding:9px 12px;border-radius:10px;white-space:nowrap}@media(max-width:520px){.card{align-items:stretch;flex-direction:column}.card a{text-align:center}}</style></head><body><main class="wrap"><h1>📍 ${esc(title)}</h1><p>${chosen.length} موقع</p>${hint}${cards}</main></body></html>`;
}

function downloadText(text,mime,filename){
  const blob=new Blob([text],{type:mime});
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=filename;a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}

exportBtn.onclick=()=>{
  const chosen=places.filter(p=>p.resolved&&p.selected&&!p.excluded);if(!chosen.length)return;
  if(convertMode==="g2a" || convertMode==="to_hudhud"){
    const hudhud=convertMode==="to_hudhud";
    const title=hudhud?"مواقعي في خرائط هدهد":"مواقعي في خرائط Apple";
    const out=buildMapsHtml(
      chosen,
      title,
      hudhud?hudhudAppUrl:appleUrl,
      hudhud?"فتح في خرائط هدهد":"فتح في خرائط Apple",
      hudhud?"#0a7a4b":"#007aff",
      hudhud
    );
    downloadText(out,"text/html;charset=utf-8",hudhud?"my_hudhud_maps.html":"my_apple_maps.html");
  }else{
    const features = chosen.map(p=>{
      const props = {};
      if(p.date) props.date = p.date;
      const known=hasCoords(p);
      // prefer original google_maps_url if it looks like google and has coords
      const originalLooksGoogle=p.originalUrl && (p.originalUrl.includes("google.com/maps") || p.originalUrl.includes("maps.google.com"));
      const gurl = (known && originalLooksGoogle) ? p.originalUrl : googleMapsUrl(p);
      props.google_maps_url = gurl;
      if(!known && p.source==="query_text"){
        props.Comment = "لا تتوفّر معلومات عن الموقع الجغرافي لهذا الرابط؛ أُضيف رابط البحث بالاسم فقط.";
      }
      const loc = {};
      if(p.name && p.name!=="موقع بدون اسم") loc.name = p.name;
      if(p.address) loc.address = p.address;
      if(p.countryCode) loc.country_code = p.countryCode;
      if(Object.keys(loc).length) props.location = loc;
      return {
        type:"Feature",
        geometry:{type:"Point", coordinates: known ? [Number(p.lon), Number(p.lat)] : [0,0]},
        properties: props
      };
    });
    const geo = {type:"FeatureCollection", features};
    downloadText(JSON.stringify(geo,null,2),"application/json;charset=utf-8","Saved Places.json");
  }
};

// v8 — Google Takeout help dialog.
// It opens from the fixed bottom button and closes only from ×.
const takeoutHelpBtn=document.querySelector("#takeoutHelpBtn");
const takeoutHelpModal=document.querySelector("#takeoutHelpModal");
const closeTakeoutHelp=document.querySelector("#closeTakeoutHelp");
if(takeoutHelpBtn&&takeoutHelpModal&&closeTakeoutHelp){
  takeoutHelpBtn.addEventListener("click",()=>takeoutHelpModal.classList.remove("hidden"));
  closeTakeoutHelp.addEventListener("click",()=>takeoutHelpModal.classList.add("hidden"));
}
applyModeUI();
