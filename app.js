'use strict';
/* Mon assiette : tout se passe dans le téléphone, rien n'est envoyé sauf les recherches Open Food Facts. */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nb=(x,d=0)=>x==null?'–':x.toLocaleString('fr-FR',{maximumFractionDigits:d});
const lire=s=>{const x=parseFloat(String(s??'').replace(/\s/g,'').replace(',','.'));return isFinite(x)?x:null};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const jourStr=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const versDate=s=>{const[a,m,j]=s.split('-').map(Number);return new Date(a,m-1,j,12)};
const decale=(s,n)=>{const d=versDate(s);d.setDate(d.getDate()+n);return jourStr(d)};
const APERCU=window.self!==window.top||!!window.claude||/claude/.test(location.hostname);

/* ---------- nutriments : [nom, unité, décimales, référence par jour] ---------- */
const NUT=[['Calories','kcal',0],['Protéines','g',1],['Glucides','g',1],['Lipides','g',1],['dont sucres','g',1,90],['Fibres','g',1,30],['dont graisses saturées','g',1,20],['Sel','g',2,6],['Oméga-3 (EPA + DHA)','g',2,.5],['Calcium','mg',0,800],['Fer','mg',1,14],['Iode','µg',0,150],['Magnésium','mg',0,375],['Potassium','mg',0,2000],['Zinc','mg',1,10],['Vitamine A','µg',0,800],['Vitamine D','µg',1,5],['Vitamine E','mg',1,12],['Vitamine C','mg',0,80],['Vitamine B1','mg',2,1.1],['Vitamine B2','mg',2,1.4],['Vitamine B3','mg',1,16],['Vitamine B6','mg',2,1.4],['Vitamine B9','µg',0,200],['Vitamine B12','µg',1,2.5]];
const REPAS=[['petitdej','Petit déjeuner',.25],['dejeuner','Déjeuner',.35],['gouter','Goûter',.1],['diner','Dîner',.3]];
const nomRepas=r=>REPAS.find(x=>x[0]===r)[1];

/* ---------- sauvegarde ---------- */
const CLE='mon-assiette-v1';
const VIDE=()=>({v:1,profil:{},poids:[],jours:{},produits:[],recettes:[],stock:[],courses:[],sport:[],reperes:false,manuel:null});
let S=VIDE(),demande=false;
try{const t=localStorage.getItem(CLE);if(t)S=Object.assign(VIDE(),JSON.parse(t))}catch{}
function garder(){
  try{localStorage.setItem(CLE,JSON.stringify(S))}catch{toast('Sauvegarde impossible sur cet appareil')}
  if(!demande&&navigator.storage?.persist){demande=true;navigator.storage.persist().catch(()=>{})}
}

/* Produits de marque déjà vus : ils ressortent tout de suite à la recherche suivante, même hors connexion. */
let VUS=[];try{VUS=JSON.parse(localStorage.getItem('mon-assiette-vus'))||[]}catch{}
function memoriser(l){const c=new Set(l.map(p=>p.code));VUS=[...l.filter(p=>complet(p.v)),...VUS.filter(p=>!c.has(p.code))].slice(0,400);try{localStorage.setItem('mon-assiette-vus',JSON.stringify(VUS))}catch{}}

/* ---------- aliments et recherche ---------- */
const VIDES=new Set('de du des la le les l d a au aux en un une'.split(' '));
const mots=s=>s.toLowerCase().replace(/œ/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/[^a-z0-9]+/).filter(Boolean).map(m=>m.length>3?m.replace(/[sx]$/,''):m);
const cle=s=>mots(s).filter(m=>!VIDES.has(m));
const BASE=new Map();
{const c=new Map(COMMUNS.map((x,i)=>[x[0],[...x,i]]));
 for(const r of CIQUAL){const k=c.get(r[0]),[,n,m,...v]=r;
  BASE.set('c:'+r[0],{id:'c:'+r[0],n:k?k[1]:n,d:k?n:'',v,m:m?{[m]:100}:{},u:k?.[2],q:k?.[3]||100,rang:k?k[4]:-1,t:cle(k?k[1]:n),t2:k?cle(n):[]})}}
const prodVersAlim=p=>({id:(p.id?'p:'+p.id:'o:'+p.code),n:p.n,d:p.marque||(p.id?'Mon produit':'Marque non précisée'),pr:p,v:p.v,m:{},u:p.q&&p.q!==100?'portion':'',q:p.q||100,mien:p.id?1:0,vu:p.id?0:1,t:cle(p.n+' '+(p.marque||'')),t2:[]});
const ajout=(tot,v,g)=>{for(let i=0;i<NUT.length;i++)if(v[i]!=null)tot[i]+=v[i]*g/100};
function recVersAlim(r){
  const tot=NUT.map(()=>0),trou=NUT.map(()=>0),m={};let g=0;
  for(const i of r.i){const a=r.mien?{v:i[4],m:i[5]||{}}:BASE.get('c:'+i[0]);g+=i[1];ajout(tot,a.v,i[1]);NUT.forEach((_,k)=>{if(a.v[k]==null)trou[k]++});for(const c in a.m)m[c]=(m[c]||0)+a.m[c]*i[1]/100}
  for(const c in m)m[c]=m[c]*100/g;
  return{id:'r:'+r.id,n:r.n,d:'Recette',v:tot.map((x,k)=>trou[k]===r.i.length?null:x*100/g),m,u:'portion',q:g/r.p,pt:g/r.p,rec:r,mien:r.mien,t:cle(r.n),t2:[]};
}
const toutesRecettes=()=>[...S.recettes.map(r=>({...r,mien:1})),...RECETTES];
function alim(id){
  if(id.startsWith('c:'))return BASE.get(id);
  if(id.startsWith('p:')){const p=S.produits.find(p=>'p:'+p.id===id);return p&&prodVersAlim(p)}
  if(id.startsWith('o:')){const p=VUS.find(p=>'o:'+p.code===id);return p&&prodVersAlim(p)}
  const r=toutesRecettes().find(r=>'r:'+r.id===id);return r&&recVersAlim(r);
}
function chercher(q,max=40,sansRecettes,sansMarques){
  const w=cle(q);if(!w.length)return[];
  const out=[],essai=a=>{
    let s=0;for(const x of w){const e=a.t.includes(x);if(e)s+=20;else if(a.t.some(y=>y.startsWith(x)))s+=8;else if(a.t2.some(y=>y.startsWith(x)))s+=1;else return}
    if(a.t[0]?.startsWith(w[0]))s+=30;if(a.t.length===w.length)s+=30;
    if(a.mien)s+=60;else if(a.vu)s+=a.pr.g?-20:25+(a.pr.r||0)*.2;else if(a.rang>=0)s+=70-a.rang*.05;else s-=a.n.length/5;
    if(a.rec&&!a.mien)s-=20;out.push([s,a])};
  S.produits.forEach(p=>essai(prodVersAlim(p)));if(!sansMarques){const c=new Set(S.produits.map(p=>p.code));VUS.forEach(p=>c.has(p.code)||essai(prodVersAlim(p)))}if(!sansRecettes)toutesRecettes().forEach(r=>essai(recVersAlim(r)));BASE.forEach(essai);
  return out.sort((a,b)=>b[0]-a[0]).slice(0,max).map(x=>x[1]);
}
function recents(max=14,sansRecettes){
  const vus=new Set,out=[];
  for(const j of Object.keys(S.jours).sort().reverse().slice(0,40))for(const[r]of REPAS.slice().reverse())for(const e of(S.jours[j][r]||[]).slice().reverse()){
    if(vus.has(e.id)||(sansRecettes&&e.pt))continue;vus.add(e.id);const a=alim(e.id);if(a)out.push({...a,der:e.g});if(out.length>=max)return out}
  return out;
}

/* ---------- calculs ---------- */
const total=es=>{const t=NUT.map(()=>0);t.trou=NUT.map(()=>false);t.m={};for(const e of es){ajout(t,e.v,e.g);NUT.forEach((_,i)=>{if(e.v[i]==null)t.trou[i]=true});for(const c in e.m||{})t.m[c]=(t.m[c]||0)+e.m[c]*e.g/100}return t};
const duJour=j=>REPAS.flatMap(([r])=>S.jours[j]?.[r]||[]);
const poidsActuel=()=>S.poids.length?S.poids.slice().sort((a,b)=>a.d<b.d?-1:1).at(-1).kg:null;
const imc=kg=>S.profil.taille&&kg?kg/(S.profil.taille/100)**2:null;
/* Repères : dépense de repos par Mifflin-St Jeor, puis répartition dans les fourchettes de l'Anses. */
function reperes(){
  if(!S.reperes)return null;
  const p=S.profil,kg=poidsActuel(),age=p.naissance?new Date().getFullYear()-p.naissance:null;
  const manque=[!p.sexe&&'sexe',!age&&'année de naissance',!p.taille&&'taille',!kg&&'poids'].filter(Boolean);
  if(manque.length)return{manque};
  if(age<18)return{refus:"Les repères ne sont pas prévus avant 18 ans : parles-en avec un médecin."};
  const repos=10*kg+6.25*p.taille-5*age+(p.sexe==='h'?5:-161),dep=repos*(+p.activite||1.4);
  let k=dep,avis='';
  if(p.but==='perdre'){
    if(imc(kg)<18.5||(p.cible&&imc(p.cible)<18.5))avis="Aucune baisse n'est proposée : le poids actuel ou visé est sous le seuil de corpulence normale. Vois ça avec un médecin.";
    else k=Math.max(repos,dep*.85)}
  if(p.but==='prendre')k=dep*1.1;
  k=Math.round(k/10)*10;
  let prot=Math.min(Math.max(k*.18/4,.83*kg),k*.2/4),lip=k*.35/9;
  const calc={k,p:prot,l:lip,g:(k-prot*4-lip*9)/4,repos,dep,avis};
  return S.manuel?{...calc,...S.manuel,avis,main:1}:calc;
}

