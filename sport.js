'use strict';
/* Sport : liste, estimation des calories, bloc de l'accueil, page et conseils. Chargé avant app.js.
   Valeurs MET : 2024 Adult Compendium of Physical Activities (pacompendium.com), relevées ligne par ligne.
   Règle : un sport absent de cette table n'a pas de calories. On compte ses minutes, sans deviner.
   Un sport = [code, nom, choix, réglages]. Un choix = [nom, précision, MET]. Réglages : v = vitesse calculable avec la distance,
   r = renforcement musculaire, q = déjà compté quand « un peu actif, marche chaque jour » est choisi, m = mots pour la recherche. */
const LIBRE=[['Modéré','Tu peux parler, mais pas chanter',null,1],['Intense','Tu ne peux dire que quelques mots',null,2]];
const SPORTS=[
['marche','Marche',[['Tranquille','Moins de 4 km/h',2.8],['Normale','Environ 5 km/h',3.8],['Rapide','Environ 6 km/h',4.8],['Très rapide','6,5 à 7 km/h',5.5]],{v:1,q:1,m:'marcher balade promenade tapis'}],
['course','Course à pied',[['Footing, à mon rythme','Si tu ne connais pas ta vitesse',7.5],['Course et marche','En alternance',6],['Environ 8 km/h','7 min 30 par km',8.5],['Environ 10 km/h','6 min par km',9.3],['Environ 12 km/h','5 min par km',11.8]],{v:1,m:'courir footing running jogging tapis'}],
['velo','Vélo',[['Tranquille','Tu peux discuter sans effort',4.3],['Modéré','Tu respires plus fort',7],['Soutenu','Tu ne peux dire que quelques mots',9]],{v:1,q:1,m:'bicyclette cyclisme route'}],
['velec','Vélo électrique',[['Forte assistance','',4],['Faible assistance','',6]],{q:1}],
['vtt','VTT',[['Sortie','',8.5]]],
['velappart','Vélo d’appartement',[['Léger','Environ 50 watts',4],['Moyen','',6.8],['Cours collectif','RPM, biking, spinning',9]],{m:'salle spinning biking'}],
['rando','Randonnée',[['Chemin facile','Champs et petites collines',5.3],['Terrain varié','',6],['Avec sac à dos','Sortie organisée ou longue',7.8]],{m:'montagne trek'}],
['nordique','Marche nordique',[['Moyenne','4 à 5,6 km/h',4.3],['Rapide','5,8 à 7 km/h',5.3]],{m:'batons'}],
['tennis','Tennis',[['Échanges, sans match','',5],['En double','',4.5],['Partie en simple, loisir','',6.8],['Match en simple','',8]]],
['padel','Padel',LIBRE,{m:'paddle raquette'}],
['muscu','Musculation',[['Séries classiques','8 à 15 répétitions, avec des pauses',3.5],['Charges lourdes','Squats, soulevé de terre',5],['Séance très soutenue','',6]],{r:1,m:'salle halteres poids fitness'}],
['corps','Renforcement sans matériel',[['Tranquille ou moyen','Squats, pompes, abdos',3],['Intense','',6.5]],{r:1,m:'gainage pompes abdos maison'}],
['circuit','Circuit training',[['Intense, peu de pauses','',7.5]],{r:1,m:'crossfit hiit cross training'}],
['natation','Natation',[['Tranquille','Crawl lent',5.8],['Brasse, loisir','',5.3],['Crawl, allure moyenne','Environ 2,7 km/h',8],['Crawl rapide','',9.8]],{m:'nager piscine'}],
['aquagym','Aquagym',[['Cours','',5.5]],{m:'piscine'}],
['foot','Football',[['Loisir','',7],['Match','',9.5]],{m:'soccer'}],
['futsal','Futsal',[['Partie','',7.8]],{m:'foot salle five'}],
['basket','Basket',[['Tirs au panier','',5],['Jeu libre','',7.5],['Match','',8]]],
['hand','Handball',LIBRE],
['rugby','Rugby',[['À toucher','',6.3],['Match','',8.3]]],
['volley','Volley',[['Loisir','',3],['Match en salle','',6],['Sur sable','',8]],{m:'beach'}],
['badminton','Badminton',[['Loisir','',5.5],['Match','',7]]],
['squash','Squash',[['Partie','',7.3]]],
['pingpong','Tennis de table',[['Partie','',4]],{m:'ping pong'}],
['pickleball','Pickleball',LIBRE],
['fitness','Cours de fitness',[['Aérobic','',7.3],['Step','',7.8]],{m:'cardio aerobic salle'}],
['zumba','Zumba',[['Cours collectif','',6.5],['Vidéo à la maison','',5.5]]],
['danse','Danse',[['Classique, moderne, jazz','Cours',5],['Salsa, à deux','',4.8],['Danse de salon, lente','',3]]],
['yoga','Yoga',[['Doux ou hatha','',2.3],['Vinyasa','',2.7],['Power yoga','',4]]],
['pilates','Pilates',[['Cours','',2.8]]],
['elliptique','Vélo elliptique',[['Modéré','',5],['Soutenu','',9]],{m:'salle'}],
['rameur','Rameur',[['Modéré','Moins de 100 watts',5],['Soutenu','100 à 149 watts',7.5]],{m:'salle aviron'}],
['escaliers','Montée d’escaliers',[['Lente','',4.5],['Rapide','',9.3]],{m:'marches'}],
['corde','Corde à sauter',[['Lente','Moins de 100 sauts par minute',8.3],['Moyenne','100 à 120 sauts par minute',11.8]]],
['boxe','Boxe',[['Sac de frappe','',5.8],['Avec partenaire','',7.8]]],
['martial','Arts martiaux',[['Débutant ou technique','',5.3],['Allure modérée','Judo, karaté, boxe thaï…',10.3]],{m:'judo karate taekwondo jujitsu mma'}],
['escalade','Escalade',[['Facile à moyenne','Temps de grimpe',5.8],['Difficile','Temps de grimpe',7.3]],{m:'bloc grimpe'}],
['roller','Roller',[['Loisir','Environ 14 km/h',7.5],['Entraînement','Environ 18 km/h',9.8]]],
['patin','Patin à glace',[['Tranquille','Moins de 14 km/h',5.5],['Rapide','',9]]],
['ski','Ski ou snowboard',[['Tranquille','Temps de glisse seulement',4.3],['Moyen','Temps de glisse seulement',6.3],['Soutenu','Temps de glisse seulement',8]],{m:'piste neige'}],
['skifond','Ski de fond',[['Lent','',6.8],['Moyen','',8.5]],{m:'neige'}],
['raquettes','Raquettes à neige',[['Modéré','',5.3]]],
['kayak','Canoë ou kayak',[['Balade en canoë','',2.8],['Kayak, effort modéré','',5]]],
['surf','Surf',[['Session','',3]]],
['cheval','Équitation',[['Séance','',5.5]]],
['golf','Golf',[['Parcours','',4.5]]],
['autre','Autre activité',LIBRE]
].map(([k,n,o,x={}])=>({k,n,o,...x}));
const sport=k=>SPORTS.find(s=>s.k===k)||SPORTS.at(-1);
/* Vitesse moyenne en km/h, puis MET. Entre deux lignes de la table, on prend la valeur intermédiaire. Hors de la table : pas d'estimation. */
const VIT={marche:[[3.2,2.8],[4,3],[5,3.8],[6,4.8],[6.8,5.5],[7.6,7],[8.5,8.5]],course:[[6.6,6.5],[7.3,7.8],[8.2,8.5],[9.1,9],[9.9,9.3],[10.8,10.5],[11.3,11],[12.1,11.8],[12.9,12],[13.8,12.5],[14.5,13],[15.4,14.8],[16.1,14.8],[17.7,16.8],[19.3,18.5]],velo:[[8.9,3.5],[15.1,5.8],[17.6,6.8],[20.8,8],[24.1,10],[28.2,12]]};
function metVitesse(k,v){const t=VIT[k],i=t.findIndex(x=>v<=x[0]);if(i<0||v<t[0][0])return null;if(!i)return t[0][1];const[a,m]=t[i-1],[b,n]=t[i];return m+(n-m)*(v-a)/(b-a)}
/* Séance : {id, d jour, a sport, n nom libre, o choix, min, km, met, i effort (0 léger, 1 modéré, 2 intense), kcal si tapées à la main} */
const effort=met=>met<3?0:met<6?1:2,EFFORT=['Léger','Modéré','Intense'];
const poidsLe=d=>{const l=S.poids.slice().sort((a,b)=>a.d<b.d?-1:1);return(l.filter(p=>p.d<=d).at(-1)||l[0])?.kg??null};
const ageLe=d=>S.profil.naissance?+d.slice(0,4)-S.profil.naissance:null;
const horsAge=d=>{const a=ageLe(d);return a!=null&&(a<19||a>59)};
const kcalS=e=>e.kcal??(e.met&&poidsLe(e.d)&&!horsAge(e.d)?e.met*3.5*poidsLe(e.d)/200*e.min:null);
const rondS=x=>nb(Math.round(x/10)*10);
const pourquoi=e=>!e.met?(sport(e.a).v&&e.km?'Vitesse hors de la table : vérifie la durée et la distance.':'Pas de mesure fiable pour ce sport : seules les minutes comptent.'):horsAge(e.d)?'La table est faite pour les 19 à 59 ans : pas d’estimation à ton âge.':!poidsLe(e.d)?'Ajoute ton poids dans Profil pour voir une estimation.':'';
const seances=d=>S.sport.filter(e=>e.d===d);
const nomS=e=>e.n||sport(e.a).n;
const dureeS=m=>m<60?`${nb(m)} min`:`${Math.floor(m/60)} h${m%60?' '+String(Math.round(m%60)).padStart(2,'0'):''}`;
/* Calories ajoutées au repère du jour. On retire ce que la journée comptait déjà pendant ce temps, puis on garde 72 % du reste :
   en moyenne, le corps compense 28 % d'une activité en plus (Careau, 2021). Rien si l'activité est déjà dans le réglage du profil. */
