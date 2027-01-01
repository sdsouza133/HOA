/* Sky, kundli and patrika drawing. Needs Astronomy (MIT) and DATA {stars, lines, cities}. No network, nothing saved. */
(function(root){
const A=root.Astronomy, D2=180/Math.PI, R2=Math.PI/180, mod=(a,n)=>((a%n)+n)%n;
const C={paper:"#F8F7F2",ink:"#2A1A28",mad:"#A3222F",madd:"#7E1522",ind:"#22397C",indd:"#15275C",jam:"#36153A",jamd:"#2A0E2E",hal:"#EDA91F",cream:"#FFF6E4",ox:"#4A1320",ox2:"#5B1C2A",night:"#170C18",gold:"#D9B56C"};
const SIGN=["Aries","Taurus","Gemini","Cancer","Leo","Virgo","Libra","Scorpio","Sagittarius","Capricorn","Aquarius","Pisces"];
const NAK=["Ashwini","Bharani","Krittika","Rohini","Mrigashira","Ardra","Punarvasu","Pushya","Ashlesha","Magha","Purva Phalguni","Uttara Phalguni","Hasta","Chitra","Swati","Vishakha","Anuradha","Jyeshtha","Mula","Purva Ashadha","Uttara Ashadha","Shravana","Dhanishta","Shatabhisha","Purva Bhadrapada","Uttara Bhadrapada","Revati"];
const TITHI=["Pratipada","Dwitiya","Tritiya","Chaturthi","Panchami","Shashthi","Saptami","Ashtami","Navami","Dashami","Ekadashi","Dwadashi","Trayodashi","Chaturdashi"];
const MONTH=["Vaishakha","Jyeshtha","Ashadha","Shravana","Bhadrapada","Ashwina","Kartika","Margashirsha","Pausha","Magha","Phalguna","Chaitra"];
const G=[["Surya","Sun","सू"],["Chandra","Moon","चं"],["Mangala","Mars","मं"],["Budha","Mercury","बु"],["Guru","Jupiter","गु"],["Shukra","Venus","शु"],["Shani","Saturn","श"]];
function toUTC(y,m,d,h,mi,tz){ const want=Date.UTC(y,m-1,d,h,mi); let g=want;
  const f=new Intl.DateTimeFormat("en-US",{timeZone:tz,hourCycle:"h23",year:"numeric",month:"numeric",day:"numeric",hour:"numeric",minute:"numeric"});
  for(let i=0;i<3;i++){const p={};f.formatToParts(new Date(g)).forEach(x=>p[x.type]=+x.value); g+=want-Date.UTC(p.year,p.month-1,p.day,p.hour,p.minute);} return new Date(g); }
function ayan(ut){ const T=ut/36525, om=(125.04452-1934.136261*T)*R2, L=(280.4665+36000.7698*T)*R2; return 23.857092+50.2879/3600*ut/365.25+(-17.2*Math.sin(om)-1.32*Math.sin(2*L))/3600; }
function ecl(b,t){ const v=A.RotateVector(A.Rotation_EQJ_ECT(t),A.GeoVector(b,t,true)); return mod(Math.atan2(v.y,v.x)*D2,360); }
function lst(t,lon){ return mod(A.SiderealTime(t)*15+lon,360); }
function chart(date,lat,lon){
  const t=A.MakeTime(date), ay=ayan(t.ut), T=t.ut/36525, ob=new A.Observer(lat,lon,0), o={t,lat,lon,ay,g:{}};
  const th=lst(t,lon)*R2, e=(23.439291-.0130042*T)*R2, p=lat*R2;
  o.lagna=mod(Math.atan2(Math.cos(th),-(Math.sin(th)*Math.cos(e)+Math.tan(p)*Math.sin(e)))*D2-ay,360); const ls=Math.floor(o.lagna/30); o.ls=ls;
  const put=(k,en,dv,l,retro)=>{const s=mod(l-ay,360); o.g[k]={en,dv,lon:s,sign:Math.floor(s/30),house:mod(Math.floor(s/30)-ls,12)+1,nak:Math.floor(s/(360/27)),retro};};
  G.forEach(([k,en,dv])=>{const l=ecl(en,t), l2=ecl(en,t.AddDays(.5)); put(k,en,dv,l,mod(l2-l+180,360)<180);
    const q=A.Equator(en,t,ob,true,true), h=A.Horizon(t,ob,q.ra,q.dec); o.g[k].alt=h.altitude; o.g[k].az=h.azimuth;});
  const om=125.0445479-1934.1362891*T+.0020754*T*T; put("Rahu","Rahu","रा",om,false); put("Ketu","Ketu","के",om+180,false);
  o.phase=A.MoonPhase(t); o.tithi=Math.floor(o.phase/12)+1; return o; }
function sunSignAt(t){ return Math.floor(mod(ecl("Sun",t)-ayan(t.ut),360)/30); }
function lunar(c){ let a=A.SearchMoonPhase(0,c.t.AddDays(-31),40),b; for(;;){b=A.SearchMoonPhase(0,a.AddDays(5),40); if(b.ut>c.t.ut)break; a=b;}
  const s=sunSignAt(a), adhik=s===sunSignAt(b), k=c.tithi, waning=k>15; let m=s; if(waning&&!adhik) m=(s+1)%12;
  const n=k===15?"Purnima":k===30?"Amavasya":(waning?"Krishna ":"Shukla ")+TITHI[(k-1)%15]; return {month:(adhik?"Adhik ":"")+MONTH[m],tithi:n}; }
/* ---- drawing ---- */
const pt=(alt,az,r)=>{const q=r*Math.tan((90-alt)/2*R2);return[-q*Math.sin(az*R2),-q*Math.cos(az*R2)]};
const f1=x=>x.toFixed(1);
function starHor(ra,de,c,L,yrs){ const a=ra*R2,d0=de*R2; ra+=yrs*(3.075+1.3362*Math.sin(a)*Math.tan(d0))*15/3600; de+=yrs*20.043*Math.cos(a)/3600;
  const h=(L-ra)*R2,d=de*R2,f=c.lat*R2,s=Math.sin(d)*Math.sin(f)+Math.cos(d)*Math.cos(f)*Math.cos(h);
  return[Math.asin(Math.max(-1,Math.min(1,s)))*D2,mod(Math.atan2(-Math.cos(d)*Math.sin(h),Math.sin(d)*Math.cos(f)-Math.cos(d)*Math.sin(f)*Math.cos(h))*D2,360)]; }
function moonS(x,y,r,ph,rot,lit){ const k=Math.cos(ph*R2),wax=ph<180,rx=Math.abs(k)*r,inn=wax?(k<0?1:0):(k<0?0:1);
  return `<g transform="translate(${f1(x)},${f1(y)}) rotate(${f1(rot)})"><circle r="${r}" fill="${lit}" fill-opacity=".22"/><path d="M0,${-r} A${r},${r} 0 0 ${wax?1:0} 0,${r} A${rx.toFixed(2)},${r} 0 0 ${inn} 0,${-r}Z" fill="${lit}"/></g>`; }
let uid=0;
function sky(c,r,o={}){ const L=lst(c.t,c.lon), yrs=c.t.ut/365.25, k=r/1000, out=[], id="sk"+(++uid), ln=o.line||C.cream, bg=o.bg||C.jamd, fs=(o.lab||34)*k;
  out.push(`<circle r="${r}" fill="${bg}"/><clipPath id="${id}"><circle r="${r}"/></clipPath><g clip-path="url(#${id})">`);
  for(const a of[30,60]) out.push(`<circle r="${f1(r*Math.tan((90-a)/2*R2))}" fill="none" stroke="${ln}" stroke-opacity=".13" stroke-width="${1.3*k}"/>`);
  let p=""; for(const seg of DATA.lines){ let v=null; for(let i=0;i<seg.length;i+=2){const h=starHor(seg[i],seg[i+1],c,L,yrs); const q=h[0]>-12?pt(h[0],h[1],r):null; if(v&&q)p+=`M${f1(v[0])},${f1(v[1])}L${f1(q[0])},${f1(q[1])}`; v=q;} }
  out.push(`<path d="${p}" fill="none" stroke="${ln}" stroke-opacity=".34" stroke-width="${(1.7*k).toFixed(2)}"/>`);
  let bright="",dim=""; const S=DATA.stars; for(let i=0;i<S.length;i+=3){ const h=starHor(S[i],S[i+1],c,L,yrs); if(h[0]<0)continue; const q=pt(h[0],h[1],r),R=Math.max(.5,(5.2-S[i+2])*1.6)*k, d=`M${f1(q[0]-R)},${f1(q[1])}a${R.toFixed(2)},${R.toFixed(2)} 0 1 0 ${(2*R).toFixed(2)},0a${R.toFixed(2)},${R.toFixed(2)} 0 1 0 ${(-2*R).toFixed(2)},0`; if(S[i+2]<3.4)bright+=d; else dim+=d; }
  out.push(`<path d="${bright}" fill="${ln}"/><path d="${dim}" fill="${ln}" fill-opacity=".7"/>`);
  const used=[]; const label=(x,y,s,off,col)=>{ let sx=1; if(x>r*.62)sx=-1; let ty=y+fs*.34; while(used.some(u=>Math.abs(u[0]-(x+sx*off))<fs*4&&Math.abs(u[1]-ty)<fs))ty+=fs*1.05; used.push([x+sx*off,ty]);
    out.push(`<text x="${f1(x+sx*off)}" y="${f1(ty)}" text-anchor="${sx>0?"start":"end"}" font-size="${f1(fs)}" font-weight="600" fill="${col||ln}" stroke="${bg}" stroke-width="${f1(fs*.42)}" stroke-linejoin="round" paint-order="stroke" class="an">${s}</text>`); };
  { const h=starHor(201.306,54.988,c,L,yrs); if(o.star!==false&&h[0]>3){ const[x,y]=pt(h[0],h[1],r); out.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(5*k)}" fill="${o.dot||C.hal}"/><circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(19*k)}" fill="none" stroke="${o.dot||C.hal}" stroke-width="${f1(2.6*k)}"/>`); label(x,y,"Arundhati",34*k,o.dot||C.hal); } }
  const g=c.g; if(g.Chandra.alt>1){ const m=g.Chandra,s=g.Surya,[x,y]=pt(m.alt,m.az,r),dz=(s.az-m.az)*R2,a1=m.alt*R2,a2=s.alt*R2, pa=Math.atan2(Math.sin(dz)*Math.cos(a2),Math.cos(a1)*Math.sin(a2)-Math.sin(a1)*Math.cos(a2)*Math.cos(dz)), u=pt(Math.min(m.alt+.5,89.9),m.az,r), sun=(Math.atan2(u[1]-y,u[0]-x)+pa)*D2;
    out.push(moonS(x,y,42*k,c.phase,sun-(c.phase<180?0:180),"#FFF9E8")); label(x,y,"Moon",56*k); }
  for(const n of["Shukra","Guru","Mangala","Budha","Shani"]){ const q=g[n]; if(q.alt<3)continue; const[x,y]=pt(q.alt,q.az,r); out.push(`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1((o.dot?10:14)*k)}" fill="${o.dot||C.hal}"/>`); label(x,y,q.en,28*k); }
  out.push(`</g><circle r="${r}" fill="none" stroke="${o.rim||C.cream}" stroke-width="${3.2*k}"/>`); return out.join(""); }
const frame=(s,c,w)=>{const h=s/2;return`<path d="M0,0H${s}V${s}H0ZM0,0L${s},${s}M${s},0L0,${s}M${h},0L${s},${h}L${h},${s}L0,${h}Z" fill="none" stroke="${c}" stroke-width="${w}"/>`};
const HC={1:[.5,.25],2:[.25,.10],3:[.10,.25],4:[.25,.5],5:[.10,.75],6:[.25,.90],7:[.5,.75],8:[.75,.90],9:[.90,.75],10:[.75,.5],11:[.90,.25],12:[.75,.10]};
const NP={1:[.5,.452],2:[.25,.208],3:[.208,.25],4:[.452,.5],5:[.208,.75],6:[.25,.80],7:[.5,.560],8:[.75,.80],9:[.795,.75],10:[.552,.5],11:[.795,.25],12:[.75,.208]};
const SC=[[1,0],[2,0],[3,0],[3,1],[3,2],[3,3],[2,3],[1,3],[0,3],[0,2],[0,1],[0,0]];
function kundli(c,s,col,style,w){ const o=[],sz=s*.082; w=w||s*.006;
  const list={}; if(c)for(const k in c.g){const g=c.g[k],h=style==="south"?g.sign:g.house;(list[h]=list[h]||[]).push(g);}
  const row=(L,cx,cy,per,q)=>{const rows=[];for(let i=0;i<L.length;i+=per)rows.push(L.slice(i,i+per)); rows.forEach((rw,i)=>rw.forEach((g,j)=>{const x=cx+(j-(rw.length-1)/2)*q*1.15,y=cy+(i-(rows.length-1)/2)*q*1.1+q*.3; o.push(`<text x="${f1(x)}" y="${f1(y)}" text-anchor="middle" font-size="${f1(q)}" fill="${col}" class="ti">${g.dv}</text>`); if(g.retro)o.push(`<path d="M${f1(x-q*.26)},${f1(y+q*.2)}h${f1(q*.52)}" stroke="${col}" stroke-width="${f1(w*.8)}"/>`);}));};
  if(style==="south"){ const q=s/4; o.push(`<path d="M0,0H${s}V${s}H0ZM0,${q}H${s}M0,${3*q}H${s}M${q},0V${s}M${3*q},0V${s}M${2*q},0V${q}M${2*q},${3*q}V${s}M0,${2*q}H${q}M${3*q},${2*q}H${s}" fill="none" stroke="${col}" stroke-width="${w}"/>`);
    if(c){const[a,b]=SC[c.ls]; o.push(`<path d="M${a*q},${b*q+q*.3}L${a*q+q*.3},${b*q}" stroke="${col}" stroke-width="${w}"/>`); for(const h in list){const[x,y]=SC[h];const L=list[h];row(L,(x+.5)*q,(y+.54)*q,L.length>4?3:2,L.length>4?sz*.8:sz*.95);}} return o.join(""); }
  o.push(frame(s,col,w)); if(!c)return o.join("");
  for(let h=1;h<=12;h++)o.push(`<text x="${f1(NP[h][0]*s)}" y="${f1(NP[h][1]*s+s*.012)}" text-anchor="middle" font-size="${f1(s*.036)}" font-weight="500" fill="${col}" fill-opacity=".75" class="an">${(c.ls+h-1)%12+1}</text>`);
  for(const h in list){const H=+h,L=list[h],side=[3,5,9,11].includes(H),big=[1,4,7,10].includes(H); row(L,HC[H][0]*s,HC[H][1]*s,side?1:big?(L.length>4?3:2):3,side&&L.length>4?sz*.75:sz);}
  return o.join(""); }
const esc=s=>String(s||"").replace(/[&<>"]/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[m]));
const fit=(s,max,w,k)=>Math.min(max,w/(Math.max(1,s.length)*k));
function when(y,m,d,h,mi){ const dt=new Date(Date.UTC(y,m-1,d)), W=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][dt.getUTCDay()], M=["January","February","March","April","May","June","July","August","September","October","November","December"][m-1];
  const part=h<4?"at night":h<12?"in the morning":h<16?"in the afternoon":h<21||(h===21&&false)?"in the evening":h<22?"in the evening":"at night"; return {date:`${W}, ${d} ${M} ${y}`,time:`${(h+11)%12+1}:${String(mi).padStart(2,"0")} ${part}`}; }
/* The patrika: 16 x 20 inches, viewBox 1600 x 2000 */
function patrika(p){ const S=1136,X=232,Y=432,h=S/2,cx=X+h,cy=Y+h,a=240,m=38,o=[];
  const T=(x,y,s,fs,cls,col,an,extra)=>`<text x="${x}" y="${y}" font-size="${f1(fs)}" class="${cls}" fill="${col}" text-anchor="${an||"middle"}" ${extra||""}>${s}</text>`;
  o.push(`<rect width="1600" height="2000" fill="${C.paper}"/>`);
  o.push(T(800,136,"॥ श्री गणेशाय नमः ॥",33,"ti",C.ink));
  const nm=(p.bride||"")+" & "+(p.groom||""), fs=fit(nm,138,p.stamp?980:1136,.56);
  o.push(`<text x="800" y="${p.brideDv?290:312}" text-anchor="middle" font-size="${f1(fs)}" class="rz"><tspan fill="${C.ox}">${esc(p.bride)}</tspan><tspan fill="${C.ox}" font-size="${f1(fs*.68)}"> &amp; </tspan><tspan fill="${C.ox}">${esc(p.groom)}</tspan></text>`);
  if(p.brideDv) o.push(`<text x="800" y="362" text-anchor="middle" font-size="46" class="rz"><tspan fill="${C.ox}">${esc(p.brideDv)}</tspan><tspan fill="${C.ox}"> और </tspan><tspan fill="${C.ox}">${esc(p.groomDv)}</tspan></text>`);
  o.push(`<rect x="${X}" y="${Y}" width="${S}" height="${S}" fill="${C.ox}"/><path d="M${cx},${Y}L${X+S},${cy}L${cx},${Y+S}L${X},${cy}Z" fill="${C.ox2}"/><path d="M${cx},${Y+3}L${X+S-3},${cy}L${cx},${Y+S-3}L${X+3},${cy}Z" fill="none" stroke="${C.gold}" stroke-width="2"/>`);
  const r=h*Math.SQRT1_2*.955;
  o.push(`<g transform="translate(${cx},${cy})">${sky(p.wed,r,{bg:C.night,lab:30,rim:C.gold,dot:C.gold})}</g>`);
  if(p.noK) for(const x of[X+142,X+S-142]) o.push(`<path d="M${x},${Y+76}l74,74l-74,74l-74,-74Z" fill="none" stroke="${C.cream}" stroke-width="3"/><path d="M${x},${Y+112}l38,38l-38,38l-38,-38Z" fill="${C.cream}"/>`);
  else o.push(`<g transform="translate(${X+m},${Y+m})">${kundli(p.brideChart,a,C.cream,p.style)}</g><g transform="translate(${X+S-m-a},${Y+m})">${kundli(p.groomChart,a,C.cream,p.style)}</g>`);
  const fam=(x,an,rel,par,pl)=>{ if(!par)return; const b=Y+S-m, cut=par.length>25&&/ (and|&) /i.test(par)?par.search(/ (and|&) /i):0, rows=cut?[par.slice(0,cut+(par.slice(cut+1).indexOf(" ")+1)),par.slice(cut+1).replace(/^\S+ /,"")]:[par]; const z=Math.min(...rows.map(q=>fit(q,32,cut?380:415,.52))); o.push(T(x,b-60-46*rows.length,rel,25,"ti",C.cream,an)); rows.forEach((q,i)=>o.push(T(x,b-54-46*(rows.length-1-i),esc(q),z,"rz",C.cream,an))); if(pl)o.push(T(x,b-10,esc(pl),25,"ti",C.cream,an)); };
  fam(X+m,"start","Daughter of",p.brideParents,p.bridePlace); fam(X+S-m,"end","Son of",p.groomParents,p.groomPlace);
  const w=p.when; if(p.blankHour){ o.push(`<path d="M330,1716H1270" stroke="${C.ink}" stroke-width="2"/>`,T(800,1750,"The hour, in the pandit’s own hand",25,"an",C.ink)); }
  else o.push(T(800,1702,`${w.date}, ${w.time}`,fit(w.date+w.time,40,1100,.5),"rz",C.ink),T(800,1756,`${esc(p.city)} &#160;•&#160; ${p.lun.month} ${p.lun.tithi} &#160;•&#160; Moon in ${NAK[p.wed.g.Chandra.nak]}`,27,"ti",C.ink));
  [["Pandit",232],["Her parents",625],["His parents",1018]].forEach(([s,x])=>o.push(`<path d="M${x},1888H${x+350}" stroke="${C.ink}" stroke-width="2"/>`,T(x,1920,s,22,"an",C.ink,"start")));
  if(p.stamp){ const x=1312,y=54; o.push(`<g fill="none" stroke="${C.mad}" stroke-width="3" stroke-dasharray="9 8"><rect x="${x}" y="${y}" width="140" height="164"/><circle cx="${x+8}" cy="${y+132}" r="62"/></g>`,T(x+76,y+58,"Varanasi",25,"an",C.mad),T(x+76,y+88,"stamp here",22,"an",C.mad)); }
  if(p.no) o.push(`<text x="232" y="1956" font-size="24" class="ti" fill="${C.ox}">No. ${esc(p.no)} of 108</text>`);
  if(p.mark) o.push(`<text x="1368" y="1976" text-anchor="end" font-size="26" class="an" fill="${C.ink}" fill-opacity=".62">Preview</text>`);
  return o.join("\n"); }
root.PT={toUTC,chart,lunar,sky,kundli,patrika,when,NAK,SIGN,C,frame,esc};
})(typeof window!=="undefined"?window:globalThis);