/* ---------- affichage de base ---------- */
const IC={cal:'<rect x="4" y="6" width="16" height="14" rx="3"/><path d="M4 11h16M8 3v4M16 3v4"/>',plus:'<path d="M12 5v14M5 12h14"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',g:'<path d="M15 5l-7 7 7 7"/>',d:'<path d="M9 5l7 7-7 7"/>',loupe:'<circle cx="11" cy="11" r="6.500"/><path d="M16 16l5 5"/>',scan:'<path d="M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M8 9v6M11 9v6M13.500 9v6M16 9v6"/>',photo:'<path d="M4 8h4l1.500-2h5L16 8h4v11H4z"/><circle cx="12" cy="13" r="3"/>',txt:'<path d="M4 6h16M4 11h16M4 16h9"/>',crayon:'<path d="M4 20l1-4L16 5l3 3L8 19z"/>',sup:'<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>'};
const ic=n=>`<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const bi=(a,i,l,x='',c='')=>`<button class="ic ${c}" data-a="${a}" ${x} aria-label="${esc(l)}">${ic(i)}</button>`;
let minuteur;function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(minuteur);minuteur=setTimeout(()=>e.classList.remove('on'),2600);
  if($('#sheet').open)$('#sheet').append(e);else document.body.append(e)}
function part(cx,cy,r,a,b){if(b-a>=.9999)return`<circle cx="${cx}" cy="${cy}" r="${r}"/>`;const p=t=>[cx+r*Math.sin(t*2*Math.PI),cy-r*Math.cos(t*2*Math.PI)].map(x=>x.toFixed(2)).join(' ');return`<path d="M${cx} ${cy}L${p(a)}A${r} ${r} 0 ${b-a>.5?1:0} 1 ${p(b)}Z"/>`}
function assiette(parts,{avance,titre='',cl='ass'}={}){
  const s=parts.reduce((t,p)=>t+p.v,0);let a=0;
  const w=s?parts.filter(p=>p.v>0).map(p=>{const b=a+p.v/s,o=`<g fill="${p.c}">${part(50,50,29,a,b)}</g>`;a=b;return o}).join(''):'';
  const c=2*Math.PI*44;
  return`<svg class="${cl}" viewBox="0 0 100 100" role="img" aria-label="${esc(titre)}"><circle cx="50" cy="52" r="47" fill="#2a153030"/><circle cx="50" cy="50" r="47" fill="#fffaf0"/><circle cx="50" cy="50" r="33" fill="#f3e9da"/><circle cx="50" cy="50" r="31.500" fill="#fffdf8"/>${w}${s?'<circle cx="50" cy="50" r="29" fill="none" stroke="#fffdf8" stroke-width="1"/>':''}${avance!=null?`<circle cx="50" cy="50" r="44" fill="none" stroke="#2a1530" stroke-width="3.500" stroke-linecap="round" stroke-dasharray="${(c*Math.min(1,avance)).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 50 50)"/>`:''}</svg>`;
}
const TEINTES={tomate:'#d8432e',lentille:'#c98235',riz:'#f1dfb4',brocoli:'#56803a',saumon:'#f08a6c',coco:'#f7efe2',oignon:'#c79bb8',ail:'#eadfc8',citron:'#f6cf3b',feta:'#efe8dc',concombre:'#9cc27a',poivron:'#c9341f',mais:'#f5bd2e',pate:'#ecc77a',thon:'#cf9a86',oeuf:'#f7b92f',champignon:'#b79a80',epinard:'#3f6b34',emmental:'#f3cf6e',avoine:'#d9bd8d',lait:'#f7f3ea',banane:'#f3db76',myrtille:'#4c4a86',amande:'#a86f43',pain:'#b97b3f',avocat:'#a5bf5a',tofu:'#efe2c6',carotte:'#ee8431',cabillaud:'#f2ddd0',poireau:'#8db05e',butternut:'#eda040',quinoa:'#dcc08a',sardine:'#8d9aa8',crevette:'#f4977c',courgette:'#77a04b',aubergine:'#57316b',salade:'#86b052',sarrasin:'#8a6a52',houmous:'#dfbf87',framboise:'#cf3057',noix:'#9a6a40',fraise:'#dd3340',chia:'#5b5560',soja:'#eadfca',poulet:'#e6b483',beurre:'#f5d568',betterave:'#8f1f4d',maquereau:'#76889c',persil:'#4d8a3c'};
const teinte=k=>TEINTES[cle(k)[0]]||(/terre/.test(k)?'#e9c465':/patate/.test(k)?'#e5803a':/chiche/.test(k)?'#dbb067':/haricot/.test(k)?'#8e3b2f':/chou/.test(k)?'#efe6cf':/fromage/.test(k)?'#f6efe2':/graine/.test(k)?'#6f8a4a':'#cdb48f');
const plat=r=>assiette(r.i.filter(i=>!i[4]||r.mien).map(i=>({v:i[1],c:teinte(r.mien?i[2]:i[3])})),{titre:'Ingrédients de '+r.n,cl:''});

/* ---------- panneaux ---------- */
const pile=[];
function ouvrir(titre,html,opt={}){pile.push({titre,html,opt});peindre()}
function peindre(){
  const d=$('#sheet'),f=pile.at(-1);couperCamera();
  document.body.append($('#toast'));
  if(!f){if(d.open)d.close();rendre();return}
  d.className=f.opt.haut?'haut':'';
  d.innerHTML=`<div class="tete">${pile.length>1?bi('retour','g','Retour'):''}<h2>${esc(f.titre)}</h2>${f.opt.suite?bi('rescan','scan','Scanner un autre produit'):''}${bi('fermer','x','Fermer')}</div><div class="corps">${typeof f.html==='function'?f.html():f.html}</div>`;
  if(!d.open)d.showModal();d.scrollTop=0;f.opt.pret?.();
}
const retour=()=>{pile.pop();peindre()},fermer=()=>{pile.length=0;peindre()};
$('#sheet').addEventListener('cancel',e=>{e.preventDefault();retour()});
$('#sheet').addEventListener('close',()=>{if(pile.length){pile.length=0;couperCamera();rendre()}});
$('#sheet').addEventListener('click',e=>{if(e.target===e.currentTarget)fermer()});

/* ---------- journal ---------- */
let jour=jourStr();
const nomJour=j=>j===jourStr()?"Aujourd'hui":j===decale(jourStr(),-1)?'Hier':versDate(j).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}).replace(/^./,c=>c.toUpperCase());
const qte=e=>e.pt?`${nb(e.g/e.pt,2)} portion${e.g/e.pt>=2?'s':''}`:nb(e.g,1)+' g';
const macros=[['g','Glucides',2,'var(--g)',4],['p','Protéines',1,'var(--p)',4],['l','Lipides',3,'var(--l)',9]];
/* Dessins des repas : tasse, couverts, pomme, bol sous la lune */
const DESSIN={
petitdej:['#ffd45c','<path d="M18 13c-2-2 2-3.500 0-6M26 13c-2-2 2-3.500 0-6" fill="none" stroke="#2a1530" stroke-width="2.200" stroke-linecap="round" opacity=".55"/><path d="M33 20h3a5 5 0 0 1 0 10h-4" fill="none" stroke="#fff" stroke-width="3.500"/><path d="M10 17h24v11a9 9 0 0 1-9 9h-6a9 9 0 0 1-9-9z" fill="#fff"/><path d="M10 17h24v4H10z" fill="#7a4a2b"/><path d="M8 40h28" stroke="#d8432e" stroke-width="3" stroke-linecap="round"/>'],
dejeuner:['#a9c98b','<circle cx="24" cy="24" r="12.500" fill="#fff"/><circle cx="24" cy="24" r="8" fill="#eef3e6"/><path d="M19 26c0-5 5-7 9-7 1 5-2 9-6 9-2 0-3-1-3-2z" fill="#56803a"/><circle cx="27" cy="27.500" r="2.800" fill="#d8432e"/><path d="M5 11v7a2.500 2.500 0 0 0 5 0v-7M7.500 11v26" fill="none" stroke="#2a1530" stroke-width="2.200" stroke-linecap="round"/><path d="M41 37V11c-3 2-4 6-4 13h4" fill="#2a1530" stroke="#2a1530" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>'],
gouter:['#ffc3a8','<path d="M24 17c-3-3-13-3-13 8 0 8 5 14 9 14 2 0 2.500-1 4-1s2 1 4 1c4 0 9-6 9-14 0-11-10-11-13-8z" fill="#d8432e"/><path d="M16 22c-1.500 1.500-1.700 4-1 6" fill="none" stroke="#fff" stroke-width="2.500" stroke-linecap="round" opacity=".7"/><path d="M24 17c0-4 1-6 3-8" fill="none" stroke="#7a4a2b" stroke-width="2.600" stroke-linecap="round"/><path d="M27 13c2-4 6-5 9-4-1 4-5 6-9 4z" fill="#56803a"/>'],
diner:['#6b4a8f','<path d="M36 5a7 7 0 1 0 6 11 8 8 0 0 1-6-11z" fill="#ffd45c"/><circle cx="8" cy="11" r="1.300" fill="#fff3d6"/><circle cx="26" cy="6" r="1.300" fill="#fff3d6"/><path d="M17 19c-2-2 2-3 0-5.500M24 19c-2-2 2-3 0-5.500" fill="none" stroke="#fff3d6" stroke-width="2.200" stroke-linecap="round" opacity=".8"/><ellipse cx="22" cy="25" rx="15" ry="3.500" fill="#f0a028"/><path d="M7 25h30c0 8-5 13-10 14H17C12 38 7 33 7 25z" fill="#fff"/><path d="M7 25h30c0 1.500-.2 3-.5 4h-29C7.200 28 7 26.500 7 25z" fill="#f3e0c4"/>']};
const icRepas=r=>`<svg class="icr" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="14" fill="${DESSIN[r][0]}"/>${DESSIN[r][1]}</svg>`;
// Toujours assez court pour tenir sur une ligne : « Aujourd'hui », « Hier », « Mercredi 30 déc. »
const titreJour=j=>{const a=jourStr();if(j===a||j===decale(a,-1))return nomJour(j);const d=versDate(j),an=d.getFullYear()!==new Date().getFullYear(),t=(o)=>d.toLocaleDateString('fr-FR',o);
  return maj1(t({weekday:an?'short':'long'}))+' '+t({day:'numeric',month:'short',...(an?{year:'numeric'}:{})})};
const maj1=s=>s[0].toUpperCase()+s.slice(1);
const dateLongue=j=>versDate(j).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});
/* Bandeau de 28 jours, fini aujourd'hui, ou autour d'un jour plus ancien choisi au calendrier */
function semaines(){
  const a=jourStr(),fin=jour>decale(a,-27)?a:decale(jour,13);
  return`<div class="sem" role="group" aria-label="Choisir le jour">${Array.from({length:28},(_,i)=>decale(fin,i-27)).map(j=>{const d=versDate(j),x=duJour(j).length;
    return`<button data-a="jour" data-j="${j}" ${j===jour?'aria-current="date"':''} aria-label="${dateLongue(j)}${x?', repas notés':''}"><span>${j===a?'auj.':d.toLocaleDateString('fr-FR',{weekday:'short'}).replace('.','')}</span><b class="num">${d.getDate()}</b><i${x?' class="on"':''}></i></button>`}).join('')}</div>`;
}
function vJournal(){
  const t=total(duJour(jour)),R=reperes(),ok=R?.k,reste=ok?R.k-t[0]:0,a=jourStr();
  return`<header class="nappe"><div class="in">
  <div class="li"><div class="grow"><h1 class="une">${esc(titreJour(jour))}</h1><p class="pt une">${jour===a?dateLongue(a):`<button class="retj" data-a="jour" data-j="${a}">Revenir à aujourd'hui</button>`}</p></div><span class="calb">${bi('calendrier','cal','Choisir une date dans le calendrier')}<input type="date" id="cal" value="${jour}" max="${a}" tabindex="-1" aria-hidden="true"></span></div>
  ${semaines()}
  <div class="jour"><div><div class="gros num">${nb(t[0])}</div><b>kcal mangées</b>${ok?`<p class="pt">${reste>=0?`${nb(reste)} sous ton repère de ${nb(R.k)}`:`${nb(-reste)} au-dessus de ton repère de ${nb(R.k)}`}</p>`:t[0]?'':'<p class="pt">Assiette vide pour le moment.</p>'}</div>
  ${assiette(macros.map(m=>({v:t[m[2]]*m[4],c:m[3]})),{avance:ok?t[0]/R.k:null,titre:'Part des glucides, protéines et lipides dans les calories'})}</div>
  <div class="mac">${macros.map(m=>`<div><b class="num">${nb(t[m[2]])} g</b><span class="pt"><i style="background:${m[3]}"></i>${m[1]}</span>${ok?`<div class="jauge"><span style="width:${Math.min(100,t[m[2]]/R[m[0]]*100)}%;background:${m[3]}"></span></div><span class="pt num">sur ${nb(R[m[0]])} g</span>`:''}</div>`).join('')}</div>
  </div></header>
  <div class="in rps">${REPAS.map(([r,n,f])=>{const es=S.jours[jour]?.[r]||[],k=total(es)[0];
    return`<section class="repas"><h2><a class="rpb" href="#repas-${r}" data-a="repas" data-r="${r}">${icRepas(r)}<span class="rpt"><b class="rpn">${n}${ic('d')}</b><span class="num">${es.length?`<b>${nb(k)} kcal</b>`:'<span class="pt">Rien de noté</span>'}${ok?`<span class="pt"> · repère ${nb(R.k*f)}</span>`:''}</span>${es.length?`<span class="pt rpl">${esc(es.map(e=>e.n).join(', '))}</span>`:''}</span></a></h2>${bi('ajouter','plus','Ajouter au '+n.toLowerCase(),`data-r="${r}"`,'plus')}</section>`}).join('')}
  ${t[0]?plusLoin(t):''}</div>`;
}
/* Trois repères de santé publique, les mêmes pour tous les adultes : 5 portions de 80 g, 30 g de fibres, 6 g de sel */
function plusLoin(t){
  const L=[['Fruits et légumes',(t.m.f||0)/80,5,x=>`${nb(x,1)} <small>portion${x>=2?'s':''}</small>`,'sur 5','var(--l)',0],['Fibres',t[5],30,x=>nb(x)+' <small>g</small>','sur 30 g','var(--g)',t.trou[5]],['Sel',t[7],6,x=>nb(x,1)+' <small>g</small>','6 g au plus','var(--doux)',t.trou[7]]];
  return`<button class="loin" data-a="details"><span class="li entre"><b class="rpn">Au-delà des calories</b>${ic('d')}</span><span class="tr3">${L.map(([n,x,ref,f,sur,c,trou])=>`<span><span class="pt">${n}</span><b class="num">${trou?'≥ ':''}${f(x)}</b><span class="jauge"><span style="width:${Math.min(100,x/ref*100)}%;background:${c}"></span></span><span class="pt num">${sur}</span></span>`).join('')}</span><span class="pt">Vitamines, minéraux, et où les trouver</span></button>`;
}
/* Page d'un repas */
function vRepas(r){
  const[,n,f]=REPAS.find(x=>x[0]===r),es=S.jours[jour]?.[r]||[],t=total(es),R=reperes(),ok=R?.k,k=macros.reduce((s,m)=>s+t[m[2]]*m[4],0),hier=!es.length&&S.jours[decale(jour,-1)]?.[r]?.length,bas=n.toLowerCase();
  return`<header class="nappe"><div class="in"><button class="ret" data-a="accueil">${ic('g')}Journal</button>
  <div class="li rpe">${icRepas(r)}<div class="grow"><h1>${n}</h1><p class="pt">${esc(nomJour(jour))}</p></div></div>
  ${es.length?`<div class="li" style="align-items:baseline;gap:8px;margin-top:16px"><span class="gros num">${nb(t[0])}</span><b>kcal</b>${ok?`<span class="pt num">repère ${nb(R.k*f)}</span>`:''}</div>
  <div class="bande" role="img" aria-label="Part des glucides, protéines et lipides dans les calories">${macros.map(m=>`<span style="flex:${k?t[m[2]]*m[4]/k:0};background:${m[3]}"></span>`).join('')}</div>
  <div class="mac">${macros.map(m=>`<div><b class="num">${nb(t[m[2]])} g</b><span class="pt"><i style="background:${m[3]}"></i>${m[1]}</span></div>`).join('')}</div>`:''}</div></header>
  <div class="in rpp">${es.length?`<h2>${es.length} aliment${es.length>1?'s':''}</h2><div class="liste">${es.map((e,i)=>`<button class="prod" data-a="entree" data-r="${r}" data-i="${i}">${vignette(alim(e.id)||{n:e.n,t:cle(e.n),m:e.m||{}})}<span><b class="nomp">${esc(e.n)}</b><span class="pt num">${qte(e)}</span></span><span class="num kc"><b>${nb(e.v[0]*e.g/100)}</b><span class="pt">kcal</span></span></button>`).join('')}</div>`:`<p class="vide">Rien de noté pour ce ${bas}.</p>`}
  <button class="btn plein" data-a="ajouter" data-r="${r}">Ajouter un aliment</button><button class="btn sec plein scs" data-a="scannerRepas" data-r="${r}">${ic('scan')}Scanner un produit</button>
  ${hier?`<button class="btn sec plein" data-a="hier" data-r="${r}">Reprendre celui de la veille</button>`:''}${es.length?`<button class="txt" data-a="details" data-r="${r}">Voir les vitamines et minéraux de ce repas</button>`:''}</div>`;
}
const SOURCES={1:'Œufs, poisson, viande, légumes secs, tofu',5:'Légumes secs, pain complet, fruits, légumes',8:'Sardine, maquereau, saumon, hareng',9:'Laitages, sardines avec arêtes, amandes, eaux calciques',10:'Boudin noir, viande rouge, lentilles, tofu',11:'Poisson, fruits de mer, laitages, sel iodé',12:'Oléagineux, chocolat noir, céréales complètes',13:'Légumes secs, pomme de terre, banane, épinards',14:'Viande, huîtres, fromage, légumes secs',15:'Foie, carotte, patate douce, beurre',16:'Poisson gras, jaune d’œuf, et le soleil',17:'Huile de tournesol ou de colza, amandes, noisettes',18:'Kiwi, agrumes, poivron, brocoli',19:'Porc, céréales complètes, légumes secs',20:'Laitages, œufs, foie, amandes',21:'Volaille, poisson, viande, céréales complètes',22:'Volaille, poisson, pomme de terre, banane',23:'Légumes verts, légumes secs, foie',24:'Viande, poisson, œufs, laitages'};
const GROUPES=[['L’essentiel',[0,1,2,4,3,6,8,5,7]],['Minéraux',[9,10,11,12,13,14]],['Vitamines',[15,16,17,18,19,20,21,22,23,24]]],MAXI=new Set([4,6,7]);
/* Détail lisible : une valeur, sa référence pour une journée, et les aliments qui en apportent */
function lignesNut(t,n=1){return GROUPES.map(([g,L])=>`<section><h3>${g}</h3><div class="liste">${L.map(i=>{const x=NUT[i],v=t[i]/n,vide=t.trou?.[i]&&!t[i];
  return`<div class="nut"><span${/^dont/.test(x[0])?' style="padding-left:16px"':''}>${x[0]}${SOURCES[i]?`<span class="pt">${SOURCES[i]}</span>`:''}</span><span class="nuv num"><b>${vide?'non connu':(t.trou?.[i]?'≥ ':'')+nb(v,x[2])+' '+x[1]}</b>${x[3]?`<span class="pt">${MAXI.has(i)?`${nb(x[3],1)} ${x[1]} au plus`:`sur ${nb(x[3],1)} ${x[1]}`}</span>`:''}</span>${x[3]?`<div class="jauge"><span style="width:${Math.min(100,v/x[3]*100)}%;background:${MAXI.has(i)?'var(--doux)':'var(--l)'}"></span></div>`:''}</div>`}).join('')}</div></section>`).join('')}
const AIDE='<p class="pt">La barre verte est pleine quand la référence d’une journée est atteinte. La grise montre un maximum conseillé. Pas besoin de tout remplir chaque jour : c’est la moyenne sur la semaine qui compte. « ≥ » veut dire « au moins », car certains produits n’indiquent pas cette valeur.</p>';

/* ---------- ajout d'aliments ---------- */
let choix=null; // {titre, cb(aliment,g), sansRecettes}
const NS={a:'#038141',b:'#5f8f1c',c:'#e0ac00',d:'#e07600',e:'#d63a10'};
const grade=p=>NS[p?.ns]?`<span class="ns"><i style="background:${NS[p.ns]}">${p.ns.toUpperCase()}</i>Nutri-Score</span>`:'';
const TCAT={f:'#7aa953',s:'#c98235',p:'#7f9bb0',v:'#c4604c',c:'#b8483f',n:'#a5713f'};
const vignette=a=>a.pr?`<span class="vig ph" data-l="${esc((a.pr.marque||a.n)[0].toUpperCase())}">${a.pr.im?`<img src="${esc(a.pr.im)}" alt="" loading="lazy" data-img>`:''}</span>`:`<span class="vig">${a.rec?plat(a.rec):assiette([{v:1,c:TEINTES[a.t[0]]||TCAT[Object.keys(a.m)[0]]||teinte(a.n)}],{cl:''})}</span>`;
const ligneAlim=(a,act='choisir')=>{const k=a.pt?a.v[0]*a.pt/100:a.v[0];return`<button class="prod" data-a="${act}" data-id="${esc(a.id)}">${vignette(a)}<span><b class="nomp">${esc(a.n)}</b>${a.d?`<span class="pt">${esc(a.d)}</span>`:''}${grade(a.pr)}</span><span class="num kc">${k==null?'':`<b>${nb(k)}</b><span class="pt">kcal<br>${a.pt?'la portion':'pour 100 g'}</span>`}</span></button>`};
document.addEventListener('error',e=>{if(e.target.matches?.('[data-img]'))e.target.remove()},true); // photo absente : on garde l'emplacement vide

/* Recherche : les aliments locaux à chaque lettre, les marques après une courte pause ou avec la loupe. */
const RAP=new Map();let rapKO=0;
/* La recherche rapide ne lit que le nom des produits. On demande donc aussi « le reste dans le nom, ces mots dans la marque »,
   avec les écritures présentes dans leur base : carrefour, Carrefour, CARREFOUR, fleury-michon… */
function requeteMarque(q){
  const w=q.replace(/[^\p{L}\p{N} ]+/gu,' ').trim().split(/\s+/).filter(m=>!/^(AND|OR|NOT|TO)$/.test(m)),n=w.length,d=[w.join(' ')];
  const nu=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,''),maj=m=>m[0].toUpperCase()+m.slice(1);
  if(n>1&&n<7)for(const k of n>2?[1,2]:[1])for(const[b,x]of[[w.slice(n-k),w.slice(0,n-k)],[w.slice(0,k),w.slice(k)]]){
    if(!cle(x.join(' ')).length||!cle(b.join(' ')).length)continue;const m=b.join(' ').toLowerCase();
    d.push(`${x.join(' ')} (${[...new Set([nu(m).replace(/ /g,'-'),m,maj(m),m.split(' ').map(maj).join(' '),m.toUpperCase()])].map(v=>`brands:"xx:${v}"`).join(' OR ')})`)}
  return d.length>1?d.map(x=>`(${x})`).join(' OR '):d[0];
}
async function marques(q,force){
  const w=cle(q),k=(force?'+':'')+w.join(' ');if(RAP.has(k))return RAP.get(k);
  // Deux listes : les plus proches du texte, et les plus scannés parmi ceux vendus en France.
  const lance=(x,plus='')=>appel(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(x)}&langs=fr,en&page_size=40${plus}&fields=code,product_name,product_name_fr,brands,nutriments,serving_quantity,nutriscore_grade,nova_group,additives_n,countries,unique_scans_n,image_front_small_url,image_small_url,selected_images`,6000).then(d=>d.hits||[],()=>null);
  const rapide=async()=>{if(rapKO>1)return null;const x=requeteMarque(q),[a,b]=await Promise.all([lance(x,'&boost_phrase=true'),lance(`(${x}) countries:"en:france"`,'&sort_by=-unique_scans_n')]);
    if(!a&&!b){rapKO++;return null}rapKO=0;return[...a||[],...b||[]]};
  // Loupe ou Entrée : on interroge aussi la recherche complète, qui lit tous les champs mais répond moins vite.
  const complete=()=>appel(`${OFF}/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=30&sort_by=unique_scans_n&fields=${CHAMPS},countries_tags,unique_scans_n`).then(d=>d.products||[],()=>null);
  const[x,y]=await Promise.all([rapide(),force?complete():null]);
  if(!x&&!y){if(force)throw Error('réseau');return null}
  const vus=new Set,l=[...x||[],...y||[]].filter(p=>p.code&&!vus.has(String(p.code))&&vus.add(String(p.code))).map(p=>classer(p,w)).filter(o=>o.n!=='Produit sans nom').sort((a,b)=>a.g-b.g||b.r-a.r);
  const pareil=new Set;for(const o of l){const c=cle(o.n+' '+o.marque).sort().join(' ')+Math.round(o.v[0]);if(pareil.has(c))o.g=1;pareil.add(c)}
  l.sort((a,b)=>a.g-b.g||b.r-a.r);l.length=Math.min(l.length,36);
  if(!force||y)RAP.set(k,l);memoriser(l);return l;
}
/* Ordre des résultats. r : note, du texte le plus proche et du produit le plus courant au moins utile.
   g : 0 pour un produit sûr (vendu en France, marque et valeurs connues, tous les mots trouvés), 1 pour les autres, affichés à part. */