function bonusSport(j,R){
  if(!R?.k||R.main||S.sportAjout===false)return 0;const act=+S.profil.activite||1.4;if(act>=1.8)return 0;
  const x=seances(j).reduce((t,e)=>{const k=kcalS(e);return k==null||(act>=1.6&&sport(e.a).q)?t:t+Math.max(0,k-act*R.repos/1440*e.min)*.72},0);
  return Math.round(x/10)*10;
}
/* Repères d'un jour précis, sport compris : le supplément va aux glucides et aux lipides. */
function reperesDu(j){const R=reperes(),b=bonusSport(j,R);return b?{...R,k:R.k+b,g:R.g+b*.65/4,l:R.l+b*.35/9,sport:b}:R}
/* Les 7 jours finis au jour affiché. Selon l'OMS, une minute intense vaut deux minutes modérées ; le renforcement se compte en jours. */
const butSport=()=>S.sportBut??150;
function semSport(j){
  const l=S.sport.filter(e=>e.d<=j&&e.d>decale(j,-7)),end=l.filter(e=>!sport(e.a).r);
  return{l,min:l.reduce((t,e)=>t+e.min,0),eq:end.reduce((t,e)=>t+e.min*e.i,0),leger:end.some(e=>!e.i),intense:end.some(e=>e.i===2),renfo:new Set(l.filter(e=>sport(e.a).r).map(e=>e.d)).size};
}
const resumeSem=w=>`${dureeS(w.min)} sur 7 jours, ${w.l.length} séance${w.l.length>1?'s':''}`;
function conseilSport(w){
  const b=butSport(),gros=w.l.filter(e=>e.i===2&&e.min>=60);
  if(new Set(gros.map(e=>e.d)).size>=3)return['p',`${gros.length} grosses séances en 7 jours`,'Si tu te sens fatigué ou courbaturé, un ou deux jours plus tranquilles aident à récupérer. Si tu as l’habitude et que tu es en forme, tout va bien.'];
  if(b&&w.eq>=b)return w.renfo<2?['b','Ton objectif de la semaine est atteint','Bravo. L’OMS conseille aussi deux jours de renforcement par semaine : squats, pompes ou musculation, même 15 minutes.']:['b','Objectif et renforcement : tout y est','Belle semaine. Garde ce rythme s’il te convient.'];
  if(!w.l.length)return['p','Rien de noté ces 7 derniers jours','Dix minutes de marche comptent déjà. Selon l’OMS, un peu d’activité vaut mieux que rien.'];
  if(b){const r=b-w.eq;return['b',w.eq?`Encore ${dureeS(Math.ceil(r/5)*5)} modérées pour ton objectif`:'C’est un bon début',w.eq?`Ou ${dureeS(Math.ceil(r/10)*5)} d’effort intense. À répartir comme tu veux, même par petits bouts.`:'Les efforts légers et le renforcement font du bien. Ils ne comptent pas dans les minutes modérées.']}
  return['b','C’est noté',`${dureeS(w.min)} d’activité sur 7 jours. Chaque séance compte, même courte.`];
}
/* ---------- icônes ----------
   Une par sport : [couleur du fond, emoji du téléphone] ou, quand aucun emoji ne convient, un dessin maison (commence par « < »). */