function classer(p,w){
  const o=depuisOFF(p),n=cle(o.n),m=cle(o.marque),a=(t,x)=>t.some(y=>y.startsWith(x)),mn=w.filter(x=>a(n,x)),tous=w.every(x=>a(n,x)||a(m,x)),reste=w.filter(x=>!a(m,x));
  const fr=[].concat(p.countries_tags||p.countries||[]).includes('en:france'),ok=complet(o.v),lointain=/^(6\d|74|75|77|78|79|88|89)\d{11}$/.test(o.code)||o.code.length<8||o.code.length>13; // codes d'Afrique, d'Asie, d'Amérique latine, ou codes invalides
  const debut=reste.length?n.find(x=>!a(m.filter(z=>!w.includes(z)),x))?.startsWith(reste[0]):true;
  o.r=Math.round((tous?40:0)+(debut?14:0)+16*mn.length/Math.max(1,n.length)+15*Math.log10(1+(+p.unique_scans_n||0))+(fr?10:0)+(/^3[0-7]/.test(o.code)?4:0)+(o.marque?8:0)+(ok?8:0)+(o.im?4:0)-(lointain?25:0));
  o.g=fr&&o.marque&&ok&&tous&&!lointain?0:1;return o;
}
function ouvrirAjout(c){choix=c;let q='',tout=false,M=null; // M : {q, l, e}
  ouvrir(c.titre,()=>`<form data-f="cherche" class="rech"><input id="q" type="search" enterkeyhint="search" placeholder="Riz, yaourt, saumon, une marque…" aria-label="Chercher un aliment" autocomplete="off" value="${esc(q)}"><button aria-label="Chercher">${ic('loupe')}</button></form>
  <div class="act"><button data-a="scan">${ic('scan')}Scanner</button><button data-a="etiquette">${ic('photo')}Étiquette</button><button data-a="phrase">${ic('txt')}Phrase</button><button data-a="creer">${ic('crayon')}À la main</button></div><div id="res"></div>`,
  {haut:1,pret(){const i=$('#q'),z=$('#res');let attente;
    const dessine=()=>{
      if(!q.trim()){const l=recents(14,c.sansRecettes);z.innerHTML=l.length?`<h3>Récents</h3><div class="liste">${l.map(a=>ligneAlim(a)).join('')}</div>`:'<p class="pt">Tape un nom : 3 286 aliments bruts ou cuisinés sont dans l’appli, et les produits de marque arrivent d’Open Food Facts.</p>';return}
      const m=M&&M.q===q.trim()?M:null,n=m?.l?.length||0,l=chercher(q,40,c.sansRecettes,n>0),vis=tout||!n?l:l.slice(0,4),deja=new Set(S.produits.map(p=>p.code));
      z.innerHTML=(l.length?`<h3>Dans l'appli</h3><div class="liste">${vis.map(a=>ligneAlim(a)).join('')}</div>${vis.length<l.length?`<button class="txt" id="plusr">Voir ${l.length-vis.length} autres</button>`:''}`:'')
       +`<h3 style="margin-top:${l.length?18:0}px">Produits de marque</h3>`
       +(m?.e==='charge'?'<p class="pt" role="status">Recherche…</p>':'')+(m?.e==='charge'&&!n?'':m?.e==='ko'?`<p class="pt">${APERCU?"Indisponible dans l'aperçu Claude, actif dans l'appli en ligne.":'Open Food Facts ne répond pas. Vérifie ta connexion et touche la loupe.'}</p>`:n?(()=>{const nv=m.l.filter(p=>!deja.has(p.code)),L=g=>nv.filter(p=>!p.g===!g).map(p=>ligneAlim(prodVersAlim(p))).join(''),a=L(0),b=L(1);
        return(a?`<div class="liste">${a}</div>`:nv.length?'':'<p class="pt">Déjà dans tes produits.</p>')+(b?`${a?'<h3 style="margin-top:22px">Autres résultats</h3>':''}<p class="pt">Moins sûrs : marque ou valeurs manquantes, ou produit peu courant en France.</p><div class="liste">${b}</div>`:'')})():m?.l&&m.force?'<p class="pt">Aucun produit trouvé. Essaie avec la marque, ou scanne le code-barres.</p>':'<p class="pt">Touche la loupe pour chercher partout.</p>');
      if($('#plusr'))$('#plusr').onclick=()=>{tout=true;dessine()}};
    const lance=async force=>{const w=q.trim();if(!w||!z.isConnected)return;if(APERCU){M={q:w,e:'ko'};return dessine()}
      M={q:w,e:'charge',l:M?.q===w?M.l:null};dessine();let l,e;try{l=await marques(w,force)}catch{e='ko'}
      if(M?.q!==w||!z.isConnected)return;M={q:w,l:l||(e?null:[]),e,force};dessine()};
    i.oninput=()=>{q=i.value;tout=false;clearTimeout(attente);dessine();if(q.trim().length>=3&&!APERCU)attente=setTimeout(()=>lance(false),500)};
    F.cherche=()=>{q=i.value;clearTimeout(attente);i.blur();lance(true)};dessine()}});
}
/* Points forts et points à surveiller d'un produit de marque, pour 100 g.
   Seuils : niveaux « faible / élevé » d'Open Food Facts (Food Standards Agency) ; fibres et protéines : allégations du règlement européen 1924/2006. */
function analyse(p){
  const v=p.v,b=[],m=[],SE=[[7,'Sel','salt',.3,1.5],[4,'Sucres','sugars',5,12.5],[6,'Graisses saturées','saturated-fat',1.5,5],[3,'Matières grasses','fat',3,20]];
  if(v[5]>=3)b.push(['Fibres',v[5]>=6?'Riche en fibres':'Source de fibres',nb(v[5],1)+' g',0]);
  if(v[0]>0&&v[1]*4/v[0]>=.12)b.push(['Protéines',v[1]*4/v[0]>=.2?'Riche en protéines':'Source de protéines',nb(v[1],1)+' g',0]);
  for(const[i,n,k,lo,hi]of SE){if(v[i]==null)continue;const t=p.nl?.[k]||(v[i]<=lo?'low':v[i]>hi?'high':'moderate'),x=nb(v[i],i===7?2:1)+' g';
    t==='low'?b.push([n,'Faible quantité',x,0]):m.push([n,t==='high'?'Quantité élevée':'Quantité modérée',x,t==='high'?2:1])}
  if(p.nova==4)m.push(['Transformation','Ultra-transformé, groupe NOVA 4','',2]);else if(p.nova)b.push(['Transformation',['','Peu ou pas transformé','Ingrédient de cuisine','Transformé'][p.nova]+`, groupe NOVA ${p.nova}`,'',p.nova==3?1:0]);
  if(p.ad?.length){const l=p.ad.map(a=>[a,ADDITIFS[a.replace(/[ivx]+$/,'')]||ADDITIFS[a]||['']]),pire=Math.max(...l.map(x=>x[1][1]??-1));
    m.push([`${l.length} additif${l.length>1?'s':''}`,l.map(([a,d])=>`${a.replace(/[ivx]+$/,'').toUpperCase()}${d[0]?' '+d[0].toLowerCase():''}${d[1]===2?' (risque élevé de dépasser la dose journalière)':d[1]===1?' (risque modéré de dépasser la dose journalière)':''}`).join(', '),'',pire===2?2:pire===1?1:3])}
  else if(p.nad===0)b.push(['Additifs','Aucun additif dans la liste','',0]);
  if(p.bio)b.push(['Bio','Certifié agriculture biologique','',0]);
  const L=l=>l.sort((x,y)=>y[3]%3-x[3]%3).map(([n,t,x,c])=>`<div class="ana"><span><b>${n}</b><span class="pt">${esc(t)}</span></span><span class="num">${x}</span><i style="background:${['#4c9a4f','#e0900f','#d63a10','#9a929c'][c]}"></i></div>`).join('');
  return(m.length?`<h3>À surveiller</h3><div class="liste">${L(m)}</div>`:'')+(b.length?`<h3 style="margin-top:14px">Points forts</h3><div class="liste">${L(b)}</div>`:'')+'<p class="pt" style="margin-top:10px">Pour 100 g. Données Open Food Facts, additifs évalués par l’EFSA.</p>';
}
const fiche=p=>`<div class="fiche"><span class="vig ph" data-l="${esc((p.marque||p.n)[0].toUpperCase())}">${p.im?`<img src="${esc(p.im)}" alt="" data-img>`:''}</span><span><b>${esc(p.marque||'Marque non précisée')}</b>${NS[p.ns]?`<span class="ech" role="img" aria-label="Nutri-Score ${p.ns.toUpperCase()}">${Object.keys(NS).map(g=>`<i class="${g===p.ns?'on':''}" style="background:${NS[g]}">${g.toUpperCase()}</i>`).join('')}</span><span class="pt">Nutri-Score</span>`:'<span class="pt">Nutri-Score non disponible</span>'}</span></div>`;
function ouvrirQuantite(a,opt={}){ // opt : g, bouton, fin(g), extra
  const suite=viaScan&&!opt.fin;
  const u=a.pt?1:0;let g=opt.g||a.der||a.q||100;
  const R=reperes(),part=choix?.repas&&R?.k?REPAS.find(x=>x[0]===choix.repas)[2]:0;
  let conseil='';
  if(part&&!opt.g){const deja=total(S.jours[jour]?.[choix.repas]||[])[0],libre=R.k*part-deja,x=libre/(a.v[0]/100);
    if(a.pt&&libre>80){const n=Math.min(2,Math.max(.5,Math.round(x/a.pt*4)/4));conseil=`Pour rester vers ton repère de ce repas : ${nb(n,2)} portion${n>=2?'s':''}.`}
    else if(!a.pt&&libre>80&&a.v[0]>40&&x<a.q*2.5)conseil=`Il reste environ ${nb(libre)} kcal sur le repère de ce repas, soit au plus ${nb(Math.round(x/5)*5)} g de cet aliment.`}
  const boutons=a.pt?[[.5,'½ portion'],[1,'1 portion'],[1.5,'1½ portion'],[2,'2 portions']].map(([n,l])=>[n*a.pt,l]):[...(a.u?[[a.q,'1 '+a.u],[a.q*2,'2 × '+a.u]]:[]),...[50,100,150,200].map(x=>[x,x+' g'])];
  ouvrir(a.n,`${a.pr?`<div id="fi">${fiche(a.pr)}</div>`:a.d?`<p class="pt">${esc(a.d)}</p>`:''}<label>${u?'Nombre de portions':'Quantité en grammes (ou ml)'}<input id="g" inputmode="decimal" autocomplete="off" value="${nb(u?g/a.pt:g,2).replace(/\s/g,'')}" style="font:700 28px Gabarito,sans-serif"></label>
  <div class="puces">${boutons.map(b=>`<button data-g="${b[0]}">${esc(b[1])}</button>`).join('')}</div><div id="ap" class="note"></div>${conseil?`<p class="pt">${conseil}</p>`:''}${opt.extra||''}<button class="btn plein" id="ok">${opt.bouton||'Ajouter'}</button>${suite&&choix?.repas?`<button class="btn sec plein scs" id="oks">${ic('scan')}Ajouter et scanner le suivant</button>`:''}${a.pr?`<div id="an2">${a.pr.code?analyse(a.pr):''}</div>`:''}`,
  {suite,pret(){if(a.pr?.code&&!a.pr.maj)completer(a.pr);const i=$('#g'),maj=()=>{const x=lire(i.value);g=x==null?0:u?x*a.pt:x;$('#ap').innerHTML=`<div class="li entre"><b class="gros num" style="font-size:32px">${nb(a.v[0]*g/100)} kcal</b></div><div class="mac" style="margin-top:8px">${macros.map(m=>`<div><b class="num">${nb(a.v[m[2]]*g/100,1)} g</b><span class="pt"><i class="pas" style="background:${m[3]};border-color:transparent"></i>${m[1]}</span></div>`).join('')}</div>`};
    i.oninput=maj;i.onfocus=()=>i.select();maj();
    $$('.puces button',$('#sheet')).forEach(b=>b.onclick=()=>{i.value=nb(u?b.dataset.g/a.pt:+b.dataset.g,2).replace(/\s/g,'');maj()});
    const valide=()=>{if(!(g>0)||g>5000)return toast('Indique une quantité valable');if(a.id.startsWith('o:')){let p=S.produits.find(x=>x.code===a.pr.code);if(!p){p={...a.pr,id:uid()};S.produits.push(p)}garder();a={...prodVersAlim(p),v:a.v}}pile.pop();(opt.fin||choix.cb)(a,g);return true};
    $('#ok').onclick=valide;if($('#oks'))$('#oks').onclick=()=>{const t=a.n;if(valide()){A.scan({},1);toast(`${t} ajouté`)}}}});
}
const entree=(a,g)=>({id:a.id,n:a.n,g,v:a.v,m:a.m,...(a.pt?{pt:a.pt}:{})});
function mettre(r,a,g){((S.jours[jour]??={})[r]??=[]).push(entree(a,g));garder()}