const T='fill="none" stroke-linecap="round" stroke-linejoin="round"',N='#2a1530';
const RAQ=(c,trous)=>`<g transform="rotate(38 24 24)"><path d="M21.500 27h5v13a2.500 2.500 0 0 1-5 0z" fill="${N}"/><path d="M24 5c7 0 11 5 11 11 0 7-5 11-8.500 14h-5C18 27 13 23 13 16 13 10 17 5 24 5z" fill="${c}"/>${trous}</g>`;
const TROUS='<g fill="#fff"><circle cx="19.500" cy="12.500" r="1.500"/><circle cx="24" cy="12.500" r="1.500"/><circle cx="28.500" cy="12.500" r="1.500"/><circle cx="19.500" cy="17.500" r="1.500"/><circle cx="24" cy="17.500" r="1.500"/><circle cx="28.500" cy="17.500" r="1.500"/><circle cx="24" cy="22" r="1.500"/></g>';
const ROUES=`<g ${T} stroke="${N}" stroke-width="3"><circle cx="13" cy="31" r="7.500"/><circle cx="35" cy="31" r="7.500"/><path d="M13 31l6-13h12l4 13M19 18l6 13h-12M25 31l6-13M31 18l-1-5h5M16 15h6"/></g>`;
const ICS={
marche:['#ffdcae','🚶'],course:['#ffc9a3','🏃'],velo:['#ffdcae','🚴'],velec:['#ffdcae',ROUES+'<path d="M27 2l-7 9h5l-2 7 8-10h-5z" fill="#d8432e"/>'],vtt:['#cfe3b4','🚵'],
velappart:['#ddcdf2',`<g ${T} stroke="${N}" stroke-width="3.200"><circle cx="16" cy="29" r="8"/><path d="M8 41h32M16 37v4M34 41V19M29 18h10M34 28L16 29M20 21l-3-11h7"/></g><circle cx="16" cy="29" r="3" fill="#d8432e"/>`],
rando:['#cfe3b4','🥾'],nordique:['#cfe3b4',`<g ${T} stroke="${N}" stroke-width="3"><path d="M15 9l-6 30M33 9l6 30"/></g><g ${T} stroke="#d8432e" stroke-width="5"><path d="M15.500 7l-1.300 6M32.500 7l1.300 6"/></g><path d="M6 36h7M35 36h7" ${T} stroke="${N}" stroke-width="3"/><path d="M18 30c2 1.500 4 1 5-1 1 3 3 4 6 5 2 .5 2.500 2 2.500 4H18z" fill="#fff"/><path d="M17.500 36.500h14.500v3H17.500z" fill="#56803a"/>`],
tennis:['#dcefa6','🎾'],padel:['#a9dcf0',RAQ('#1f6fa8',TROUS)+'<circle cx="11" cy="13" r="5" fill="#d6e83a"/><path d="M7.500 10c3 1 4 4 3 8" fill="none" stroke="#fff" stroke-width="1.500"/>'],
muscu:['#ddcdf2','🏋️'],corps:['#ddcdf2','💪'],circuit:['#ddcdf2','⏱️'],natation:['#a9dcf0','🏊'],
aquagym:['#a9dcf0',`<circle cx="24" cy="14" r="6" fill="#a8623c"/><path d="M18 13a6 6 0 0 1 12 0z" fill="#d8432e"/><g ${T} stroke="#a8623c" stroke-width="4.500"><path d="M18 26L9 16M30 26l9-10"/></g><path d="M16 30c0-7 4-8 8-8s8 1 8 8z" fill="#d8432e"/><path d="M4 30c4-4 7-4 10 0 3 4 7 4 10 0 3-4 7-4 10 0 3 4 7 4 10 0v14H4z" fill="#2b86b8"/>`],
foot:['#cfe3b4','⚽'],futsal:['#cfe3b4','🥅'],basket:['#ffc9a3','🏀'],hand:['#ffc9a3','🤾'],rugby:['#cfe3b4','🏉'],volley:['#ffe49a','🏐'],badminton:['#dcefa6','🏸'],
squash:['#dcefa6',`<g transform="rotate(38 24 24)"><path d="M24 26v15" stroke="${N}" stroke-width="4" stroke-linecap="round"/><ellipse cx="24" cy="15" rx="8.500" ry="10.500" fill="#fff" stroke="#d8432e" stroke-width="3"/><path d="M20 7v16M24 5v20M28 7v16M16 11h16M16 15h16M16 19h16" stroke="#b9a9bf" stroke-width="1"/></g><circle cx="11" cy="14" r="4" fill="${N}"/>`],
pingpong:['#f8bfb0','🏓'],pickleball:['#dcefa6',`<g transform="rotate(38 24 24)"><path d="M21.500 27h5v13a2.500 2.500 0 0 1-5 0z" fill="${N}"/><rect x="14" y="5" width="20" height="24" rx="6" fill="#56803a"/></g><circle cx="12" cy="14" r="6.500" fill="#ffd45c"/><g fill="#b98a10"><circle cx="10" cy="12" r="1.200"/><circle cx="14" cy="12" r="1.200"/><circle cx="12" cy="16" r="1.200"/></g>`],
fitness:['#ddcdf2','🤸'],zumba:['#f7cfe1','🎶'],danse:['#f7cfe1','💃'],yoga:['#f7cfe1','🧘'],
pilates:['#f7cfe1',`<rect x="4" y="36" width="40" height="5" rx="2.500" fill="#6b4a8f"/><circle cx="11" cy="24" r="5" fill="#a8623c"/><g ${T} stroke-width="5.500"><path d="M15 29l8 5" stroke="#d8432e"/><path d="M23 34L38 17" stroke="${N}"/></g><path d="M17 28l13-4" ${T} stroke="#a8623c" stroke-width="3.500"/>`],
elliptique:['#ddcdf2',`<g ${T} stroke="${N}" stroke-width="3.200"><path d="M6 42h36M12 42v-7M35 42V14M35 14l-6-5M12 35l22-3M20 41l9-29"/></g><circle cx="12" cy="31" r="6" fill="#d8432e"/><rect x="31" y="9" width="9" height="6" rx="2" fill="#2b86b8"/>`],
rameur:['#ddcdf2','🚣'],escaliers:['#ffdcae',`<path d="M6 42V34h9v-8h9v-8h9v-8h9v32z" fill="#8a5a3b"/><path d="M7 25L23 9M23 9h-8M23 9v8" ${T} stroke="#d8432e" stroke-width="3.500"/>`],
corde:['#ddcdf2',`<path d="M9 31C-3 -4 51 -4 39 31" ${T} stroke="${N}" stroke-width="2.600"/><g ${T} stroke="#d8432e" stroke-width="5.500"><path d="M9 31l1.500 7M39 31l-1.500 7"/></g><path d="M16 24c2 1.500 4 1 5.500-1 1 3.500 4 5 7.500 6 3 .8 4 2 4 5H16z" fill="#fff"/><path d="M15.500 34H33.500v3.500H15.500z" fill="#f0a028"/><path d="M19 42h3M27 42h3" ${T} stroke="${N}" stroke-width="2.200"/>`],
boxe:['#f8bfb0','🥊'],martial:['#f8bfb0','🥋'],escalade:['#cfe3b4','🧗'],roller:['#f7cfe1','🛼'],patin:['#d3e7f7','⛸️'],ski:['#d3e7f7','⛷️'],skifond:['#d3e7f7','🎿'],
raquettes:['#d3e7f7',`<g transform="rotate(14 24 24)"><g fill="#fff" stroke="#d8432e" stroke-width="3"><path d="M15 5c5 0 7 5 7 11s-2 11-4 15l-3 10-3-10c-2-4-4-9-4-15S10 5 15 5z"/><path d="M34 5c5 0 7 5 7 11s-2 11-4 15l-3 10-3-10c-2-4-4-9-4-15S29 5 34 5z"/></g><path d="M9 15h12M10 23h10M28 15h12M29 23h10" stroke="${N}" stroke-width="2.200"/></g>`],
kayak:['#a9dcf0','🛶'],surf:['#a9dcf0','🏄'],cheval:['#cfe3b4','🐎'],golf:['#cfe3b4','⛳'],autre:['#ffe49a','⭐']};
const icS=(k,cl='')=>{const[c,x]=ICS[k]||ICS.autre;return`<span class="ics ${cl}" style="background:${c}" aria-hidden="true">${x[0]==='<'?`<svg viewBox="0 0 48 48">${x}</svg>`:x}</span>`};
/* ---------- affichage ---------- */
const icSport='<svg class="icr" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="24" fill="#fff"/><g transform="translate(5 5) scale(.8)"><path d="M8 17c3 2 6 1.500 8-1.500l3-2.500c2 5 6 8.500 12 10 5 1.300 9 2.500 9 7v2H8z" fill="#5fb3c9"/><path d="M8 26c8 0 12 4 18 4h14v2H8z" fill="#f0a028"/><path d="M7 32h34v1.500a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3z" fill="#2a1530"/><path d="M21 19l3.500-2.500M24.500 22l3.300-2.700M28.500 24l2.700-2.800" stroke="#d8432e" stroke-width="2.200" stroke-linecap="round"/></g></svg>';
const totS=l=>{const k=l.map(kcalS).filter(x=>x!=null),t=k.reduce((a,b)=>a+b,0);return k.length?`${k.length<l.length?'au moins':'environ'} ${rondS(t)} kcal`:''};
const minS=l=>l.reduce((s,e)=>s+e.min,0);
/* La semaine montrée finit aujourd'hui, sauf si on regarde un jour plus ancien. */
const finSem=()=>{const a=jourStr();return jour>decale(a,-7)?a:jour};
/* Carte de l'accueil : autre couleur, autre forme et bouton écrit, pour ne pas la confondre avec un repas. */
function blocSport(){
  const l=seances(jour),w=semSport(finSem()),t=totS(l);
  return`<section class="spo"><div class="li"><h2 class="grow"><a class="spa" href="#sport" data-a="sport">${icSport}<span><b class="rpn">Sport${ic('d')}</b><span class="spt">${l.length?`${dureeS(minS(l))}${t?`, ${t}`:''}`:w.l.length?resumeSem(w):'Rien de noté'}</span></span></a></h2><button class="spb" data-a="sportPlus" aria-label="Ajouter une séance de sport">+ Séance</button></div>
  ${l.length?`<div class="spl">${l.map(e=>`<span>${icS(e.a,'mi')}<b>${esc(nomS(e))}</b> ${dureeS(e.min)}</span>`).join('')}</div><p class="spt">${resumeSem(w)}</p>`:''}</section>`;
}
/* Sept jours en barres, avec l'icône du sport le plus long de chaque jour. Toucher un jour l'affiche. */
function bandeSport(){
  const f=finSem(),js=Array.from({length:7},(_,i)=>decale(f,i-6)).map(j=>[j,seances(j)]),mx=Math.max(30,...js.map(x=>minS(x[1])));
  return`<div class="sbd" role="group" aria-label="Choisir le jour">${js.map(([j,l])=>{const m=minS(l),g=l.slice().sort((a,b)=>b.min-a.min)[0],d=versDate(j);
    return`<button data-a="jour" data-j="${j}" ${j===jour?'aria-current="date"':''} aria-label="${dateLongue(j)}, ${m?dureeS(m):'pas de sport'}"><span class="sbh"><i style="height:${m?Math.max(8,m/mx*100):0}%"></i></span>${g?icS(g.a,'mi'):'<span class="ics mi no"></span>'}<span>${j===jourStr()?'auj.':d.toLocaleDateString('fr-FR',{weekday:'short'}).replace('.','')}</span></button>`}).join('')}</div>`;
}
/* Le mois du jour affiché : totaux, puis les sports pratiqués, du plus long au plus court. */
function moisSport(){
  const m=jour.slice(0,7),l=S.sport.filter(e=>e.d.startsWith(m));if(!l.length)return'';
  const g=new Map;for(const e of l){const n=nomS(e),x=g.get(n)||{a:e.a,n,min:0,c:0,km:0};x.min+=e.min;x.c++;x.km+=e.km||0;g.set(n,x)}
  const t=[...g.values()].sort((a,b)=>b.min-a.min),js=new Set(l.map(e=>e.d)).size,st=(v,n)=>`<div><b class="num">${v}</b><span>${n}</span></div>`;
  return`<section class="smo"><h2>${maj1(versDate(jour).toLocaleDateString('fr-FR',{month:'long',year:m.slice(0,4)===jourStr().slice(0,4)?undefined:'numeric'}))}</h2><div class="sst">${st(dureeS(minS(l)),'d’activité')}${st(l.length,'séance'+(l.length>1?'s':''))}${st(js,js>1?'jours actifs':'jour actif')}</div>
  <div class="liste">${t.slice(0,5).map(x=>`<div class="smr">${icS(x.a)}<span><b>${esc(x.n)}</b><span class="pt">${x.c} séance${x.c>1?'s':''}${x.km?`, ${nb(x.km,1)} km`:''}</span><span class="jauge"><span style="width:${x.min/t[0].min*100}%"></span></span></span><b class="num">${dureeS(x.min)}</b></div>`).join('')}</div></section>`;
}
function semaineSport(j){
  const w=semSport(j),b=butSport(),[c,h,x]=conseilSport(w);
  return`<p class="pt num" style="white-space:normal">${w.l.length?resumeSem(w):'Aucune séance sur 7 jours'}</p>${b?`<div class="nuj" style="margin-top:10px"><span class="jauge" role="img" aria-label="${nb(w.eq)} minutes sur ${nb(b)}"><span style="width:${Math.min(100,w.eq/b*100)}%;background:#5f8f1c"></span></span><b class="num">${nb(w.eq)} / ${nb(b)} min</b></div><p class="pt" style="margin-top:4px">Minutes modérées${w.intense?' : l’effort intense compte double':''}. Renforcement : ${w.renfo} jour${w.renfo>1?'s':''} sur 2 conseillés.</p>`:''}<div class="bil" style="margin-top:14px;padding-bottom:2px"><ul><li class="${c}"><i aria-hidden="true"><svg viewBox="0 0 24 24">${ICB[c]}</svg></i><div><b>${h}</b><p>${x}</p></div></li></ul></div>`;
}
function vSport(){
  const l=seances(jour),R=reperes(),B=bonusSport(jour,R),act=+S.profil.activite||1.4,t=totS(l);
  const mot=!l.length||!R?.k?'':B?`Ton repère du jour monte de ${nb(B)} kcal. C’est moins que la dépense de la séance, et c’est voulu.`:R.main||S.sportAjout===false?'':act>=1.8?'Ton réglage « Très actif » compte déjà le sport : ton repère ne change pas.':act>=1.6&&l.every(e=>sport(e.a).q)?'Ton réglage « Un peu actif » compte déjà la marche et le vélo : ton repère ne change pas.':'';
  const auj=jour===jourStr(),sem=semSport(finSem());
  return`<header class="nappe spn"><div class="in"><button class="ret" data-a="accueil">${ic('g')}Journal</button><div class="li" style="margin-top:6px"><div class="grow"><h1>Sport</h1><p class="pt">${esc(dateLongue(jour))}</p>${auj?'':`<button class="retj" data-a="jour" data-j="${jourStr()}">Revenir à aujourd'hui</button>`}</div>${l.length?`<div class="spi">${[...new Set(l.map(e=>e.a))].slice(0,3).map(k=>icS(k,'gd')).join('')}</div>`:icSport}</div>
  ${l.length?`<div class="li wrap" style="align-items:baseline;gap:8px;margin-top:12px"><span class="gros num" style="font-size:44px">${dureeS(minS(l))}</span>${t?`<b>${t}</b>`:''}</div>`:''}</div></header>
  <div class="in rpp"><section><h2>${esc(titreJour(jour))}</h2>${l.length?`<div class="liste">${l.map(e=>{const k=kcalS(e);return`<button class="prod sp" data-a="sportModif" data-id="${e.id}">${icS(e.a)}<span><b class="nomp">${esc(nomS(e))}</b><span class="pt num">${dureeS(e.min)}${e.km?`, ${nb(e.km,2)} km`:''} · ${EFFORT[e.i].toLowerCase()}</span></span><span class="num kc">${k==null?'<span class="pt">calories<br>inconnues</span>':`<b>${e.kcal!=null?nb(k):'≈ '+rondS(k)}</b><span class="pt">kcal</span>`}</span></button>`}).join('')}</div>${mot?`<p class="note">${mot}</p>`:''}`:`<p class="pt" style="margin-top:4px">${auj?'Rien de noté pour le moment. Une marche compte aussi.':'Rien de noté ce jour-là.'}</p>`}
  <button class="btn plein" style="margin-top:12px" data-a="sportPlus">+ Ajouter une séance</button></section>
  <section class="ssm"><h2>${finSem()===jourStr()?'Ces 7 derniers jours':'7 jours, jusqu’à cette date'}</h2>${sem.l.length?bandeSport():''}${semaineSport(finSem())}</section>
  ${moisSport()}
  <button class="btn sec plein" data-a="sportRegler">Régler mon objectif</button><button class="txt" data-a="sportInfo">D’où viennent ces chiffres</button></div>`;
}
const ligneS=s=>`<button class="vr" style="margin:0" data-a="sportChoix" data-k="${s.k}">${icS(s.k,'mi')}<span class="grow">${esc(s.n)}</span>${ic('d')}</button>`;
function trouverS(q){const w=cle(q);return SPORTS.filter(s=>s.k!=='autre'&&w.every(x=>cle(s.n+' '+(s.m||'')).some(y=>y.startsWith(x))))}
function listeS(q){
  if(q.trim()){const l=trouverS(q);return(l.length?'':'<p class="pt">Pas dans la liste. Tu peux le noter quand même.</p>')+l.map(ligneS).join('')+`<button class="vr" style="margin:0" data-a="sportChoix" data-k="autre" data-n="${esc(q.trim().slice(0,40))}">${icS('autre','mi')}<span class="grow">Autre : ${esc(q.trim().slice(0,40))}</span>${ic('d')}</button>`}
  const vus=new Set,der=S.sport.slice().sort((a,b)=>a.d<b.d?1:-1).filter(e=>{const k=nomS(e);return!vus.has(k)&&vus.add(k)}).slice(0,4);
  return(der.length?`<h3>Mes derniers</h3>${der.map(e=>`<button class="vr" style="margin:0" data-a="sportChoix" data-k="${e.a}" data-id="${e.id}">${icS(e.a,'mi')}<span class="grow">${esc(nomS(e))}<span class="pt" style="display:block;font-weight:400">${dureeS(e.min)}</span></span>${ic('d')}</button>`).join('')}<h3 style="margin-top:8px">Tous les sports</h3>`:'')+SPORTS.map(ligneS).join('');
}
/* Saisie d'une séance : e = séance à modifier, m = séance reprise comme modèle */
function formSport(k,{e,m,n}={}){
  const s=sport(k),z=e||m;let o=z?z.o:s.o.length===1?0:-1;const d=e?.d||jour;
  const lis=()=>{const min=Math.round(lire($('#smin').value)),km=s.v?lire($('#skm').value):null,kc=lire($('#skc').value),c=s.o[o],v=km&&min?km/(min/60):null,met=v?metVitesse(k,v):c?.[2]??null;
    return{x:{a:k,n:s.k==='autre'?($('#snom').value.trim()||undefined):undefined,o,min,km:km||undefined,met,i:met?effort(met):c?.[3]??(c?.[2]?effort(c[2]):v?1:null),kcal:kc>0?kc:undefined,d:$('#sd').value||d},v}};
  const maj=()=>{const{x,v}=lis(),r=$('#sres');
    if(!(x.min>0)||(o<0&&!v)){r.innerHTML='<span class="pt">Remplis la durée et l’effort pour voir l’estimation.</span>';return}
    const c=kcalS(x),p=c==null?pourquoi(x):'';
    r.innerHTML=`${c==null?`<b>Calories inconnues</b><p class="pt">${p}</p>`:`<b class="num">${x.kcal?nb(c):'Environ '+rondS(c)} kcal</b><p class="pt">${x.kcal?'Le chiffre que tu as tapé.':'Une moyenne pour ton poids. Ta dépense réelle peut être assez différente.'}</p>`}${v?`<p class="pt num">Vitesse moyenne : ${nb(v,1)} km/h</p>`:''}`};
  ouvrir(s.k==='autre'?'Autre activité':s.n,`${s.k==='autre'?`<label>Nom de l’activité<input id="snom" maxlength="40" autocomplete="off" value="${esc(z?.n||n||'')}"></label>`:''}
  <label>Durée (minutes)<input id="smin" inputmode="numeric" autocomplete="off" value="${z?nb(z.min).replace(/\s/g,''):''}"></label><div class="puw dur">${[20,30,45,60,90].map(x=>`<button type="button" data-min="${x}">${dureeS(x)}</button>`).join('')}</div>
  <div role="group" aria-label="Effort" style="display:grid;gap:8px"><b>${s.v?'Allure':'Effort'}</b>${s.o.map(([a,b],i)=>`<button type="button" class="ch" data-o="${i}" aria-pressed="${i===o}"><b>${a}</b>${b?`<span class="pt">${b}</span>`:''}</button>`).join('')}</div>
  ${s.v?`<label>Distance en km (facultatif)<input id="skm" inputmode="decimal" autocomplete="off" value="${z?.km?nb(z.km,2):''}"><span class="pt">Plus précis : la vitesse remplace alors l’allure choisie. Compte le terrain comme plat.</span></label>`:''}
  <details ${e?.kcal?'open':''}><summary>J’ai déjà un chiffre de calories</summary><label style="margin-top:8px">Calories (kcal)<input id="skc" inputmode="numeric" autocomplete="off" value="${e?.kcal?nb(e.kcal).replace(/\s/g,''):''}"><span class="pt">Donné par une autre appli ou une montre. Il remplace l’estimation.</span></label></details>
  <label>Date<input id="sd" type="date" value="${d}" max="${jourStr()}"></label>
  <div class="note" id="sres" aria-live="polite"></div><button class="btn plein" id="ok">${e?'Enregistrer':'Ajouter'}</button>${e?'<button class="txt" id="sup">Retirer cette séance</button>':''}`,{pret(){
    const f=$('#sheet');f.oninput=maj;
    $$('[data-min]',f).forEach(b=>b.onclick=()=>{$('#smin').value=b.dataset.min;maj()});
    $$('[data-o]',f).forEach(b=>b.onclick=()=>{o=+b.dataset.o;$$('[data-o]',f).forEach(y=>y.setAttribute('aria-pressed',y===b));maj()});
    if(e)$('#sup').onclick=()=>{S.sport=S.sport.filter(y=>y.id!==e.id);garder();fermer();toast('Séance retirée')};
    $('#ok').onclick=()=>{const{x,v}=lis();
      if(!(x.min>0&&x.min<=1440))return toast('Indique une durée en minutes');if(o<0&&!v)return toast(s.v?'Choisis une allure, ou tape la distance':'Choisis un effort');
      if(x.kcal>10000)return toast('Calories à vérifier');if(x.d>jourStr())return toast('Cette date est dans le futur');
      if(e)S.sport=S.sport.map(y=>y.id===e.id?{...x,id:e.id}:y);else S.sport.push({...x,id:uid()});garder();fermer();toast(e?'Séance modifiée':'Séance ajoutée')};
    maj()}});
}
const lienS=(u,t)=>`<a class="src" href="${u}" target="_blank" rel="noopener">${t}</a>`;
const ACTIONS_SPORT={
  sport(){depuisAccueil=true;location.hash='sport'},
  sportPlus(){ouvrir('Ajouter du sport','<input id="sq" type="search" placeholder="Chercher un sport" aria-label="Chercher un sport" autocomplete="off"><div id="sz" style="display:grid;gap:8px"></div>',{haut:1,pret(){const z=$('#sz'),i=$('#sq');z.innerHTML=listeS('');i.oninput=()=>z.innerHTML=listeS(i.value)}})},
  sportChoix(d){formSport(d.k,{m:S.sport.find(e=>e.id===d.id),n:d.n})},
  sportModif(d){const e=S.sport.find(x=>x.id===d.id);if(e)formSport(e.a,{e})},
  sportRegler(){ouvrir('Objectif de sport',`<label>Minutes modérées par semaine<input id="sb" inputmode="numeric" value="${butSport()||''}" placeholder="Aucun objectif"></label><p class="pt">L’OMS conseille au moins 150 minutes modérées, ou 75 intenses. Laisse vide pour ne pas avoir d’objectif.</p><label class="li" style="font-size:16px"><input type="checkbox" id="sa" ${S.sportAjout===false?'':'checked'}><span>Ajouter une partie du sport à mes calories conseillées</span></label><p class="pt">Sert seulement si les repères sont activés dans Profil, avec le calcul automatique.</p><button class="btn plein" id="ok">Enregistrer</button><button class="txt" id="au">Revenir à 150 minutes</button>`,{pret(){$('#au').onclick=()=>{$('#sb').value=150};$('#ok').onclick=()=>{const t=$('#sb').value.trim(),v=t?lire(t):0;if(v==null||v<0||v>3000)return toast('Valeur à vérifier');S.sportBut=v;S.sportAjout=$('#sa').checked;garder();fermer();toast('Enregistré')}}})},
  sportInfo(){ouvrir('D’où viennent ces chiffres',`<h3>Les calories : une moyenne</h3><p>Chaque activité a une valeur moyenne dans une table scientifique de référence. L’appli la multiplie par ton poids et ta durée. Ses auteurs précisent qu’elle n’est pas faite pour connaître la dépense exacte d’une personne. Elle concerne les 19 à 59 ans.</p>${lienS('https://pacompendium.com/','Compendium of Physical Activities, 2024')}<p>Un sport absent de cette table, comme le padel, n’a pas de calories : seules ses minutes comptent.</p>
  <h3>Ce qui s’ajoute à ta journée</h3><p>Ton repère compte déjà ce que tu aurais dépensé sans bouger pendant ce temps : on le retire. Ensuite, on garde 72 % du reste, car le corps compense en moyenne 28 % d’une activité en plus en dépensant moins ailleurs. Cela varie beaucoup selon les personnes.</p>${lienS('https://pubmed.ncbi.nlm.nih.gov/34453886/','Careau et al., Current Biology, 2021')}<p>Si ton activité dans Profil est « Un peu actif », la marche et le vélo y sont déjà. Avec « Très actif », rien n’est ajouté.</p>
  <h3>L’objectif de la semaine</h3><p>Pour un adulte : 150 à 300 minutes modérées, ou 75 à 150 minutes intenses, plus du renforcement au moins deux jours par semaine.</p>${lienS('https://pmc.ncbi.nlm.nih.gov/articles/PMC7719906/','Recommandations de l’OMS, 2020')}<p class="pt">En cas de maladie, de grossesse, de douleur dans la poitrine ou de longue pause, demande l’avis d’un médecin avant un effort intense.</p>`,{haut:1})}
};