/* phrase libre : « 150 g de riz, 2 œufs et un yaourt » */
const NOMBRES={un:1,une:1,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10,demi:.5,demie:.5};
function analyser(txt){
  return txt.split(/,(?!\d)|[;\n+]|\set\s(?!demi)|\savec\s/i).map(s=>s.trim()).filter(Boolean).map(s=>{
    let r=s.toLowerCase().replace(/œ/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/’/g,"'").replace(/^(du|de la|de l'|des|le|la|les|l')\s*/,''),n=null,m;
    if(m=r.match(/^(\d+)\s*\/\s*(\d+)\s*/)){n=m[1]/m[2];r=r.slice(m[0].length)}
    else if(m=r.match(/^(\d+(?:[.,]\d+)?)\s*/)){n=lire(m[1]);r=r.slice(m[0].length)}
    else if(m=r.match(/^(une?\s+demie?|[a-z]+)[\s-]+/)){const x=m[1].includes('demi')?.5:NOMBRES[m[1]];if(x){n=x;r=r.slice(m[0].length)}}
    let g=null,cu=null;
    if(m=r.match(/^(kg|kilos?|grammes?|gr|g|ml|cl|dl|litres?|l)\b\s*(?:de |d'|du |des )?/)){const f={k:1000,g:1,m:1,c:10,d:100,l:1000}[m[1][0]];if(n!=null)g=n*f;r=r.slice(m[0].length)}
    else if(m=r.match(/^(?:cuilleres?|cuil\.?|c\.?)\s*(?:a\s*)?(soupe|cafe|s|c)\b\.?\s*(?:de |d'|du |des )?/)){cu=m[1][0]==='s'?10:4;r=r.slice(m[0].length)}
    else if(m=r.match(/^(tranches?|pots?|verres?|bols?|boites?|poignees?|assiettes?|parts?|portions?|morceaux?|tasses?|carres?|pots?|filets?|paves?|canettes?)\s+(?:de |d'|du |des )/))r=r.slice(m[0].length);
    let l=[],w=cle(r);while(w.length&&!(l=chercher(w.join(' '),6,false,true)).length)w.pop();
    const a=l[0];if(!a)return{s,l:[]};
    if(cu)g=(n||1)*(a.u===(cu===10?'c. à soupe':'c. à café')?a.q:cu);
    const entier=/^demi-/.test(a.u)?2:/^quart/.test(a.u)?4:1;
    return{s,l,a,g:Math.round((g??(n==null?a.q:n*a.q*entier))*10)/10};
  });
}

/* ---------- caméra et code-barres ---------- */
let flux=null,boucle=0,viaScan=false,dernierCode='',scanSuite=false; // viaScan : le produit affiché vient du scanner
function couperCamera(){boucle++;flux?.getTracks().forEach(t=>t.stop());flux=null}
const script=src=>new Promise((ok,ko)=>{if($(`script[src="${src}"]`)?.dataset.ok)return ok();const s=document.createElement('script');s.src=src;s.onload=()=>{s.dataset.ok=1;ok()};s.onerror=()=>{s.remove();ko(Error('chargement'))};document.head.append(s)});
async function lecteur(){
  if('BarcodeDetector'in window){try{const f=await BarcodeDetector.getSupportedFormats();if(f.includes('ean_13')){const d=new BarcodeDetector({formats:['ean_13','ean_8','upc_a','upc_e'].filter(x=>f.includes(x))});return async v=>(await d.detect(v))[0]?.rawValue}}catch{}}
  await script('zxing.min.js');
  const Z=ZXing,h=new Map([[Z.DecodeHintType.POSSIBLE_FORMATS,[Z.BarcodeFormat.EAN_13,Z.BarcodeFormat.EAN_8,Z.BarcodeFormat.UPC_A,Z.BarcodeFormat.UPC_E]],[Z.DecodeHintType.TRY_HARDER,true]]),r=new Z.MultiFormatReader;r.setHints(h);
  const c=document.createElement('canvas'),x=c.getContext('2d',{willReadFrequently:true});
  return async v=>{c.width=v.videoWidth;c.height=v.videoHeight;x.drawImage(v,0,0);const p=x.getImageData(0,0,c.width,c.height).data,g=new Uint8ClampedArray(c.width*c.height);for(let i=0;i<g.length;i++)g[i]=(p[i*4]+2*p[i*4+1]+p[i*4+2])>>2;
    try{return r.decodeWithState(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.RGBLuminanceSource(g,c.width,c.height)))).getText()}catch{return null}};
}
async function scanner(){
  const moi=++boucle,m=t=>{const e=$('#sm');if(e)e.textContent=t};
  if(APERCU)return m("La caméra ne marche pas dans l'aperçu Claude. Elle s'activera une fois l'appli sur GitHub Pages.");
  if(!navigator.mediaDevices?.getUserMedia)return m('Caméra inaccessible : ouvre l’appli avec une adresse en https.');
  try{const f=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:1280},height:{ideal:720}},audio:false});
    if(moi!==boucle)return f.getTracks().forEach(t=>t.stop());
    flux=f;const v=$('#vid');v.srcObject=f;await v.play();m(scanSuite?'Place le code-barres suivant dans le cadre.':'Place le code-barres dans le cadre.');
    const lit=await lecteur();let ignore=scanSuite?dernierCode:'',vu=Date.now(); // le produit précédent est souvent encore devant la caméra
    while(moi===boucle){if(v.videoWidth){const c=await lit(v).catch(()=>null);if(c&&c===ignore)vu=Date.now();else if(Date.now()-vu>1500)ignore='';if(c&&c!==ignore&&moi===boucle){couperCamera();navigator.vibrate?.(60);return trouverCode(c)}}await new Promise(r=>setTimeout(r,150))}
  }catch(e){if(moi===boucle)m(e.name==='NotAllowedError'?'Autorise la caméra dans les réglages du navigateur, ou tape les chiffres.':'La caméra n’a pas démarré. Tape les chiffres du code-barres.')}
}
const OFF='https://world.openfoodfacts.org',CHAMPS='code,product_name,product_name_fr,brands,serving_quantity,nutriments,nutriscore_grade,nova_group,additives_tags,additives_n,nutrient_levels,labels_tags,image_front_small_url';
function depuisOFF(p){
  const n=p.nutriments||{},v=k=>{const x=lire(n[k+'_100g']);return x==null?null:x},f=(k,m)=>{const x=v(k);return x==null?null:x*m};
  const kcal=v('energy-kcal')??f('energy',1/4.184);
  const texte=x=>typeof x==='string'?x:x&&(x.fr||x.main||Object.values(x)[0])||'',code=String(p.code||'');
  let im=p.image_front_small_url||p.image_small_url||'';const f0=p.selected_images?.front;
  if(!im&&Array.isArray(f0)&&f0.length&&/^\d+$/.test(code)){const x=f0.find(y=>y.lc==='fr')||f0[0],c=code.padStart(13,'0');if(x.rev&&x.lc)im=`https://images.openfoodfacts.org/images/products/${c.slice(0,3)}/${c.slice(3,6)}/${c.slice(6,9)}/${c.slice(9)}/front_${x.lc}.${x.rev}.200.jpg`}
  if(!/^https:\/\/[a-z.]*openfoodfacts\.org\//.test(im))im='';
  return{code,im,ns:/^[a-e]$/.test(p.nutriscore_grade)?p.nutriscore_grade:'',nova:+p.nova_group||0,nad:p.additives_n??null,nl:p.nutrient_levels||null,
   ...(p.additives_tags?{ad:p.additives_tags.map(a=>String(a).replace(/^\w+:/,'')).filter((a,i,t)=>!t.some(b=>b!==a&&b.startsWith(a)&&/^[ivx]+$/.test(b.slice(a.length)))),bio:(p.labels_tags||[]).some(l=>/organic|bio$/.test(l)),maj:1}:{}),
   n:(texte(p.product_name_fr)||texte(p.product_name)||'Produit sans nom').trim(),marque:nomMarque(p.brands),q:lire(p.serving_quantity)||100,
   v:[kcal,v('proteins'),v('carbohydrates'),v('fat'),v('sugars'),v('fiber'),v('saturated-fat'),v('salt'),null,f('calcium',1e3),f('iron',1e3),f('iodine',1e6),f('magnesium',1e3),f('potassium',1e3),f('zinc',1e3),f('vitamin-a',1e6),f('vitamin-d',1e6),f('vitamin-e',1e3),f('vitamin-c',1e3),f('vitamin-b1',1e3),f('vitamin-b2',1e3),f('vitamin-pp',1e3),f('vitamin-b6',1e3),f('vitamin-b9',1e6),f('vitamin-b12',1e6)]};
}
// « xx:garden-gourmet » devient « Garden gourmet » ; sans doublon, deux noms au plus
const nomMarque=b=>{const vu=new Set;return[].concat(b||[]).flatMap(x=>String(x).split(',')).map(x=>x.trim().replace(/^[a-z]{2}:/,'')).map(x=>/^[^A-Z ]+$/.test(x)?x.replace(/-/g,' '):x).filter(x=>{const k=cle(x).join(' ');return x&&!vu.has(k)&&vu.add(k)}).slice(0,2).map(x=>x[0].toUpperCase()+x.slice(1)).join(', ')};
const complet=v=>[0,1,2,3].every(i=>v[i]!=null);
async function appel(u,ms=12000){const c=new AbortController,t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(u,{signal:c.signal});if(r.status===404)return{status:0};if(!r.ok)throw Error(r.status);return await r.json()}finally{clearTimeout(t)}}
async function trouverCode(code){
  code=String(code).replace(/\D/g,'');if(code.length<8)return toast('Ce code est trop court');
  viaScan=true;dernierCode=code;const autre='<button class="btn sec plein" data-a="rescan">Scanner un autre produit</button>';
  const deja=S.produits.find(p=>p.code===code);if(pile.at(-1)?.opt.scan)pile.pop();
  if(deja)return ouvrirQuantite(prodVersAlim(deja));
  ouvrir('Recherche du produit',`<p>Code ${esc(code)}…</p>`);
  let d;try{d=await appel(`${OFF}/api/v2/product/${code}.json?fields=${CHAMPS}`)}catch{pile.pop();return ouvrir('Pas de réponse',`<p>${APERCU?"La recherche de produits de marque est bloquée dans l'aperçu Claude. Elle marchera une fois l'appli en ligne.":'Open Food Facts ne répond pas. Vérifie ta connexion et réessaie.'}</p><button class="btn plein" data-a="creer" data-code="${code}">Remplir à la main</button>${autre}`)}
  pile.pop();
  if(!d.product)return ouvrir('Produit inconnu',`<p>Le code ${esc(code)} n'est pas dans Open Food Facts. Ajoute-le une fois, il sera reconnu ensuite.</p><button class="btn plein" data-a="etiquette" data-code="${code}">Photographier l'étiquette</button><button class="btn sec plein" data-a="creer" data-code="${code}">Remplir à la main</button>${autre}`);
  prendreOFF({...depuisOFF(d.product),code});
}
async function completer(p){ // photo, note et additifs, pour un produit enregistré sans ces détails
  try{const d=await appel(`${OFF}/api/v2/product/${p.code}.json?fields=${CHAMPS}`);if(!d.product)return;const x=depuisOFF(d.product);
    for(const k of['im','ns','nova','nad','nl','ad','bio','maj'])if(x[k]!=null)p[k]=x[k];
    const y=S.produits.find(z=>z.code===p.code);if(y&&y!==p)for(const k of['im','ns','nova','nad','nl','ad','bio','maj'])y[k]=p[k];garder();
    if($('#fi')&&$('.tete h2')?.textContent===p.n){$('#fi').innerHTML=fiche(p);$('#an2').innerHTML=analyse(p)}}catch{}
}
function prendreOFF(p){
  if(!complet(p.v)){formProduit(p,'Il manque des valeurs dans Open Food Facts. Complète avec l’emballage.');return}
  ouvrirQuantite(prodVersAlim(p));
}

/* ---------- étiquette ---------- */
function lireEtiquette(txt){
  const L=txt.toLowerCase().replace(/œ/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\bo(?=[.,]\d)/g,'0').split('\n'),v=NUT.map(()=>null);
  const k=L.join(' ').match(/(\d{1,4}(?:[.,]\d)?)\s*k[ce]a[l1|!i\]]/);if(k)v[0]=lire(k[1]);
  const R=[[6,/satur/],[4,/sucres?|sugar/],[3,/matieres? gras|lipides|^\W*fat\b/],[2,/glucides|carbohydrate/],[5,/fibres?/],[1,/proteines?|protein/],[7,/\bsel\b|\bsalt\b/]];
  for(const l of L)for(const[i,r]of R){const m=l.match(r);if(!m)continue;if(v[i]!=null)break;
    const s=l.slice(m.index+m[0].length).match(/(<|inf)?\s*(\d+(?:[.,]\d+)?)(\s*g)?/);if(!s)break;
    let x=s[1]?0:lire(s[2]);if(!s[1]&&!s[3]&&/\d[.,]?\d*9$/.test(s[2])&&s[2].length>1)x=lire(s[2].slice(0,-1)); // le « g » collé est souvent lu « 9 »
    if(x<=100)v[i]=x;break}
  if(complet(v)&&v[1]*4+v[2]*4+v[3]*9>v[0]*1.3)for(const i of[3,2,1]){const w=v.slice();w[i]/=10;if(Math.abs(w[1]*4+w[2]*4+w[3]*9-v[0])<v[0]*.12+10){v[i]=w[i];break}}
  for(const[a,b]of[[6,3],[4,2]])if(v[a]!=null&&v[b]!=null&&v[a]>v[b]&&v[a]/10<=v[b])v[a]/=10; // virgule perdue
  return v;
}
const ecart=v=>{if(!complet(v))return'';const c=v[1]*4+v[2]*4+v[3]*9+(v[5]||0)*2;return Math.abs(c-v[0])>Math.max(25,v[0]*.2)?`Ces valeurs donnent environ ${nb(c)} kcal, pas ${nb(v[0])}. Vérifie avec l'emballage (l'alcool et les édulcorants expliquent parfois l'écart).`:''};
const FP=[[0,'Calories (kcal)'],[3,'Lipides (g)'],[6,'dont saturés (g)'],[2,'Glucides (g)'],[4,'dont sucres (g)'],[5,'Fibres (g)'],[1,'Protéines (g)'],[7,'Sel (g)']];
function formProduit(p={},info=''){
  const v=p.v||NUT.map(()=>null);
  ouvrir(p.id?'Modifier le produit':'Nouveau produit',`${info?`<p class="note">${esc(info)}</p>`:''}<label>Nom<input id="pn" value="${esc(p.n||'')}" autocomplete="off"></label><label>Marque (facultatif)<input id="pm" value="${esc(p.marque||'')}" autocomplete="off"></label><h3>Valeurs pour 100 g ou 100 ml</h3><div class="gr">${FP.map(([i,l])=>`<label>${l}<input id="v${i}" inputmode="decimal" autocomplete="off" value="${v[i]==null?'':String(Math.round(v[i]*100)/100).replace('.',',')}"></label>`).join('')}</div><label>Portion habituelle (g)<input id="pq" inputmode="decimal" value="${p.q||100}"></label><p id="pe" class="pt"></p><button class="btn plein" id="ok">Enregistrer</button>${p.id?'<button class="txt" id="sup">Supprimer ce produit</button>':''}`,
  {haut:1,pret(){const lis=()=>{const w=v.slice();FP.forEach(([i])=>w[i]=lire($('#v'+i).value));return w},maj=()=>$('#pe').textContent=ecart(lis());
    $$('.gr input',$('#sheet')).forEach(i=>i.oninput=maj);maj();
    if(p.id)$('#sup').onclick=()=>{S.produits=S.produits.filter(x=>x.id!==p.id);garder();toast('Produit supprimé');retour()};
    $('#ok').onclick=()=>{const w=lis(),n=$('#pn').value.trim();if(!n)return toast('Donne un nom au produit');if(!complet(w))return toast('Il faut calories, glucides, protéines et lipides');if([1,2,3].some(i=>w[i]>100||w[i]<0)||w[0]>900||w[0]<0)return toast('Une valeur dépasse le possible pour 100 g');
      const q={...p,id:p.id||uid(),n,marque:$('#pm').value.trim(),v:w,q:lire($('#pq').value)||100};
      if(p.id)S.produits=S.produits.map(x=>x.id===p.id?q:x);else S.produits.push(q);garder();pile.pop();
      while(pile.at(-1)?.opt.passage||/Produit inconnu|Pas de réponse/.test(pile.at(-1)?.titre))pile.pop();
      if(p.id||!choix||!pile.length){peindre();toast('Produit enregistré')}else ouvrirQuantite(prodVersAlim(q))}}});
}
async function lirePhoto(f,code){
  const e=$('#em'),dit=t=>{if(e)e.textContent=t};
  try{dit('Préparation de la photo…');
    const b=await createImageBitmap(f),z=Math.min(1,2000/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*z;c.height=b.height*z;const x=c.getContext('2d');x.filter='grayscale(1) contrast(1.3)';x.drawImage(b,0,0,c.width,c.height);
    dit('Chargement du lecteur de texte (quelques Mo la première fois)…');
    if(!window.Tesseract)await script('https://cdn.jsdelivr.net/npm/tesseract.js@7.0.0/dist/tesseract.min.js');
    const w=await Tesseract.createWorker('fra',1,{logger:m=>{if(m.status==='recognizing text')dit(`Lecture : ${Math.round(m.progress*100)} %`)}});
    await w.setParameters({tessedit_pageseg_mode:'6'});const{data}=await w.recognize(c);await w.terminate();
    if(!e?.isConnected)return;
    const v=lireEtiquette(data.text),n=v.filter(y=>y!=null).length;
    pile.pop();formProduit({code,v},n?`${n} valeur${n>1?'s':''} lue${n>1?'s':''} sur 8. La lecture se trompe parfois : compare chaque nombre avec l'emballage.`:"Rien de lisible. Reprends une photo droite, nette et bien éclairée, ou remplis à la main.");
  }catch(err){dit(APERCU?"La lecture d'étiquette est bloquée dans l'aperçu Claude. Elle marchera une fois l'appli en ligne.":'La lecture a échoué. Vérifie ta connexion, ou remplis à la main.')}
}

/* ---------- recettes ---------- */
let ong='idees',filtre='tout';
const enStock=k=>{const w=cle(k);return S.stock.some(s=>{const t=cle(s.n);return w.every(x=>t.some(y=>y.startsWith(x)))})};
const cleIng=(r,i)=>r.mien?i[2]:i[3];
const etatStock=r=>{const l=r.i.filter(i=>r.mien||!i[4]);return{l,ok:l.filter(i=>enStock(cleIng(r,i))).length}};
const accepte={tout:()=>1,vegan:r=>r==='vegan',vegetarien:r=>r==='vegan'||r==='vegetarien',pescetarien:r=>r&&r!=='viande'};
const NOMR={vegan:'Vegan',vegetarien:'Végétarien',poisson:'Poisson',viande:'Viande'};
const carteRec=r=>{const a=recVersAlim(r),e=etatStock(r);return`<button class="rec" data-a="recette" data-id="${esc(r.id)}">${plat(r)}<span><h3>${esc(r.n)}</h3><span class="pt num">${nb(a.v[0]*a.pt/100)} kcal, ${nb(a.v[1]*a.pt/100)} g de protéines par portion</span><br><span class="pt">${r.t?r.t+' min · ':''}${S.stock.length?`${e.ok} ingrédient${e.ok>1?'s':''} sur ${e.l.length} en stock`:NOMR[r.r]||'Ma recette'}</span></span></button>`};
function vRecettes(){
  const T=[['idees','Idées'],['stock','Mon stock'],['courses','Courses'],['miennes','Mes recettes']];
  let c='';
  if(ong==='idees'){
    let l=toutesRecettes().filter(r=>r.mien||(accepte[S.profil.regime]||accepte.tout)(r.r));
    if(filtre==='rapide')l=l.filter(r=>r.t&&r.t<=20);if(filtre==='leger')l=l.filter(r=>{const a=recVersAlim(r);return a.v[0]*a.pt/100<=420});if(filtre==='prot')l=l.filter(r=>{const a=recVersAlim(r);return a.v[1]*a.pt/100>=25});if(filtre==='matin')l=l.filter(r=>['porridge','tartineavocat','bolfromageblanc','chia'].includes(r.id));
    if(S.stock.length)l=l.map(r=>[etatStock(r),r]).sort((a,b)=>b[0].ok/b[0].l.length-a[0].ok/a[0].l.length).map(x=>x[1]);
    c=`<div class="puces">${[['tout','Toutes'],['rapide','20 min max'],['leger','420 kcal max'],['prot','25 g de protéines et plus'],['matin','Petit déjeuner']].map(([k,n])=>`<button data-a="filtre" data-k="${k}" aria-pressed="${filtre===k}">${n}</button>`).join('')}</div>
    <p class="pt" style="padding-top:8px">${S.stock.length?'Classées selon ce que tu as en stock.':'Remplis « Mon stock » pour voir d’abord ce que tu peux cuisiner.'}</p><div class="liste">${l.map(carteRec).join('')||'<p class="note">Aucune recette avec ces critères.</p>'}</div>`}
  if(ong==='stock')c=`<form data-f="stock" class="li"><input id="sn" placeholder="Œufs, riz, brocoli…" aria-label="Ajouter au stock" autocomplete="off"><button class="btn">Ajouter</button></form><p class="pt" style="padding-block:8px">Sépare par des virgules pour en ajouter plusieurs. Huile et épices ne comptent pas.</p>
    <div class="liste">${S.stock.map((s,i)=>`<div class="li"><span class="grow">${esc(s.n)}</span>${bi('stocksup','x','Retirer '+s.n,`data-i="${i}"`)}</div>`).join('')}</div>${S.stock.length?'<button class="btn plein" data-a="cuisiner" style="margin-top:16px">Que puis-je cuisiner ?</button>':'<p class="note">Ton stock est vide.</p>'}`;
  if(ong==='courses')c=`<form data-f="courses" class="li"><input id="cn" placeholder="Ajouter un article" aria-label="Ajouter un article" autocomplete="off"><button class="btn">Ajouter</button></form>
    <div class="liste" style="margin-top:8px">${S.courses.map((s,i)=>`<label class="li" style="padding-block:10px;font-weight:450;font-size:16px"><input type="checkbox" data-c="course" data-i="${i}" ${s.ok?'checked':''}><span class="grow ${s.ok?'fait':''}">${esc(s.n)}</span><span class="pt num">${s.g?nb(s.g)+' g':''}</span></label>`).join('')||'<p class="note">Liste vide. Ouvre une recette pour y ajouter ce qui te manque.</p>'}</div>
    ${S.courses.some(s=>s.ok)?'<button class="btn plein" data-a="ranger" style="margin-top:16px">Ranger les articles cochés dans mon stock</button>':''}${S.courses.length?'<button class="txt" data-a="copier" style="margin-top:8px">Copier la liste</button>':''}`;
  if(ong==='miennes')c=`<button class="btn plein" data-a="recneuve">Créer une recette</button><div class="liste" style="margin-top:10px">${S.recettes.map(r=>carteRec({...r,mien:1})).join('')||'<p class="note">Enregistre un plat que tu refais souvent : tu l’ajouteras ensuite à un repas en un geste.</p>'}</div>`;
  return`<header class="nappe"><div class="in"><h1>Recettes</h1></div></header><div class="in" style="padding-top:12px"><div class="puces" role="group" aria-label="Partie">${T.map(([k,n])=>`<button data-a="ong" data-k="${k}" aria-pressed="${ong===k}">${n}${k==='courses'&&S.courses.some(x=>!x.ok)?` (${S.courses.filter(x=>!x.ok).length})`:''}</button>`).join('')}</div><div style="padding-block:14px">${c}</div></div>`;
}
function ouvrirRecette(id){
  const r=toutesRecettes().find(r=>r.id===id),a=recVersAlim(r);let n=r.p;
  const f=a.pt/100;
  ouvrir(r.n,()=>`<div style="width:170px;margin:auto">${plat(r)}</div><div class="note"><b class="num">Par portion : ${nb(a.v[0]*f)} kcal</b><br><span class="num">${nb(a.v[2]*f)} g glucides, ${nb(a.v[1]*f)} g protéines, ${nb(a.v[3]*f)} g lipides, ${nb(a.v[5]*f)} g fibres</span></div>
  <div class="li entre"><h3>Ingrédients pour ${n}</h3><span class="li"><button class="btn sec" id="mo" aria-label="Une portion de moins">−</button><button class="btn sec" id="pl" aria-label="Une portion de plus">+</button></span></div>
  <div class="liste">${r.i.map(i=>{const k=cleIng(r,i),s=enStock(k);return`<div class="li entre" style="padding-block:8px"><span>${esc(i[2])}${s?'<br><span class="pt">en stock</span>':''}</span><span class="num">${nb(i[1]*n/r.p)} g</span></div>`}).join('')}</div>
  ${r.e?.length?`<h3>Préparation</h3><ol class="etapes">${r.e.map(e=>`<li>${esc(e)}</li>`).join('')}</ol>`:''}
  <button class="btn plein" data-a="recrepas" data-id="${esc(id)}">Ajouter à un repas</button><button class="btn sec plein" id="mq">Mettre ce qui manque dans les courses</button>${r.mien?`<button class="txt" data-a="recmodif" data-id="${esc(id)}">Modifier ou supprimer</button>`:''}`,
  {haut:1,pret(){$('#mo').onclick=()=>{if(n>1){n--;peindre()}};$('#pl').onclick=()=>{if(n<20){n++;peindre()}};
    $('#mq').onclick=()=>{const l=r.i.filter(i=>(r.mien||!i[4])&&!enStock(cleIng(r,i)));l.forEach(i=>versCourses(i[2],i[1]*n/r.p));garder();toast(l.length?`${l.length} article${l.length>1?'s':''} ajouté${l.length>1?'s':''}`:'Tu as déjà tout')}}});
}
function versCourses(n,g){const d=S.courses.find(c=>!c.ok&&cle(c.n).join()===cle(n).join());if(d)d.g=(d.g||0)+(g||0)||null;else S.courses.push({n,g:g||null,ok:false})}
function formRecette(r){
  const x=r?structuredClone(r):{id:uid(),n:'',p:2,i:[],e:[]};
  const lis=()=>{x.n=$('#rn').value.trim();x.p=Math.max(1,Math.round(lire($('#rp').value)||1));x.e=$('#re').value.split('\n').map(s=>s.trim()).filter(Boolean)};
  ouvrir(r?'Modifier la recette':'Nouvelle recette',()=>`<label>Nom<input id="rn" value="${esc(x.n)}" autocomplete="off"></label><label>Nombre de portions<input id="rp" inputmode="numeric" value="${x.p}"></label><h3>Ingrédients</h3><div class="liste">${x.i.map((i,k)=>`<div class="li"><span class="grow">${esc(i[2])}</span><span class="num">${nb(i[1])} g</span><button class="ic" data-k="${k}" aria-label="Retirer ${esc(i[2])}">${ic('x')}</button></div>`).join('')}</div><button class="btn sec plein" id="ri">Ajouter un ingrédient</button><label>Préparation, une étape par ligne (facultatif)<textarea id="re" rows="4">${esc(x.e.join('\n'))}</textarea></label><button class="btn plein" id="ok">Enregistrer</button>${r?'<button class="txt" id="sup">Supprimer cette recette</button>':''}`,
  {haut:1,pret(){$$('[data-k]',$('#sheet')).forEach(b=>b.onclick=()=>{lis();x.i.splice(b.dataset.k,1);peindre()});
    $('#ri').onclick=()=>{lis();ouvrirAjout({titre:'Ajouter un ingrédient',sansRecettes:1,cb(a,g){x.i.push([a.id,g,a.n,'',a.v,a.m]);while(pile.length>1&&!/recette$/.test(pile.at(-1).titre))pile.pop();peindre()}})};
    if(r)$('#sup').onclick=()=>{S.recettes=S.recettes.filter(y=>y.id!==r.id);garder();toast('Recette supprimée');fermer()};
    $('#ok').onclick=()=>{lis();if(!x.n)return toast('Donne un nom à la recette');if(!x.i.length)return toast('Ajoute au moins un ingrédient');delete x.mien;if(r)S.recettes=S.recettes.map(y=>y.id===x.id?x:y);else S.recettes.push(x);garder();ong='miennes';fermer();toast('Recette enregistrée')}}});
}

/* ---------- suivi ---------- */
function dessinerCourbe(){
  const s=$('#courbe');if(!s)return;const l=S.poids.slice().sort((a,b)=>a.d<b.d?-1:1),W=s.clientWidth,H=190,c=S.profil.cible;
  const ys=[...l.map(p=>p.kg),...(c?[c]:[])],mi=Math.floor(Math.min(...ys)-1),ma=Math.ceil(Math.max(...ys)+1),t0=+versDate(l[0].d),t1=+versDate(l.at(-1).d);
  const X=d=>44+(t1===t0?.5:(versDate(d)-t0)/(t1-t0))*(W-66),Y=k=>14+(ma-k)/(ma-mi)*(H-48),f=d=>versDate(d).toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
  s.setAttribute('viewBox',`0 0 ${W} ${H}`);
  s.innerHTML=`<g fill="var(--doux)" font-size="13">${[mi,(mi+ma)/2,ma].map(k=>`<line x1="40" x2="${W}" y1="${Y(k)}" y2="${Y(k)}" stroke="var(--ligne)"/><text x="34" y="${Y(k)+4}" text-anchor="end">${nb(k,1)}</text>`).join('')}<text x="44" y="${H-6}">${f(l[0].d)}</text>${l.length>1&&t1>t0?`<text x="${W}" y="${H-6}" text-anchor="end">${f(l.at(-1).d)}</text>`:''}</g>${c?`<line x1="40" x2="${W}" y1="${Y(c)}" y2="${Y(c)}" stroke="var(--l)" stroke-width="2" stroke-dasharray="5 5"/>`:''}<polyline points="${l.map(p=>X(p.d)+','+Y(p.kg)).join(' ')}" fill="none" stroke="var(--p)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>${l.map(p=>`<circle cx="${X(p.d)}" cy="${Y(p.kg)}" r="${l.length>40?2:5}" fill="var(--p)"><title>${f(p.d)} : ${nb(p.kg,1)} kg</title></circle>`).join('')}`;
}
const semaine=()=>Array.from({length:7},(_,i)=>decale(jourStr(),i-6));
function conseils(){
  const js=semaine().filter(j=>duJour(j).length),n=js.length;if(!n)return{n,l:[]};
  const t=total(js.flatMap(duJour)),m=t.m,j=i=>t[i]/n,rg=S.profil.regime,l=[],kg=poidsActuel(),veg=rg==='vegan'||rg==='vegetarien',sur=i=>!t.trou[i];
  const add=(h,p)=>l.push([h,p]);
  const fl=(m.f||0)/n/80;
  if(fl<5)add(`Fruits et légumes : environ ${nb(fl,1)} portion${fl>=2?'s':''} par jour`,'Le repère officiel est d’au moins 5 portions de 80 g. Le plus simple : un légume au déjeuner et au dîner, plus deux fruits. Les produits de marque ne sont pas comptés ici.');
  if(j(5)<25&&sur(5))add(`Fibres : ${nb(j(5))} g par jour`,'L’Anses vise 30 g. Les légumes secs, le pain complet, les flocons d’avoine et les fruits entiers font monter vite, à augmenter progressivement.');
  if(kg&&j(1)<.83*kg&&j(0)>1200)add(`Protéines : ${nb(j(1))} g par jour`,`La référence adulte est de 0,83 g par kilo, soit ${nb(.83*kg)} g pour toi. ${rg==='vegan'?'Pense aux lentilles, pois chiches, tofu et oléagineux.':veg?'Pense aux œufs, fromage blanc, lentilles et tofu.':'Pense aux œufs, poisson, fromage blanc, lentilles et tofu.'}`);
  if(j(7)>6)add(`Sel : ${nb(j(7),1)} g par jour`,'Au-delà des 6 g de référence. Pain, fromage, charcuterie, sauces et plats préparés en apportent la plus grande part.');
  if(j(0)&&j(6)*9/j(0)>.12)add(`Graisses saturées : ${nb(j(6)*900/j(0))} % des calories`,'Le maximum conseillé est de 12 %. Remplace une partie du beurre, du fromage ou des viennoiseries par de l’huile de colza ou d’olive et des noix.');
  if(n>=4){
    if((m.s||0)<200)add('Légumes secs : peu ou pas cette semaine','Santé publique France conseille d’en manger au moins deux fois par semaine : lentilles, pois chiches, haricots.');
    if(!veg&&(m.p||0)<150)add('Poisson : peu ou pas cette semaine','Le repère est de deux fois par semaine, dont un poisson gras : sardine, maquereau, saumon ou truite.');
    if(!m.n)add('Fruits à coque : aucun cette semaine','Une petite poignée par jour, sans sel ajouté, est conseillée.');
    if((m.c||0)>150)add(`Charcuterie : ${nb(m.c)} g cette semaine`,'Le repère est de 150 g par semaine au maximum.');
    if(sur(9)&&j(9)<600)add(`Calcium : ${nb(j(9))} mg par jour`,'La référence d’étiquetage est de 800 mg. Laitages, boissons végétales enrichies, sardines avec arêtes et certaines eaux minérales en apportent.')}
  if(rg==='vegan')add('Vitamine B12','Une alimentation vegan n’en apporte pas assez : un complément est nécessaire. Demande la dose à un médecin ou un pharmacien.');
  return{n,l:l.slice(0,5)};
}
function vSuivi(){
  const kg=poidsActuel(),l=S.poids.slice().sort((a,b)=>a.d<b.d?-1:1),d=l.length>1?l.at(-1).kg-l[0].kg:0,s=semaine().map(j=>[j,total(duJour(j))[0]]),mx=Math.max(1,...s.map(x=>x[1])),av=s.filter(x=>x[1]),C=conseils(),im=imc(kg);
  return`<header class="nappe"><div class="in"><h1>Suivi</h1>${kg?`<div class="li" style="margin-top:8px;align-items:baseline"><span class="gros num">${nb(kg,1)}</span><b>kg</b></div><p class="pt">${l.length>1?`${d>0?'+':d<0?'−':''}${nb(Math.abs(d),1)} kg depuis le ${versDate(l[0].d).toLocaleDateString('fr-FR',{day:'numeric',month:'long'})}`:'Première pesée'}${S.profil.cible?` · visé : ${nb(S.profil.cible,1)} kg`:''}${im?` · IMC ${nb(im,1)}`:''}</p>`:''}</div></header>
  <div class="in"><section class="bloc"><form data-f="poids" class="gr" style="align-items:end"><label>Poids (kg)<input id="kg" inputmode="decimal" autocomplete="off" placeholder="${kg?nb(kg,1):'70,0'}"></label><label>Date<input id="kd" type="date" value="${jourStr()}" max="${jourStr()}"></label><button class="btn" style="grid-column:1/-1">Enregistrer la pesée</button></form>
  ${l.length?`<svg id="courbe" class="courbe" role="img" aria-label="Évolution du poids" style="margin-top:18px"></svg><button class="txt" data-a="pesees">Voir et corriger les pesées</button>`:''}</section>
  <section class="bloc"><h2>Calories, 7 derniers jours</h2><p class="pt" style="margin-bottom:12px">${av.length?`Moyenne : ${nb(av.reduce((t,x)=>t+x[1],0)/av.length)} kcal sur ${av.length} jour${av.length>1?'s':''} noté${av.length>1?'s':''}`:'Rien de noté pour le moment.'}</p>${av.length?`<div class="barres">${s.map(([j,k])=>`<div><span class="num">${k?nb(k):''}</span><i style="height:${k/mx*70}%"></i><span class="pt">${versDate(j).toLocaleDateString('fr-FR',{weekday:'short'}).replace('.','')}</span></div>`).join('')}</div><button class="txt" data-a="moyennes">Moyennes de tous les nutriments</button>`:''}</section>
  <section class="bloc"><h2>Conseils</h2><p class="pt">${C.n?`D'après ${C.n} jour${C.n>1?'s':''} noté${C.n>1?'s':''}${C.n<4?'. Plus fiable à partir de 4 jours complets.':'.'}`:'Note quelques repas et des conseils basés sur les repères officiels français apparaîtront ici.'}</p><div class="liste">${C.l.map(([h,p])=>`<div class="conseil"><h3>${h}</h3><p>${p}</p></div>`).join('')||(C.n?'<p class="conseil">Rien à signaler sur les points suivis. Continue comme ça.</p>':'')}</div><p class="pt" style="padding-block:8px 18px">Repères généraux pour adultes en bonne santé. Ils ne remplacent pas l'avis d'un médecin ou d'un diététicien.</p></section></div>`;
}

/* ---------- profil ---------- */
const opt=(v,l)=>l.map(([k,n])=>`<option value="${k}" ${String(v??'')===k?'selected':''}>${n}</option>`).join('');
function vProfil(){
  const p=S.profil,R=reperes();
  return`<header class="nappe"><div class="in"><h1>${p.nom?esc(p.nom):'Profil'}</h1><p class="pt">Tout est facultatif et reste sur cet appareil.</p></div></header><div class="in">
  <section class="bloc"><div class="gr"><label>Prénom<input id="nom" data-p="nom" value="${esc(p.nom||'')}" autocomplete="off"></label><label>Sexe<select id="sexe" data-p="sexe">${opt(p.sexe,[['','Non précisé'],['h','Homme'],['f','Femme']])}</select></label><label>Année de naissance<input id="naissance" data-p="naissance" data-num="1" inputmode="numeric" value="${p.naissance||''}"></label><label>Taille (cm)<input id="taille" data-p="taille" data-num="1" inputmode="numeric" value="${p.taille||''}"></label>
  <label>Poids actuel (kg)<input id="pp" inputmode="decimal" value="${poidsActuel()==null?'':nb(poidsActuel(),1)}"></label><label>Poids visé (kg)<input id="cible" data-p="cible" data-num="1" inputmode="decimal" value="${p.cible?nb(p.cible,1):''}"></label></div>
  <div style="display:grid;gap:14px;margin-top:14px"><label>Alimentation<select id="regime" data-p="regime">${opt(p.regime,[['','Je mange de tout'],['pescetarien','Pescétarien'],['vegetarien','Végétarien'],['vegan','Vegan']])}</select></label><label>Activité au quotidien<select id="activite" data-p="activite">${opt(p.activite,[['','Surtout assis'],['1.6','Un peu actif, marche chaque jour'],['1.8','Très actif ou métier physique']])}</select></label></div></section>
  <section class="bloc"><h2>Repères personnels</h2><label class="li" style="padding-block:12px;font-size:16px"><input type="checkbox" data-c="reperes" ${S.reperes?'checked':''}><span>Afficher des quantités conseillées</span></label>
  ${S.reperes?`<label>Mon objectif<select id="but" data-p="but">${opt(p.but,[['','Garder mon poids'],['perdre','Perdre du poids doucement'],['prendre','Prendre du poids']])}</select></label><div class="note" style="margin-top:12px">${R.manque?`Il manque : ${R.manque.join(', ')}.`:R.refus?R.refus:`<b class="num">${nb(R.k)} kcal par jour${R.main?' (réglé à la main)':''}</b><br><span class="num">${nb(R.g)} g glucides, ${nb(R.p)} g protéines, ${nb(R.l)} g lipides</span><p class="pt" style="margin-top:6px">${R.avis||`Dépense estimée : ${nb(Math.round(R.dep/10)*10)} kcal. C'est une estimation, à ajuster selon ta faim et ta courbe.`}</p><button class="txt" data-a="manuel">Ajuster moi-même</button>`}</div><p class="pt" style="margin-top:10px">Grossesse, maladie, traitement ou trouble alimentaire, présent ou passé : laisse les repères désactivés et vois un professionnel de santé.</p>`:'<p class="pt">Désactivé : tu vois seulement ce que tu manges, sans objectif.</p>'}</section>
  <section class="bloc"><h2>Mes produits</h2><div class="liste">${S.produits.slice().reverse().map(x=>ligneAlim({...prodVersAlim(x),id:x.id},'produit')).join('')||'<p class="pt" style="padding-block:8px">Les produits scannés ou créés apparaîtront ici.</p>'}</div></section>
  <section class="bloc"><h2>Sauvegarde</h2><p class="pt" style="margin-block:6px 12px">Vider les données du navigateur efface tout. Enregistre un fichier de temps en temps.</p><div class="gr"><button class="btn" data-a="exporter">Enregistrer</button><label class="btn sec" style="display:grid;place-items:center;cursor:pointer">Restaurer<input type="file" id="imp" accept=".json,application/json" style="position:absolute;opacity:0;width:1px;height:1px;min-height:0;padding:0"></label></div><button class="txt" data-a="effacer" style="margin-top:8px">Tout effacer</button></section>
  <p class="pt" style="padding-block:18px">Aliments : table Ciqual 2025, Anses. Produits de marque : Open Food Facts, licence ODbL. Calories de repos : formule de Mifflin-St Jeor.</p></div>`;
}

/* ---------- actions ---------- */
const A={
  retour,fermer,
  jour:d=>{jour=d.j;rendre()},
  repas(d){depuisAccueil=true;location.hash='repas-'+d.r},
  accueil(){depuisAccueil?history.back():location.replace('#journal')},
  scannerRepas(d){A.ajouter(d);A.scan({})},
  calendrier(){const c=$('#cal');try{c.showPicker()}catch{c.focus();c.click()}},
  ajouter:d=>ouvrirAjout({titre:nomRepas(d.r),repas:d.r,cb(a,g){mettre(d.r,a,g);while(pile.length&&pile.at(-1).titre!==nomRepas(d.r))pile.pop();peindre();toast(`${a.n} ajouté`)}}),
  choisir:d=>{viaScan=false;if(d.id.startsWith('o:')){const c=d.id.slice(2),p=VUS.find(x=>x.code===c);return p?ouvrirQuantite(prodVersAlim(p)):trouverCode(c)}const a=alim(d.id),r=recents(40).find(x=>x.id===d.id);ouvrirQuantite(r?{...a,der:r.der}:a)},
  hier:d=>{const v=S.jours[decale(jour,-1)][d.r];(S.jours[jour]??={})[d.r]=structuredClone(v);garder();rendre();toast('Repas repris')},
  entree(d){const l=S.jours[jour][d.r],e=l[d.i];choix={repas:d.r};
    ouvrirQuantite({...e,d:'',u:'',q:e.g,pr:e.id.startsWith('p:')?S.produits.find(p=>'p:'+p.id===e.id&&p.code):null},{g:e.g,bouton:'Enregistrer',extra:`<label>Repas<select id="er">${opt(d.r,REPAS)}</select></label><button class="txt" data-a="enlever" data-r="${d.r}" data-i="${d.i}">Retirer du repas</button>`,fin(a,g){const r=$('#er').value;e.g=g;if(r!==d.r){l.splice(d.i,1);(S.jours[jour][r]??=[]).push(e)}garder();fermer()}})},
  enlever:d=>{S.jours[jour][d.r].splice(d.i,1);garder();fermer();toast('Retiré')},
  details(d){const t=total(d.r?S.jours[jour]?.[d.r]||[]:duJour(jour));ouvrir(d.r?nomRepas(d.r):nomJour(jour),`${AIDE}${lignesNut(t)}`,{haut:1})},
  moyennes(){const js=semaine().filter(j=>duJour(j).length);ouvrir('Moyenne par jour',`<p class="pt">Sur ${js.length} jour${js.length>1?'s':''} noté${js.length>1?'s':''}.</p>${AIDE}${lignesNut(total(js.flatMap(duJour)),js.length)}`,{haut:1})},
  rescan(){pile.pop();A.scan({},1)},
  scan(d,s){scanSuite=s===1;ouvrir('Scanner',`<div class="cadre"><video id="vid" playsinline muted></video></div><p id="sm">Démarrage de la caméra…</p><form data-f="code" class="li"><input id="cb" inputmode="numeric" placeholder="Ou tape les chiffres" aria-label="Chiffres du code-barres" autocomplete="off"><button class="btn">Chercher</button></form>`,{scan:1,pret:scanner})},
  etiquette(d){if(!d.code)viaScan=false;ouvrir("Lire l'étiquette",`<p>Cadre seulement le tableau nutritionnel, bien droit et net. La photo reste dans ton téléphone.</p><label class="btn plein" style="display:block;cursor:pointer;font-size:16px">Prendre ou choisir une photo<input type="file" id="ph" data-code="${esc(d.code||'')}" accept="image/*" style="position:absolute;opacity:0;width:1px;height:1px;min-height:0;padding:0"></label><p id="em" class="pt" role="status"></p>`,{passage:1})},
  creer:d=>{if(!d.code)viaScan=false;formProduit({code:d.code||undefined})},
  phrase(){let l=null,txt='';ouvrir('Décris ton repas',()=>`<label>Aliments et quantités<textarea id="px" rows="3" placeholder="150 g de riz, 2 œufs et un yaourt nature">${esc(txt)}</textarea></label><button class="btn ${l?'sec':''} plein" id="an">Reconnaître</button>${l?`<div class="liste">${l.map((x,i)=>x.a?`<div style="padding-block:10px"><span class="pt">${esc(x.s)}</span><div class="li"><select data-s="${i}" aria-label="Aliment" class="grow">${x.l.map((a,k)=>`<option value="${k}" ${a===x.a?'selected':''}>${esc(a.n)}</option>`).join('')}</select><input data-g="${i}" inputmode="decimal" aria-label="Grammes" value="${String(x.g).replace('.',',')}" style="width:84px;flex:none"><span>g</span></div></div>`:`<p style="padding-block:10px">« ${esc(x.s)} » : aliment non trouvé, ajoute-le par la recherche.</p>`).join('')}</div><button class="btn plein" id="va">Tout ajouter</button>`:''}`,
    {passage:1,pret(){$('#an').onclick=()=>{txt=$('#px').value;l=analyser(txt);if(!l.length){l=null;return toast('Écris au moins un aliment')}peindre()};
      $$('[data-s]',$('#sheet')).forEach(s=>s.onchange=()=>{const x=l[s.dataset.s];x.a=x.l[s.value]});
      if($('#va'))$('#va').onclick=()=>{const c=choix;let n=0;const bons=l.map((x,i)=>x.a&&[x.a,lire($(`[data-g="${i}"]`).value)]).filter(x=>x&&x[1]>0&&x[1]<=5000);if(!bons.length)return toast('Rien à ajouter');
        if(c.repas){bons.forEach(([a,g])=>mettre(c.repas,a,g));fermer();toast(`${bons.length} aliment${bons.length>1?'s':''} ajouté${bons.length>1?'s':''}`)}else{const[f,...r]=bons;r.length?toast('Un ingrédient à la fois ici'):(pile.pop(),c.cb(...f))}}}})},
  ong:d=>{ong=d.k;rendre()},filtre:d=>{filtre=d.k;rendre()},
  cuisiner:()=>{ong='idees';filtre='tout';rendre()},
  stocksup:d=>{S.stock.splice(d.i,1);garder();rendre()},
  ranger(){S.courses.filter(c=>c.ok).forEach(c=>{if(!S.stock.some(s=>cle(s.n).join()===cle(c.n).join()))S.stock.push({n:c.n})});S.courses=S.courses.filter(c=>!c.ok);garder();rendre();toast('Rangé dans ton stock')},
  copier(){navigator.clipboard.writeText(S.courses.filter(c=>!c.ok).map(c=>`- ${c.n}${c.g?` (${nb(c.g)} g)`:''}`).join('\n')).then(()=>toast('Liste copiée'),()=>toast('Copie refusée par le navigateur'))},
  recette:d=>ouvrirRecette(d.id),recneuve:()=>formRecette(),recmodif:d=>{pile.pop();formRecette(S.recettes.find(r=>r.id===d.id))},
  recrepas(d){const a=alim('r:'+d.id);ouvrir('Pour quel repas ?',`<p class="pt">${esc(nomJour(jour))}</p>${REPAS.map(([r,n])=>`<button class="btn sec plein" data-r="${r}">${n}</button>`).join('')}`,{pret(){$$('[data-r]',$('#sheet')).forEach(b=>b.onclick=()=>{const r=b.dataset.r;choix={repas:r};pile.pop();ouvrirQuantite(a,{fin(_,g){mettre(r,a,g);fermer();toast('Ajouté : '+nomRepas(r).toLowerCase())}})})}})},
  pesees(){ouvrir('Pesées',()=>`<div class="liste">${S.poids.map((p,i)=>[p,i]).sort((a,b)=>a[0].d<b[0].d?1:-1).map(([p,i])=>`<div class="li"><span class="grow">${versDate(p.d).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})}</span><b class="num">${nb(p.kg,1)} kg</b><button class="ic" data-k="${i}" aria-label="Supprimer">${ic('sup')}</button></div>`).join('')}</div>`,{pret(){$$('[data-k]',$('#sheet')).forEach(b=>b.onclick=()=>{S.poids.splice(b.dataset.k,1);garder();S.poids.length?peindre():fermer()})}})},
  manuel(){const R=reperes();ouvrir('Ajuster les repères',`<div class="gr">${[['k','Calories (kcal)'],['g','Glucides (g)'],['p','Protéines (g)'],['l','Lipides (g)']].map(([k,n])=>`<label>${n}<input id="m${k}" inputmode="numeric" value="${Math.round(R[k])}"></label>`).join('')}</div><button class="btn plein" id="ok">Enregistrer</button><button class="txt" id="au">Revenir au calcul automatique</button>`,{pret(){$('#ok').onclick=()=>{const m={};for(const k of'kgpl')m[k]=lire($('#m'+k).value);const mini=Math.round(Math.min(R.repos,R.dep)/10)*10;if(!Object.values(m).every(x=>x>0))return toast('Remplis les quatre valeurs');if(m.k<mini)return toast(`Pas sous ${nb(mini)} kcal sans suivi médical`);S.manuel=m;garder();fermer()};$('#au').onclick=()=>{S.manuel=null;garder();fermer()}}})},
  produit:d=>formProduit(S.produits.find(p=>p.id===d.id)),
  exporter(){if(APERCU)return toast("L'enregistrement marche une fois l'appli en ligne");const u=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=`mon-assiette-${jourStr()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(u),2000);toast('Fichier enregistré')},
  effacer(){ouvrir('Tout effacer ?','<p>Repas, poids, produits, recettes et stock seront supprimés de cet appareil. C’est définitif.</p><button class="btn plein" id="ok">Tout effacer</button>',{pret(){$('#ok').onclick=()=>{S=VIDE();garder();fermer();toast('Tout est effacé')}}})}
};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b&&A[b.dataset.a]){e.preventDefault();A[b.dataset.a](b.dataset,b)}});
function peser(kg,d){if(!(kg>=25&&kg<=350)){toast('Indique un poids en kg');return false}const x=S.poids.find(p=>p.d===d);if(x)x.kg=kg;else S.poids.push({d,kg});garder();return true}
const F={
  stock(){const v=$('#sn').value.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean);v.forEach(n=>{if(!S.stock.some(s=>cle(s.n).join()===cle(n).join()))S.stock.unshift({n:n[0].toUpperCase()+n.slice(1)})});garder();rendre();$('#sn').focus()},
  courses(){const v=$('#cn').value.trim();if(v){versCourses(v[0].toUpperCase()+v.slice(1));garder();rendre();$('#cn').focus()}},
  poids(){const d=$('#kd').value||jourStr();if(d>jourStr())return toast('Cette date est dans le futur');if(peser(lire($('#kg').value),d)){rendre();toast('Pesée enregistrée')}},
  code(){trouverCode($('#cb').value)}
};
document.addEventListener('submit',e=>{e.preventDefault();F[e.target.dataset.f]?.()});
document.addEventListener('change',e=>{const t=e.target,d=t.dataset;
  if(d.p){const v=d.num?lire(t.value):t.value.trim(),b={naissance:[1900,new Date().getFullYear()],taille:[100,250],cible:[25,350]}[d.p];if(b&&v!=null&&(v<b[0]||v>b[1])){toast('Valeur à vérifier');return}S.profil[d.p]=v||'';garder();if(!d.num||S.reperes)setTimeout(rendre)}
  if(t.id==='cal'&&t.value){jour=t.value>jourStr()?jourStr():t.value;return rendre()}
  if(t.id==='pp'&&t.value&&peser(lire(t.value),jourStr()))setTimeout(rendre);
  if(d.c==='reperes'){S.reperes=t.checked;garder();rendre()}
  if(d.c==='course'){S.courses[d.i].ok=t.checked;garder();rendre()}
  if(t.id==='ph'&&t.files[0])lirePhoto(t.files[0],d.code||undefined);
  if(t.id==='imp'&&t.files[0])t.files[0].text().then(x=>{const o=JSON.parse(x);if(o?.v!==1||typeof o.jours!=='object'||!Array.isArray(o.poids))throw 0;ouvrir('Restaurer ce fichier ?',`<p>${Object.keys(o.jours).length} jours de repas et ${o.poids.length} pesées. Il remplacera ce qui est sur cet appareil.</p><button class="btn plein" id="ok">Restaurer</button>`,{pret(){$('#ok').onclick=()=>{S=Object.assign(VIDE(),o);garder();fermer();toast('Données restaurées')}}})}).catch(()=>toast("Ce fichier n'est pas une sauvegarde valable"));
});

/* ---------- démarrage ---------- */
const V={journal:vJournal,recettes:vRecettes,suivi:vSuivi,profil:vProfil};for(const[r]of REPAS)V['repas-'+r]=()=>vRepas(r);let derniere='',depuisAccueil=false;
function rendre(){
  const v=V[location.hash.slice(1)]?location.hash.slice(1):'journal',y=scrollY,f=document.activeElement?.id;
  $('#vue').innerHTML=V[v]();$$('#nav a').forEach(a=>a.toggleAttribute('aria-current',a.hash==='#'+(v.startsWith('repas-')?'journal':v)));
  const c=$('.sem [aria-current]');if(c)c.parentNode.scrollLeft=c.offsetLeft-(c.parentNode.clientWidth-c.offsetWidth)/2;
  if(v==='suivi'&&S.poids.length)dessinerCourbe();
  scrollTo(0,v===derniere?y:0);if(f&&v===derniere&&!$('#sheet').open)document.getElementById(f)?.focus({preventScroll:true});derniere=v;
}
addEventListener('hashchange',()=>{if(pile.length){pile.length=0;$('#sheet').close()}rendre()});
addEventListener('resize',dessinerCourbe);
let auj=jourStr();document.addEventListener('visibilitychange',()=>{if(!document.hidden&&auj!==jourStr()){if(jour===auj)jour=jourStr();auj=jourStr();if(!pile.length)rendre()}});
rendre();
if('serviceWorker'in navigator&&!APERCU&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});
