'use strict';
/* Idées de repas : goûts de chacun, générateur sans IA, et passage par l'IA du téléphone.
   Chargé avant app.js, qui fournit S, ouvrir, info, chercher… au moment de l'usage. */
const plat0=s=>String(s).toLowerCase().replace(/œ/g,'oe').replace(/’/g,"'").normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const APPS=[['a','Air fryer','🍟'],['f','Four','🔥'],['p','Plaques','🍳'],['m','Micro-ondes','♨️'],['x','Mixeur','🥤']];
const nomApp=k=>APPS.find(a=>a[0]===k)?.[1]||'';
const ENVIES=[['rapide','Rapide','⏱️'],['surgeles','Avec des surgelés','❄️'],['prot','Riche en protéines','💪'],['gourmand','Gourmand','🧀'],['leger','Léger','🥗'],['budget','Petit budget','🪙']];
/* Aliments à écarter, reconnus par leur nom. Prudent, mais ne remplace pas la lecture d'une étiquette. */
const EVITER=[['gluten','Gluten',/\b(pates?|pains?|semoule|boulgour|farine|tortillas? de ble|flocons?|avoine|sauce soja|nouilles?|macaronis?|spaghetti|gnocchis?|galettes?|chapelure|raviolis?|falafels?|nuggets|panes?|biscuits?)\b/],['lait','Lait et fromage',/\b(lait(?! de coco)|yaourts?|fromages?|feta|halloumi|mozzarella|parmesan|emmental|beurre(?! de caca)|creme|chevre|cheddar|reblochon|pesto|raviolis?|nuggets)\b/],['oeuf','Œufs',/\b(oeufs?|raviolis?|gnocchis?|nuggets)\b/],['coque','Fruits à coque',/\b(amandes?|noix|noisettes?|cajou|pistaches?|pesto)\b/],['arachide','Cacahuètes',/\b(cacahuetes?|arachides?)\b/],['soja','Soja',/\b(soja|tofu)\b/],['poisson','Poisson',/\b(saumon|thon|cabillaud|sardines?|maquereau|colin|poissons?)\b/],['crustace','Crustacés',/\b(crevettes?|surimi)\b/],['sesame','Sésame',/\b(sesame|houmous|falafels?)\b/],['porc','Porc',/\b(porc|jambon|lardons?|chorizo|saucisses?)\b/],['boeuf','Bœuf',/\b(boeuf|raviolis)\b/]];
const gouts=()=>({app:[],envies:[],eviter:[],autres:'',nb:0,...S.gouts});
const autresMots=()=>plat0(gouts().autres).split(/[,;\n]| et /).map(s=>cle(s)).filter(w=>w.length);
/* Un nom d'aliment est-il permis par les goûts ? */
function permis(nom){
  const x=plat0(nom),g=gouts();
  if(g.eviter.some(k=>EVITER.find(e=>e[0]===k)?.[2].test(x)))return false;
  const m=cle(nom);return!autresMots().some(w=>w.every(y=>m.some(z=>z.startsWith(y))));
}
const possible=apps=>{const m=gouts().app;return!m.length||!apps||apps.split(' ').every(g=>g==='-'||[...g].some(a=>m.includes(a)))};
const convient=r=>r.mien||((accepte[S.profil.regime]||accepte.tout)(r.r)&&possible(info(r).app)&&r.i.every(i=>permis(i[2])));
/* Note d'une recette : envies choisies, ressemblance avec les favoris, et un peu de hasard qui change chaque jour */
function pourToi(l){
  const g=gouts(),fav=toutesRecettes().filter(r=>S.favoris.includes('r:'+r.id)).map(info),n=l.length||1;
  return melange(l).map((r,i)=>{const x=info(r);let s=(1-i/n)*3;
    for(const e of g.envies)if(CATS[e][2](r))s+=2;
    if(g.app.length===1&&x.app.includes(g.app[0]))s+=1;
    if(fav.some(f=>f.pays&&f.pays===x.pays))s+=1;if(fav.some(f=>[...f.sty].some(c=>'PSATD'.includes(c)&&x.sty.includes(c))))s+=1;
    return[s,r]}).sort((a,b)=>b[0]-a[0]).map(x=>x[1]);
}

/* ---------- questions sur les goûts ---------- */
const puce=(on,attr,t)=>`<button type="button" ${attr} aria-pressed="${!!on}">${t}</button>`;
function questionnaire(){
  let e=0;const g=gouts();let reg=S.profil.regime||'';
  const Q=[
    ['Que manges-tu ?','Un seul choix.',()=>[['','De tout'],['pescetarien','Poisson, pas de viande'],['vegetarien','Végétarien'],['vegan','Vegan']].map(([k,n])=>puce(reg===k,`data-reg="${k}"`,n)).join('')],
    ['Des aliments à éviter ?','Allergie, choix ou simple dégoût.',()=>EVITER.map(([k,n])=>puce(g.eviter.includes(k),`data-m="eviter" data-v="${k}"`,n)).join(''),()=>`<label>Autres, séparés par des virgules<input id="qa" value="${esc(g.autres)}" placeholder="champignon, coriandre" autocomplete="off"></label><p class="pt">En cas d'allergie, vérifie toujours les étiquettes : l'appli se base seulement sur le nom des ingrédients.</p>`],
    ['Avec quoi peux-tu cuisiner ?','Coche tout ce que tu as. Les recettes impossibles chez toi seront masquées.',()=>APPS.map(([k,n,i])=>puce(g.app.includes(k),`data-m="app" data-v="${k}"`,`${i} ${n}`)).join('')],
    ['Qu’est-ce qui te plaît ?','Ces recettes passeront en premier.',()=>ENVIES.map(([k,n,i])=>puce(g.envies.includes(k),`data-m="envies" data-v="${k}"`,`${i} ${n}`)).join('')],
    ['Pour combien de personnes ?','Les quantités s’adapteront.',()=>[1,2,3,4,5,6].map(n=>puce(g.nb===n,`data-nb="${n}"`,n)).join('')]];
  ouvrir('Tes goûts',()=>{const[t,a,f,x]=Q[e];return`<div class="etp" role="img" aria-label="Question ${e+1} sur ${Q.length}">${Q.map((_,i)=>`<i${i<=e?' class="on"':''}></i>`).join('')}</div><h3 class="qt">${t}</h3><p class="pt">${a}</p><div class="puw">${f()}</div>${x?x():''}<button class="btn plein" id="qs">${e<Q.length-1?'Continuer':'Terminer'}</button>${e?'<button class="txt" id="qr">Question précédente</button>':''}`},
  {haut:1,pret(){const d=$('#sheet'),lis=()=>{if($('#qa'))g.autres=$('#qa').value.trim()};
    $$('[data-reg]',d).forEach(b=>b.onclick=()=>{reg=b.dataset.reg;peindre()});
    $$('[data-nb]',d).forEach(b=>b.onclick=()=>{const n=+b.dataset.nb;g.nb=g.nb===n?0:n;peindre()});
    $$('[data-m]',d).forEach(b=>b.onclick=()=>{const l=g[b.dataset.m],v=b.dataset.v,i=l.indexOf(v);i<0?l.push(v):l.splice(i,1);b.setAttribute('aria-pressed',i<0)});
    // Chaque réponse est gardée tout de suite : on peut fermer à n'importe quelle question.
    const suite=n=>{lis();S.gouts=g;S.profil.regime=reg;garder();e+=n;if(e>=Q.length){fermer();toast('Tes recettes sont à jour')}else peindre()};
    $('#qs').onclick=()=>suite(1);if($('#qr'))$('#qr').onclick=()=>suite(-1)}});
}

/* ---------- générateur ---------- */
/* clé : [nom, dans un titre, code Ciqual, rôle, g par personne, cuisson, régime, mots reconnus, surgelé]
   rôle : F féculent, P protéine, L légume, S sauce, K fromage.
   cuisson en minutes : a air fryer à 190 °C, f four à 200 °C, p plaques, m micro-ondes, c peut se manger froid ou cru, e à l'eau bouillante. */
const GEN={
pates:['Pâtes','pâtes',9810,'F',75,{e:10},'',/\b(pates?|spaghettis?|macaronis?|coquillettes?|penne|tagliatelles?|fusilli)\b/],
riz:['Riz','riz',9119,'F',65,{e:12},'',/\briz\b/],
gnocchi:['Gnocchis','gnocchis',26264,'F',170,{a:14,f:20,p:8,e:3},'v',/\bgnocchis?\b/],
pdt:['Pommes de terre','pommes de terre',4008,'F',230,{a:20,f:35,p:20,m:8,e:20},'',/\b(pommes? de terre|patates?(?! douce))\b/],
patate:['Patate douce','patate douce',4101,'F',220,{a:17,f:28,p:15,m:7,e:15},'',/\bpatates? douces?\b/],
frites:['Frites surgelées','frites',4044,'F',170,{a:16,f:25},'',/\bfrites?\b/,1],
semoule:['Semoule','semoule',9610,'F',60,{e:5,c:1},'',/\b(semoule|couscous)\b/],
quinoa:['Quinoa','quinoa',9340,'F',60,{e:12,c:1},'',/\bquinoa\b/],
nouilles:['Nouilles de blé','nouilles',9863,'F',70,{e:4},'v',/\b(nouilles?|ramen|udon)\b/],
tortilla:['Tortillas de blé','tortillas',7815,'F',62,{a:5,p:4,f:8,c:1},'',/\b(tortillas?|wraps?|galettes? de ble)\b/],
pain:['Pain complet','pain',7110,'F',80,{a:4,f:6,p:4,c:1},'',/\b(pain|baguette|tartines?)\b/],
poischiche:['Pois chiches en conserve','pois chiches',20532,'F',130,{a:14,f:22,p:8,m:3,c:1},'',/\bpois chiches?\b/],
haricot:['Haricots rouges en conserve','haricots rouges',20524,'F',130,{p:8,m:3,c:1},'',/\bharicots? rouges?\b/],
lentille:['Lentilles cuites','lentilles',20587,'F',150,{p:6,m:3,c:1},'',/\blentilles?\b/],
poulet:['Blanc de poulet','poulet',36017,'P',130,{a:15,f:22,p:10},'w',/\b(poulet|volaille)\b/],
dinde:['Escalope de dinde','dinde',36304,'P',130,{a:12,f:18,p:9},'w',/\bdinde\b/],
boeuf:['Bœuf haché 5 %','bœuf',6250,'P',125,{a:11,p:9},'w',/\b(boeuf|steaks?|viande hachee)\b/],
porc:['Filet mignon de porc','porc',28204,'P',130,{a:16,f:25,p:12},'w',/\b(porc|filet mignon)\b/],
jambon:['Jambon cuit','jambon',28900,'P',60,{a:4,f:6,p:3,m:1,c:1},'w',/\bjambon\b/],
lardons:['Lardons fumés','lardons',28720,'P',40,{a:8,p:6},'w',/\b(lardons?|bacon)\b/],
saumon:['Pavé de saumon','saumon',26036,'P',130,{a:9,f:14,p:8,m:4},'q',/\bsaumon\b/],
colin:['Colin surgelé','colin',26048,'P',140,{a:13,f:20,p:12,m:6},'q',/\b(colin|merlu|cabillaud|poisson blanc|poissons?(?! pan))\b/,1],
panes:['Poisson pané surgelé','poisson pané',26029,'P',120,{a:11,f:16,p:9},'q',/\b(poissons? panes?|batonnets)\b/,1],
nuggets:['Nuggets de poulet','nuggets',36027,'P',110,{a:10,f:15},'w',/\bnuggets?\b/,1],
crevettes:['Crevettes surgelées','crevettes',10038,'P',130,{a:8,p:6,m:4},'q',/\bcrevettes?\b/,1],
thon:['Thon au naturel','thon',26039,'P',80,{a:4,f:6,p:3,m:1,c:1},'q',/\bthon\b/],
sardines:['Sardines en boîte','sardines',26040,'P',70,{a:4,f:5,p:3,c:1},'q',/\bsardines?\b/],
oeufs:['Œufs','œufs',22000,'P',110,{p:5,e:10},'v',/\boeufs?\b/],
tofu:['Tofu nature','tofu',20904,'P',125,{a:14,f:22,p:9,m:3,c:1},'',/\btofu\b/],
falafel:['Falafels','falafels',25590,'P',120,{a:10,f:14,p:8},'',/\bfalafels?\b/],
epinards:['Épinards surgelés','épinards',20083,'L',150,{a:10,f:15,p:8,m:4},'',/\bepinards?\b/,1],
brocoli:['Brocoli','brocoli',20057,'L',180,{a:9,f:18,p:9,m:5},'',/\bbrocolis?\b/],
choufleur:['Chou-fleur','chou-fleur',20016,'L',180,{a:14,f:25,p:12,m:7},'',/\bchoux?[ -]fleurs?\b/],
courgette:['Courgette','courgette',20020,'L',180,{a:12,f:22,p:10,m:5},'',/\bcourgettes?\b/],
carotte:['Carottes','carottes',20009,'L',120,{a:17,f:30,p:14,m:7,c:1},'',/\bcarottes?\b/],
haricotvert:['Haricots verts surgelés','haricots verts',20070,'L',160,{a:12,f:20,p:9,m:7},'',/\bharicots? verts?\b/,1],
petitpois:['Petits pois surgelés','petits pois',20084,'L',120,{p:7,m:5},'',/\bpetits? pois\b/,1],
melange:['Légumes surgelés en mélange','légumes',20101,'L',180,{a:14,f:22,p:10,m:7},'',/\b(legumes? surgeles?|poelee|melange de legumes)\b/,1],
champignon:['Champignons','champignons',20056,'L',120,{a:10,f:16,p:8,m:4},'',/\bchampignons?\b/],
poivron:['Poivron','poivron',20087,'L',120,{a:12,f:25,p:10,m:5,c:1},'',/\bpoivrons?\b/],
tomate:['Tomates','tomates',20385,'L',140,{a:8,f:15,p:7,m:3,c:1},'',/\btomates?(?! concass)\b/],
aubergine:['Aubergine','aubergine',20053,'L',160,{a:16,f:30,p:14},'',/\baubergines?\b/],
poireau:['Poireau','poireau',20039,'L',150,{f:25,p:12,m:8},'',/\bpoireaux?\b/],
butternut:['Butternut','butternut',20138,'L',200,{a:18,f:30,p:15,m:9},'',/\b(butternut|courge|potimarron)\b/],
oignon:['Oignon','oignon',20034,'L',50,{a:12,f:25,p:8,m:4,c:1},'',/\boignons?\b/],
concombre:['Concombre','concombre',20019,'L',120,{c:1},'',/\bconcombres?\b/],
salade:['Laitue','laitue',20031,'L',50,{c:1},'',/\b(salade|laitue|roquette)\b/],
avocat:['Avocat','avocat',13004,'L',60,{c:1},'',/\bavocats?\b/],
mais:['Maïs en conserve','maïs',20066,'L',60,{p:3,m:2,c:1},'',/\bmais\b/],
creme:['Crème légère','crème',19430,'S',50,{},'v',/\bcreme\b/],
coulis:['Coulis de tomate','sauce tomate',20260,'S',120,{},'',/\b(coulis|sauce tomate|tomates concassees|puree de tomate)\b/],
coco:['Lait de coco','lait de coco',18041,'S',70,{},'',/\bcoco\b/],
soja:['Sauce soja','sauce soja',11104,'S',12,{},'',/\b(sauce )?soja\b/],
pesto:['Pesto','pesto',11179,'S',22,{},'v',/\bpesto\b/],
yaourt:['Yaourt nature','sauce au yaourt',19593,'S',60,{},'v',/\byaourts?\b/],
moutarde:['Moutarde','moutarde',11013,'S',8,{},'',/\bmoutarde\b/],
emmental:['Emmental râpé','emmental',12118,'K',25,{},'v',/\b(emmental|gruyere|fromage rape|fromage)\b/],
mozzarella:['Mozzarella','mozzarella',19590,'K',50,{},'v',/\bmozza(rella)?\b/],
feta:['Feta','feta',12066,'K',35,{},'v',/\bfeta\b/],
parmesan:['Parmesan','parmesan',12120,'K',15,{},'v',/\bparmesan\b/],
chevre:['Bûche de chèvre','chèvre',12812,'K',35,{},'v',/\bchevre\b/],
cheddar:['Cheddar','cheddar',12726,'K',25,{},'v',/\bcheddar\b/]};
const ROLES=[['F','Féculents'],['P','Protéines'],['L','Légumes'],['S','Sauces'],['K','Fromages']];
const REGOK={'':()=>true,pescetarien:x=>x!=='w',vegetarien:x=>x!=='w'&&x!=='q',vegan:x=>x===''};
const okGen=k=>(REGOK[S.profil.regime||'']||REGOK[''])(GEN[k][6])&&permis(GEN[k][0]);
const etL=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' et '+l.at(-1);
const hautDeb=s=>s[0].toUpperCase()+s.slice(1);
const nomG=k=>GEN[k][0].replace(/^./,c=>/[A-ZÉŒ]/.test(c)?c.toLowerCase():c);
/* Comprend une phrase : « j'ai un air fryer, des pâtes et des épinards, un truc rapide » */
function comprendre(t){
  const x=plat0(t),k=new Set(Object.keys(GEN).filter(g=>GEN[g][7].test(x)));
  if(/\bharicots? verts?\b/.test(x))k.delete('haricot');if(k.has('coulis')&&!/\btomates?\b/.test(x.replace(/(coulis|sauce|puree)( de)? tomates?|tomates concassees/g,'')))k.delete('tomate');
  if(/\b(une|en) salade\b/.test(x))k.delete('salade');if(k.has('panes'))k.delete('colin');if(k.has('emmental')&&/\bfromage\b/.test(x)&&['mozzarella','feta','parmesan','chevre','cheddar'].some(f=>k.has(f)))k.delete('emmental');
  const ap=/air ?-?fryer|friteuse/.test(x)?'a':/micro/.test(x)?'m':/\bfour\b/.test(x)?'f':/\b(poele|casserole|plaques?|wok)\b/.test(x)?'p':/sans (cuisson|cuire)|\bfroid\b/.test(x)?'-':'';
  const en=new Set;for(const[e,r]of[['rapide',/rapide|vite|express|presse/],['surgeles',/surgel|congel/],['prot',/protein/],['gourmand',/gourmand|reconfort|cremeu|fondant/],['leger',/\blegere?\b|\blight\b/],['budget',/budget|pas cher|economi/]])if(r.test(x))en.add(e);
  return{k,ap,en};
}
/* Modèles de plats. ap : appareils, F/P/L/S/K : ce qui va dedans (null : rien), nom : titre, fais : étapes */
const F1=['pates','riz','gnocchi','quinoa','nouilles','pdt','patate','semoule','lentille','poischiche','haricot'],CRU=['tomate','concombre','salade','carotte','avocat','poivron','mais','oignon'];
const cuit=(k,ap)=>GEN[k][5][ap],eau=k=>GEN[k][5].e?(k==='semoule'?'Verser de l’eau bouillante sur la semoule, couvrir 5 min et égrener.':`Cuire ${art(k)} à l'eau bouillante, ${GEN[k][5].e} min environ, puis égoutter.`):`Rincer et égoutter ${art(k)}.`;
const ART={riz:'le ',pain:'le ',quinoa:'le ',semoule:'la ',patate:'la ',poulet:'le ',dinde:'la ',boeuf:'le ',porc:'le ',jambon:'le ',saumon:'le ',colin:'le ',panes:'le ',thon:'le ',tofu:'le ',brocoli:'le ',choufleur:'le ',courgette:'la ',poivron:'le ',aubergine:"l'",poireau:'le ',butternut:'le ',oignon:"l'",concombre:'le ',salade:'la ',avocat:"l'",mais:'le ',creme:'la ',coulis:'la ',coco:'le ',soja:'la ',pesto:'le ',yaourt:'la ',moutarde:'la ',emmental:"l'",mozzarella:'la ',feta:'la ',parmesan:'le ',chevre:'le ',cheddar:'le '};
const art=k=>(ART[k]||'les ')+GEN[k][1];
const surveil=P=>['poulet','dinde','boeuf','porc','nuggets'].includes(P)?' Vérifier que la viande est bien cuite à cœur.':['saumon','colin'].includes(P)?' Le poisson est prêt quand la chair se défait à la fourchette.':'';
const MODELES={
cremeux:{ap:'p',F:['pates','gnocchi','riz','nouilles','quinoa','lentille','poischiche','haricot'],P:k=>cuit(k,'p')&&!['oeufs','panes','falafel'].includes(k),L:k=>cuit(k,'p'),S:['creme','coulis','coco','pesto'],K:['parmesan','emmental','feta','mozzarella'],em:c=>c.S==='coco'?'🍛':['pates','gnocchi','nouilles'].includes(c.F)?'🍝':'🥘',
  nom:c=>`${hautDeb(GEN[c.F][1])}, ${{creme:'sauce crémeuse',coulis:'sauce tomate',coco:'sauce coco',pesto:'pesto'}[c.S]}, ${etL([...c.L,c.P].filter(Boolean).map(k=>GEN[k][1]))}`,
  fais:c=>[eau(c.F),`Dans une grande poêle, chauffer l'huile et cuire ${etL([c.P,...c.L].filter(Boolean).sort((a,b)=>cuit(b,'p')-cuit(a,'p')).map(k=>`${art(k)} (${cuit(k,'p')} min)`))}, en commençant par ce qui cuit le plus longtemps.${surveil(c.P)}`,`${c.S==='pesto'?'Hors du feu, ajouter le pesto':`Ajouter ${art(c.S)} et laisser mijoter 3 min`}, puis mélanger avec ${art(c.F)}${c.K?` et ${art(c.K)}`:''}.`],t:c=>Math.max(GEN[c.F][5].e||0,...[c.P,...c.L].filter(Boolean).map(k=>cuit(k,'p')))+8},
gratin:{ap:'fa',F:['pates','gnocchi','pdt','riz','quinoa'],P:['jambon','thon','lardons','poulet'],L:k=>cuit(k,'p')&&!['mais','oignon','petitpois'].includes(k),S:['creme','coulis'],K:['emmental','mozzarella','parmesan','cheddar','chevre'],kO:1,em:()=>'🧀',
  nom:c=>`Gratin de ${GEN[c.F][1]}, ${etL([...c.L,c.P].filter(Boolean).map(k=>GEN[k][1]))}`,
  fais:c=>[eau(c.F),`Cuire à la poêle, ou couvert au micro-ondes, ${etL(c.L.map(art))}, le temps que l'eau s'évapore.${c.P==='poulet'?' Cuire aussi le poulet en morceaux 10 min à la poêle.':c.P==='lardons'?' Dorer aussi les lardons.':''}`,`Mélanger le tout avec ${art(c.S)} dans un plat${c.ap==='a'?' qui entre dans l’air fryer':''}, couvrir avec ${art(c.K)}.`,c.ap==='a'?'Gratiner 8 à 10 min à 180 °C à l’air fryer.':'Gratiner 15 min au four à 200 °C.'],t:c=>(GEN[c.F][5].e||0)+(c.ap==='a'?18:24)},
plateau:{ap:'fa',F:['pdt','patate','frites','gnocchi','poischiche','riz','semoule','quinoa','pates','nouilles','lentille','haricot'],P:(k,ap)=>cuit(k,ap)&&k!=='sardines'&&k!=='thon'&&k!=='jambon'&&k!=='lardons',L:(k,ap)=>cuit(k,ap)&&k!=='oignon'&&k!=='epinards',S:['yaourt','moutarde','pesto','soja'],K:['feta'],em:c=>({q:'🐟',w:'🍗'}[GEN[c.P]?.[6]]||'🥕'),
  nom:c=>`${hautDeb(etL([c.P,...c.L,c.F].filter(Boolean).map(k=>GEN[k][1])))}, ${c.ap==='a'?'à l’air fryer':'au four'}`,
  fais:c=>{const l=[c.P,...c.L,cuit(c.F,c.ap)&&c.F].filter(Boolean).map(k=>[k,cuit(k,c.ap)]).sort((a,b)=>b[1]-a[1]),T=l[0][1],ecart=m=>T-m<=2?0:T-m,s=[`Couper les légumes et ce qui est gros en morceaux de taille égale. Mélanger avec l'huile et ${c.ep}.`],g=new Map;l.forEach(([k,m])=>g.set(ecart(m),[...(g.get(ecart(m))||[]),k]));
    s.push([...g].map(([d,ks],i)=>i?`Après ${d} min, ajouter ${etL(ks.map(art))}.`:`${c.ap==='a'?'À l’air fryer à 190 °C':'Au four à 200 °C'}, commencer par ${etL(ks.map(art))}.`).join(' ')+` Cuisson totale : ${T} min, en remuant une fois.${surveil(c.P)}`);
    if(!cuit(c.F,c.ap))s.push(`Pendant ce temps : ${eau(c.F)[0].toLowerCase()+eau(c.F).slice(1)}`);s.push(`Servir avec ${art(c.S)}${c.K?` et ${art(c.K)}`:''}.`);return s},
  t:c=>Math.max(cuit(c.F,c.ap)||GEN[c.F][5].e||0,...[c.P,...c.L].filter(Boolean).map(k=>cuit(k,c.ap)))+8},
poelee:{ap:'p',F:['riz','nouilles','pdt','gnocchi','quinoa','semoule','patate','lentille','poischiche','haricot','pates'],P:k=>cuit(k,'p')&&!['panes','sardines'].includes(k),L:k=>cuit(k,'p'),S:['soja','moutarde','yaourt','pesto'],K:['feta','emmental'],em:()=>'🍳',
  nom:c=>`Poêlée de ${etL([...c.L,c.P].filter(Boolean).map(k=>GEN[k][1]))}, ${GEN[c.F][1]}`,
  fais:c=>[...(cuit(c.F,'p')&&!GEN[c.F][5].e?[]:[eau(c.F)]),`Chauffer l'huile avec ${c.ep}. Cuire ${etL([...c.L,c.P!=='oeufs'&&c.P].filter(Boolean).sort((a,b)=>cuit(b,'p')-cuit(a,'p')).map(k=>`${art(k)} (${cuit(k,'p')} min)`))}, en commençant par ce qui cuit le plus longtemps.${surveil(c.P)}`,`Ajouter ${art(c.F)}${c.S==='yaourt'?' et réchauffer 2 min. Servir avec la sauce au yaourt':` et ${art(c.S)}, sauter 2 min`}${c.K?`, parsemer avec ${art(c.K)}`:''}.`,...(c.P==='oeufs'?['Cuire les œufs au plat à côté et les poser dessus.']:[])],t:c=>Math.max(GEN[c.F][5].e||0,...[c.P,...c.L].filter(Boolean).map(k=>cuit(k,'p')))+7},
omelette:{ap:'p',F:['pdt','pain'],P:['oeufs'],L:k=>cuit(k,'p')&&k!=='butternut',S:null,K:['emmental','feta','chevre','cheddar'],em:()=>'🍳',nom:c=>`Omelette ${etL(c.L.map(k=>GEN[k][1]))}${c.K?`, ${GEN[c.K][1]}`:''}`,
  fais:c=>[...(c.F==='pdt'?[eau('pdt')]:[]),`Cuire ${etL(c.L.map(k=>`${art(k)} (${cuit(k,'p')} min)`))} à la poêle dans l'huile.`,`Verser les œufs battus et cuire 4 min à feu doux${c.K?`, avec ${art(c.K)}`:''}.`,`Servir avec ${art(c.F)}.`],t:c=>Math.max(...c.L.map(k=>cuit(k,'p')))+8},
micro:{ap:'m',F:['pdt','patate','riz','semoule','quinoa','lentille','poischiche','haricot','pates'],P:k=>cuit(k,'m'),L:k=>cuit(k,'m')&&!['oignon','aubergine'].includes(k),S:['yaourt','creme','coulis','pesto'],K:['emmental','feta','cheddar'],em:()=>'🥣',
  nom:c=>`${['pdt','patate'].includes(c.F)?hautDeb(GEN[c.F][1])+' garnie'+(c.F==='pdt'?'s':''):'Bol de '+GEN[c.F][1]}, ${etL([c.P,...c.L].filter(Boolean).map(k=>GEN[k][1]))}`,
  fais:c=>[cuit(c.F,'m')?`Cuire ${art(c.F)} ${cuit(c.F,'m')} min à couvert au micro-ondes, à 800 W${['pdt','patate'].includes(c.F)?', après avoir piqué la peau':''}.`:`${eau(c.F)} Sans plaques, une bouilloire et un grand bol au micro-ondes suffisent.`,`Dans un plat couvert avec un fond d'eau, cuire ${etL([...c.L,c.P].filter(Boolean).sort((a,b)=>cuit(b,'m')-cuit(a,'m')).map(k=>`${art(k)} (${cuit(k,'m')} min)`))}.${surveil(c.P)}`,`Assembler avec ${art(c.S)}${c.K?` et ${art(c.K)}`:''}.`],t:c=>(cuit(c.F,'m')||GEN[c.F][5].e||0)+Math.max(...[c.P,...c.L].filter(Boolean).map(k=>cuit(k,'m')))+4},
wrap:{ap:'pfa-',F:['tortilla','pain'],P:(k,ap)=>ap==='-'?cuit(k,'c'):cuit(k,ap)&&k!=='oeufs',L:CRU,S:['yaourt','moutarde','pesto'],K:['cheddar','feta','mozzarella','emmental'],em:c=>c.F==='pain'?'🥪':'🌯',nom:c=>`${c.F==='pain'?'Sandwich':'Wrap'} ${etL([c.P,...c.L].filter(Boolean).map(k=>GEN[k][1]))}`,
  fais:c=>[...(c.P?[c.ap==='-'?`Préparer ${art(c.P)}.`:`Cuire ${art(c.P)} en morceaux ${cuit(c.P,c.ap)} min ${{p:'à la poêle',a:'à l’air fryer à 190 °C',f:'au four à 200 °C'}[c.ap]}.${surveil(c.P)}`]:[]),`Tartiner ${art(c.F)} avec ${art(c.S)}, ajouter ${etL([c.P,...c.L,c.K].filter(Boolean).map(art))}.`,c.ap==='-'?'Refermer et servir.':`Refermer et dorer ${cuit(c.F,c.ap)} min${c.ap==='a'?' à 180 °C':''}.`],t:c=>(c.ap==='-'||!c.P?0:cuit(c.P,c.ap))+8},
salade:{ap:'-p',F:['lentille','poischiche','haricot','semoule','quinoa','pates','riz','pdt','pain'],fF:1,P:k=>cuit(k,'c'),L:CRU,S:['moutarde','yaourt','pesto'],K:['feta','mozzarella','chevre','parmesan'],em:()=>'🥗',nom:c=>`Salade de ${GEN[c.F][1]}, ${etL([...c.L,c.P].filter(Boolean).map(k=>GEN[k][1]))}`,
  fais:c=>[c.F==='pain'?'Couper le pain en dés.':eau(c.F)+(GEN[c.F][5].e?' Laisser refroidir.':''),`Couper ${etL(c.L.map(art))}${c.P?`, ajouter ${art(c.P)}`:''}${c.K?` et ${art(c.K)}`:''}.`,`Assaisonner avec l'huile et ${art(c.S)}.`],t:c=>(GEN[c.F][5].e||0)+8}};
/* Sauces proposées seulement avec ce qui leur va */
const ACCORD={soja:f=>['riz','nouilles'].includes(f),coco:f=>['riz','nouilles','quinoa','lentille','poischiche'].includes(f),pesto:f=>!['nouilles','lentille','poischiche','haricot','frites','patate'].includes(f),creme:f=>!['nouilles','haricot','poischiche'].includes(f)};
const LEG=['lentille','poischiche','haricot'];
/* Compose un plat. d : {pris:Set, sans:Set, ap, en:Set, nb, tour}. Les ingrédients choisis passent d'abord, l'appli complète le reste. */
function composer(d){
  const pris=[...d.pris].filter(k=>!d.sans.has(k)),par=r=>pris.filter(k=>GEN[k][3]===r),mesApp=gouts().app;
  const aps=[...'apfm-'].filter(a=>a===d.ap||(d.ap!=='-'&&(a==='-'||!mesApp.length||mesApp.includes(a))));
  const va=(regle,k,ap)=>regle&&(Array.isArray(regle)?regle.includes(k):!!regle(k,ap)),idees=[];
  for(const[id,M]of Object.entries(MODELES))for(const ap of aps){
    if(!M.ap.includes(ap))continue;
    const rate=['F','P','S','K'].reduce((n,r)=>n+(par(r).length&&!par(r).some(k=>va(M[r],k,ap))?1:0),0)+par('L').filter(k=>!va(M.L,k,ap)).length;
    const froid=ap==='-'&&id==='salade'?k=>cuit(k,'c'):()=>true,Fs=(par('F').filter(k=>va(M.F,k,ap)&&froid(k)));
    let note=-rate*4+['F','P','L','S','K'].reduce((n,r)=>n+par(r).filter(k=>va(M[r],k,ap)).length,0);
    if(d.ap&&ap!==d.ap)note-=3;else if(!d.ap&&ap==='-')note-=2; // autre cuisson que demandée : seulement si rien ne va
    if(d.en.has('gourmand')&&['cremeux','gratin'].includes(id))note+=1;if(d.en.has('leger')&&['salade','plateau','poelee'].includes(id))note+=1;if(d.en.has('rapide')&&id==='gratin')note-=2;if(d.en.has('surgeles')&&['plateau','poelee','cremeux'].includes(id))note+=2;
    if(mesApp.length&&ap!=='-'&&mesApp[0]===ap)note+=.5;
    idees.push({id,M,ap,note,Fs,froid});
  }
  if(!idees.length)return null;
  const max=Math.max(...idees.map(i=>i.note)),bons=idees.filter(i=>i.note>=max-1.5).sort((a,b)=>b.note-a.note),h=Math.floor(d.tour/bons.length)+d.tour,n0=d.tour%bons.length;
  // Si un modèle est impossible avec ces goûts, on passe au suivant, du plus proche au plus éloigné
  for(const x of[...bons.slice(n0),...bons.slice(0,n0),...idees.filter(i=>!bons.includes(i)).sort((a,b)=>b.note-a.note)]){const y=monter(x,d,h,{pris,par,va});if(y)return y}
  return null;
}
function monter(x,d,h,{pris,par,va}){
  const{M,ap}=x;
  // Complète un rôle : ce qui est choisi, sinon une proposition permise par les goûts
  const surg=d.en.has('surgeles'),dispo=(r,f=()=>true)=>Object.keys(GEN).filter(k=>GEN[k][3]===r&&!d.sans.has(k)&&okGen(k)&&va(M[r],k,ap)&&f(k)),
    prop=(r,f)=>{let l=dispo(r,f);if(d.en.has('rapide')){const v=l.filter(k=>(cuit(k,ap)||GEN[k][5].e||0)<=12);if(v.length)l=v}if(surg){const v=l.filter(k=>GEN[k][8]);if(v.length)l=v}const s=l.filter(k=>enStock(GEN[k][0].split(' ')[0]));if(s.length)l=s;return l.length?l[(h*7+r.charCodeAt(0))%l.length]:null},
    choisi=(r,n)=>par(r).filter(k=>va(M[r],k,ap)).slice(0,n);
  const c={ap,F:x.Fs[0]||prop('F',k=>x.froid(k)&&(x.id!=='plateau'||cuit(k,ap))),L:choisi('L',3)};if(!c.F)return null;
  c.P=choisi('P',1)[0]||(LEG.includes(c.F)&&d.tour%2?null:prop('P'));
  if(!c.L.length||(c.L.length===1&&['oignon','salade','mais','avocat'].includes(c.L[0]))){const l=prop('L',k=>!c.L.includes(k)&&!['oignon','mais','avocat','salade'].includes(k));if(l)c.L.push(l)}
  if(!c.L.length)return null;
  c.S=M.S?choisi('S',1)[0]||prop('S',k=>(ACCORD[k]||(()=>true))(c.F)):null;if(M.S&&!c.S)return null;
  c.K=choisi('K',1)[0]||(M.kO||(d.en.has('gourmand')&&c.S!=='soja'&&c.S!=='coco')?prop('K'):null);if(M.kO&&!c.K)return null;
  const EP={riz:['curry',11005,'le curry'],nouilles:['gingembre',11074,'le gingembre']}[c.F]||(c.S==='yaourt'?['paprika',11049,'le paprika']:['herbes de Provence',11060,'les herbes de Provence']);c.ep=EP[2];
  const fE=['plateau','poelee'].includes(x.id)&&permis(EP[0]),n=d.nb,gr=k=>{let g=GEN[k][4];if(GEN[k][3]==='L'&&c.L.length>1)g*=c.L.length>2?.55:.7;if(GEN[k][3]==='P'&&d.en.has('prot'))g*=1.3;if(GEN[k][3]==='F'){if(d.en.has('leger'))g*=.8;if(x.id==='omelette'&&k==='pdt')g*=.7}return Math.round(g*n/5)*5||Math.round(g*n)};
  if(!fE)c.ep='un peu de sel et de poivre';
  const ing=[c.F,c.P,...c.L,c.S,c.K].filter(Boolean).map(k=>({k,n:GEN[k][0],c:GEN[k][2],g:gr(k),neuf:!d.pris.has(k)}));
  if(x.id!=='micro'&&x.id!=='gratin'&&x.id!=='wrap')ing.push({n:"Huile d'olive",c:17270,g:(d.en.has('leger')?4:7)*n});if(fE)ing.push({n:hautDeb(EP[0]),c:EP[1],g:Math.max(1,n)});
  const i=ing.map(y=>{const a=BASE.get('c:'+y.c);return[a.id,y.g,y.n,'',a.v,a.m]}),reg=[c.P,c.S,c.K,c.F].filter(Boolean).map(k=>GEN[k][6]);
  return{r:{id:uid(),n:M.nom(c),p:n,t:M.t(c),r:reg.includes('w')?'viande':reg.includes('q')?'poisson':reg.includes('v')?'vegetarien':'vegan',em:M.em(c),i,e:M.fais(c)},ing,reste:pris.filter(k=>![c.F,c.P,...c.L,c.S,c.K].includes(k)),ap};
}

/* ---------- page « Que manger ? » ---------- */
let demande0={txt:'',main:new Map(),ap:null,en:new Map(),photo:null};
function queManger(){
  const d=demande0,etat=()=>{const u=comprendre(d.txt),pris=new Set(Object.keys(GEN).filter(k=>d.main.has(k)?d.main.get(k):u.k.has(k))),en=new Set(ENVIES.map(e=>e[0]).filter(k=>d.en.has(k)?d.en.get(k):u.en.has(k)));return{pris,en,ap:d.ap??u.ap}};
  const apv=[...APPS.filter(a=>a[0]!=='x'&&(!gouts().app.length||gouts().app.includes(a[0]))),['-','Sans cuisson','🧊']];
  ouvrir('Que manger ?',()=>`<label>Dis ce que tu as, ou ce dont tu as envie<textarea id="mt" rows="3" placeholder="J’ai un air fryer, des pâtes, des épinards et de la crème">${esc(d.txt)}</textarea></label><p class="pt" id="mc" role="status"></p>
  <button class="btn plein" id="mg">Trouver une idée</button>
  ${S.stock.length?'<button class="btn sec plein" id="ms">Partir de mon stock</button>':''}
  <h3>Cuisson</h3><div class="puces" role="group" aria-label="Cuisson">${apv.map(([k,n,i])=>puce(0,`data-ap="${k}"`,`${i} ${n}`)).join('')}</div>
  <h3>Envie</h3><div class="puces" role="group" aria-label="Envie">${ENVIES.map(([k,n,i])=>puce(0,`data-en="${k}"`,`${i} ${n}`)).join('')}</div>
  ${ROLES.map(([r,t])=>{const l=Object.keys(GEN).filter(k=>GEN[k][3]===r&&okGen(k));return l.length?`<h3>${t}</h3><div class="puces" role="group" aria-label="${t}">${l.map(k=>puce(0,`data-g="${k}"`,GEN[k][0].replace(/ (surgelée?s?|en conserve|en boîte|cuites|nature|légère|au naturel)$/,''))).join('')}</div>`:''}).join('')}
  <div class="note ia"><h3>Une photo, ou une demande plus libre ?</h3><p class="pt">Passe par l'IA de ton téléphone (Gemini, ChatGPT, Claude…). Mon assiette prépare la demande, puis récupère la recette.</p><button class="btn sec plein" id="mi">Demander à mon IA</button></div>`,
  {haut:1,pret(){const z=$('#sheet'),maj=()=>{const s=etat();$$('[data-g]',z).forEach(b=>b.setAttribute('aria-pressed',s.pris.has(b.dataset.g)));$$('[data-ap]',z).forEach(b=>b.setAttribute('aria-pressed',s.ap===b.dataset.ap));$$('[data-en]',z).forEach(b=>b.setAttribute('aria-pressed',s.en.has(b.dataset.en)));
      const l=[...[...s.pris].map(k=>GEN[k][1]),s.ap&&(s.ap==='-'?'sans cuisson':nomApp(s.ap).toLowerCase()),...[...s.en].map(e=>ENVIES.find(x=>x[0]===e)[1].toLowerCase())].filter(Boolean);$('#mc').textContent=l.length?'Compris : '+l.join(', ')+'.':d.txt.trim().length>3?'Je n’ai rien reconnu. Essaie avec le nom d’un aliment, ou coche plus bas.':'Tu peux aussi tout laisser vide pour une surprise.'};
    $('#mt').oninput=e=>{d.txt=e.target.value;maj()};
    $$('[data-g]',z).forEach(b=>b.onclick=()=>{d.main.set(b.dataset.g,!etat().pris.has(b.dataset.g));maj()});
    $$('[data-ap]',z).forEach(b=>b.onclick=()=>{d.ap=etat().ap===b.dataset.ap?'':b.dataset.ap;maj()});
    $$('[data-en]',z).forEach(b=>b.onclick=()=>{d.en.set(b.dataset.en,!etat().en.has(b.dataset.en));maj()});
    if($('#ms'))$('#ms').onclick=()=>{const u=comprendre(S.stock.map(s=>s.n).join(', ')).k;if(!u.size)return toast('Rien d’utilisable dans ton stock');u.forEach(k=>okGen(k)&&d.main.set(k,true));maj();toast('Stock ajouté')};
    $('#mi').onclick=()=>demanderIA(etat());
    $('#mg').onclick=()=>{const s=etat(),refus=[...s.pris].filter(k=>!okGen(k));refus.forEach(k=>s.pris.delete(k));voirIdee({...s,sans:new Set,nb:gouts().nb||2,tour:0,refus})};maj()}});
}
function voirIdee(d){
  let x=null;const calc=()=>{for(let i=0;i<30&&!(x=composer(d));i++)d.tour++;return x};
  if(!calc())return toast('Aucune idée avec ces choix. Retire un ingrédient ou change de cuisson.');
  const proches=()=>{const m=[...d.pris].map(k=>cle(GEN[k][0].replace(/ (surgel|en conserve|au naturel).*/,'')));if(m.length<2)return[];
    return visibles().filter(r=>!r.mien).map(r=>[m.filter(w=>w.every(y=>info(r).mots.some(z=>z.startsWith(y)))).length,r]).filter(y=>y[0]>=2).sort((a,b)=>b[0]-a[0]).slice(0,4).map(y=>y[1])};
  ouvrir('Une idée pour toi',()=>{const r={...x.r,mien:1},i=info(r),pr=proches();return`<div class="imr">${image(r)}</div><h3 class="qt" style="text-align:center">${esc(r.n)}</h3><p class="pt" style="text-align:center">${[x.ap==='-'?'Sans cuisson':nomApp(x.ap),duree(r.t),NOMR[r.r]].join(' · ')}</p>
  <div class="note"><b class="num">Par portion : ${nb(i.k)} kcal</b><br><span class="num">${nb(i.g)} g glucides, ${nb(i.p)} g protéines, ${nb(i.l)} g lipides, ${nb(i.fib)} g fibres</span></div>
  <div class="li entre"><h3>Pour ${d.nb} personne${d.nb>1?'s':''}</h3><span class="li"><button class="btn sec" id="mo" aria-label="Une personne de moins">−</button><button class="btn sec" id="pl" aria-label="Une personne de plus">+</button></span></div>
  <div class="liste">${x.ing.map(y=>`<div class="li entre" style="min-height:48px"><span class="grow">${esc(y.n)}${y.neuf&&y.k?'<br><span class="pt">proposé par l’appli</span>':''}</span><span class="num">${nb(y.g)} g</span>${y.k&&y.neuf?`<button class="ic" data-ot="${y.k}" aria-label="Changer ${esc(y.n)}">${ic('chg')}</button>`:''}</div>`).join('')}</div>
  ${d.ap&&x.ap!==d.ap?`<p class="pt">Ces ingrédients vont mal ${{a:'à l’air fryer',f:'au four',p:'sur plaques',m:'au micro-ondes'}[d.ap]||'ensemble'} : voici une autre cuisson.</p>`:''}${x.reste.length||d.refus?.length?`<p class="pt">${x.reste.length?`Non utilisé ici : ${etL(x.reste.map(k=>GEN[k][1]))}. `:''}${d.refus?.length?`Écarté selon tes goûts : ${etL(d.refus.map(k=>GEN[k][1]))}.`:''}</p>`:''}
  <h3>Préparation</h3><ol class="etapes">${r.e.map(e=>`<li>${esc(e)}</li>`).join('')}</ol>${/surgel|pané|Nuggets|Falafel/i.test(x.ing.map(y=>y.n).join())?'<p class="pt">Pour un produit surgelé ou prêt à cuire, le temps écrit sur l’emballage passe avant celui-ci.</p>':''}
  <button class="btn plein" id="ok">Garder cette recette</button><button class="btn sec plein" id="au">Une autre idée</button>
  ${pr.length?`<h3>Dans l'appli, avec tes ingrédients</h3><div class="liste">${pr.map(carteRec).join('')}</div>`:''}`},
  {haut:1,pret(){const z=$('#sheet');$('#au').onclick=()=>{const av=x.r.n;for(let i=0;i<12;i++){d.tour++;calc();if(x&&x.r.n!==av)break}if(x)peindre()};
    $('#mo').onclick=()=>{if(d.nb>1){d.nb--;calc();peindre()}};$('#pl').onclick=()=>{if(d.nb<12){d.nb++;calc();peindre()}};
    $$('[data-ot]',z).forEach(b=>b.onclick=()=>{const av=d.sans;d.sans=new Set(av).add(b.dataset.ot);const y=composer(d);if(!y){d.sans=av;return toast('Pas d’autre choix pour cet ingrédient')}x=y;peindre()});
    $('#ok').onclick=()=>garderRecette(x.r)}});
}
function garderRecette(r){S.recettes.push(r);garder();if(enAjout()){versAjout(alim('r:'+r.id));return toast('Gardée dans « Mes recettes »')}pile.length=0;ouvrirRecette(r.id);toast('Gardée dans « Mes recettes »')}

/* ---------- IA du téléphone : aller et retour ---------- */
function texteIA(s){
  const g=gouts(),reg={pescetarien:'pescétarien (pas de viande)',vegetarien:'végétarien',vegan:'vegan'}[S.profil.regime],ev=[...g.eviter.map(k=>EVITER.find(e=>e[0]===k)[1].toLowerCase()),g.autres].filter(Boolean),t=demande0.txt.trim(),l=[...s.pris].map(k=>GEN[k][1]);
  return[`Propose-moi une recette simple et équilibrée, en français, pour ${g.nb||2} personne${(g.nb||2)>1?'s':''}.`,demande0.photo?'Sers-toi des aliments visibles sur la photo jointe.':'',t?`Ma demande : ${t}`:'',l.length?`Ingrédients : ${l.join(', ')}.`:'',s.ap&&s.ap!=='-'?`Cuisson : ${nomApp(s.ap).toLowerCase()}.`:s.ap==='-'?'Sans cuisson.':g.app.length?`J'ai : ${g.app.map(k=>nomApp(k).toLowerCase()).join(', ')}.`:'',s.en.size?`Envie : ${[...s.en].map(e=>ENVIES.find(x=>x[0]===e)[1].toLowerCase()).join(', ')}.`:'',reg?`Je suis ${reg}.`:'',ev.length?`À éviter absolument : ${ev.join(', ')}.`:'',
  '',`Réponds uniquement avec ce format, sans rien ajouter, avec des poids crus en grammes :`,'RECETTE : nom du plat','PORTIONS : 2','TEMPS : 20 min','INGRÉDIENTS','- 150 g de pâtes','- 200 g d’épinards','ÉTAPES','1. Première étape','2. Deuxième étape'].filter((x,i,a)=>x||a[i-1]).join('\n');
}
/* Réduit la photo et retire ses données cachées (lieu, date) avant de la partager */
async function photoLegere(f){const b=await createImageBitmap(f),z=Math.min(1,1600/Math.max(b.width,b.height)),c=document.createElement('canvas');c.width=b.width*z;c.height=b.height*z;c.getContext('2d').drawImage(b,0,0,c.width,c.height);return new File([await new Promise(o=>c.toBlob(o,'image/jpeg',.85))],'aliments.jpg',{type:'image/jpeg'})}
function demanderIA(s){
  let envoye=false,modif=null;
  ouvrir('Demander à mon IA',()=>`<h3>1. Ta demande</h3><label class="btn sec plein" style="display:block;cursor:pointer;font-size:16px">${demande0.photo?'Changer la photo':'Ajouter une photo de tes aliments'}<input type="file" id="ip" accept="image/*" style="position:absolute;opacity:0;width:1px;height:1px;min-height:0;padding:0"></label>${demande0.photo?`<div class="li"><img class="mini" src="${demande0.url}" alt="Photo choisie"><button class="txt" id="is">Retirer la photo</button></div>`:''}
  <label>Texte envoyé, modifiable<textarea id="ix" rows="7">${esc(modif??texteIA(s))}</textarea></label>
  <button class="btn plein" id="ie">Choisir mon IA et envoyer</button><p class="pt">Le texte est aussi copié : si ton IA ne l'affiche pas, colle-le. Ta demande${demande0.photo?' et ta photo partent':' part'} vers l'appli que tu choisis, et nulle part ailleurs.</p>
  <h3>2. La réponse</h3><p class="pt">Copie la réponse de l'IA, reviens ici et touche le bouton. Si ton IA a un bouton « Partager », tu peux aussi choisir Mon assiette.</p><button class="btn ${envoye?'':'sec '}plein" id="ic2">Coller la réponse</button>`,
  {haut:1,pret(){const lis=()=>{const v=$('#ix').value;if(v!==texteIA(s))modif=v};
    $('#ip').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const p=await photoLegere(f);lis();if(modif===null||!/photo jointe/.test(modif)){if(modif!==null)modif=modif.replace('\n','\nSers-toi des aliments visibles sur la photo jointe.\n')}if(demande0.url)URL.revokeObjectURL(demande0.url);demande0.photo=p;demande0.url=URL.createObjectURL(p);peindre()}catch{toast('Cette image est illisible')}};
    if($('#is'))$('#is').onclick=()=>{lis();URL.revokeObjectURL(demande0.url);demande0.photo=demande0.url=null;if(modif!==null)modif=modif.replace('Sers-toi des aliments visibles sur la photo jointe.\n','');peindre()};
    $('#ie').onclick=async()=>{const text=$('#ix').value.trim();if(!text)return toast('Écris ta demande');let copie=false;try{await navigator.clipboard.writeText(text);copie=true}catch{}
      const p=demande0.photo,o={text,...(p&&navigator.canShare?.({files:[p]})?{files:[p]}:{})};
      if(!navigator.share)return toast(copie?'Demande copiée : colle-la dans ton IA':'Copie le texte à la main');
      try{await navigator.share(o)}catch(e){if(e.name!=='AbortError')toast(copie?'Demande copiée : colle-la dans ton IA':'Partage impossible ici');return}
      if($('#ie')){lis();envoye=true;const y=$('#sheet').scrollTop;peindre();$('#ic2').scrollIntoView({block:'center'})}};
    $('#ic2').onclick=collerRecette}});
}
async function collerRecette(){let t='';try{t=await navigator.clipboard.readText()}catch{}importer(t)}
/* Lit une recette écrite par une IA, même si le format est un peu différent */
function lireRecette(txt){
  const L=String(txt).replace(/[*_`#>]+/g,'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean),r={n:'',p:2,t:null,ing:[],e:[]};let z='';
  for(const l of L){const x=plat0(l);let m;
    if(m=l.match(/^(?:recette|nom|titre|nom du plat)\s*:\s*(.+)/i)){r.n=m[1];continue}
    if(m=x.match(/^(?:portions?|personnes?|pour)\s*:?\s*(\d+)/)){r.p=Math.min(20,Math.max(1,+m[1]));continue}
    if(m=x.match(/^temps[^:]*:\s*(?:(\d+)\s*h\w*)?\s*(\d+)?/)){r.t=(+m[1]||0)*60+(+m[2]||0)||r.t;continue}
    if(/^ingredients?\b/.test(x)){z='i';continue}if(/^(etapes?|preparation|instructions?|realisation)\b(?!.*\bmin)/.test(x)&&x.length<40){z='e';continue}
    const puceL=/^[-•–·]|^\d+\s*[.)]/.test(l);
    if(z==='i'){if(!/\d/.test(x)&&!puceL)continue;let s=l.replace(/^[-•–·]\s*/,'').replace(/\([^)]*\)/g,'').trim();if(/^(sel|poivre|eau)\b/.test(plat0(s))||/\d[\d.,]*\s*(ml|cl|l|litres?) d['’ ]?eau\b/i.test(s))continue;
      if(m=s.match(/^([^\d:|]+?)\s*[:|–-]\s*(\d.*)$/))s=`${m[2]} de ${m[1]}`;s=s.replace(/\s*\|\s*/g,' ').split(/,(?!\d)/)[0].replace(/\s(et|avec)\s.*$/i,'');if(s)r.ing.push(s.slice(0,120))}
    else if(z==='e'){if(!/^bon appetit/.test(x))r.e.push(l.replace(/^(\d+\s*[.)]|[-•–·])\s*/,'').slice(0,600))}
    else if(!r.n&&l.length<90)r.n=l}
  r.n=r.n.slice(0,90);r.e=r.e.slice(0,20);r.ing=r.ing.slice(0,30);return r;
}
/* Une recette donne des poids crus : « 160 g de pâtes » doit viser les pâtes sèches, pas les pâtes cuites (deux fois moins caloriques) */
const SECS={lentille:20585,poischiche:20516,haricot:20525};
function enCru(s,a){
  const x=plat0(s).replace(/^[\d.,/\s½¼]*(kg|grammes?|gr|g|ml|cl|dl|l)?\b\s*(de |d'|du |des )?\s*/,'').replace(/^(blancs?|filets?|paves?|escalopes?|steaks? haches?|boites?|tranches?) (de |d')/,'');
  if(/\b(cuite?s?|conserve|boite|egoutte)/.test(plat0(s))&&!/a cuire/.test(x))return a;
  const k=/^lentilles? corail/.test(x)?0:Object.keys(GEN).filter(k=>'FPL'.includes(GEN[k][3])&&!['frites','melange','salade'].includes(k)&&x.search(GEN[k][7])===0).sort((a,b)=>(x.match(GEN[b][7])[0].length)-(x.match(GEN[a][7])[0].length))[0];
  if(k===undefined)return a;const sec=/\bsec|\bseche/.test(x),b=BASE.get('c:'+(k===0?20535:sec&&SECS[k]||GEN[k][2]));
  return b?{...(a||{}),a:b,l:[b,...(a?.l||[]).filter(y=>y.id!==b.id)],g:a?.g??lire(s)??100}:a;
}
function importer(txt=''){
  const r=lireRecette(txt);
  if(!r.ing.length){ouvrir('Coller une recette',`<p class="pt">${txt.trim()?'Je n’ai pas trouvé la liste des ingrédients dans ce texte. Il faut un titre « Ingrédients », puis une ligne par ingrédient avec sa quantité.':'Colle ici la réponse de ton IA, ou une recette que tu as écrite.'}</p><label>Texte de la recette<textarea id="rx" rows="9">${esc(txt.slice(0,6000))}</textarea></label><button class="btn plein" id="ok">Lire la recette</button>`,{haut:1,pret(){$('#ok').onclick=()=>{const t=$('#rx').value;if(!lireRecette(t).ing.length)return toast('Ingrédients introuvables');pile.pop();importer(t)}}});return}
  const l=r.ing.map(s=>{const a=enCru(s,analyser(s)[0]);return a?.a?{...a,s}:{s,l:[],a:null,g:lire(s)||0}});
  ouvrir('Vérifier la recette',()=>`<p class="pt">Les calories sont calculées par Mon assiette, avec les aliments ci-dessous. Vérifie qu'ils correspondent.</p><label>Nom<input id="rn" value="${esc(r.n)}" autocomplete="off"></label><label>Nombre de portions<input id="rp" inputmode="numeric" value="${r.p}"></label><h3>Ingrédients</h3><div class="liste">${l.map((x,i)=>`<div style="padding-block:10px"><div class="li entre"><span class="pt">${esc(x.s)}</span><button class="ic" data-k="${i}" aria-label="Retirer ${esc(x.s)}">${ic('x')}</button></div>${x.a?`<div class="li"><select data-s="${i}" aria-label="Aliment" class="grow">${x.l.map((a,k)=>`<option value="${k}" ${a===x.a?'selected':''}>${esc(a.n)}</option>`).join('')}</select><input data-g="${i}" inputmode="decimal" aria-label="Grammes" value="${String(x.g).replace('.',',')}" style="width:84px;flex:none"><span>g</span></div>`:'<p class="pt">Aliment non reconnu : il ne sera pas compté.</p>'}</div>`).join('')}</div>${l.some(x=>x.a&&!permis(x.a.n+' '+x.s))?'<p class="note">Cette recette contient un aliment que tu as choisi d’éviter.</p>':''}<button class="btn plein" id="ok">Enregistrer la recette</button>`,
  {haut:1,pret(){const z=$('#sheet'),lis=()=>{r.n=$('#rn').value.trim();r.p=Math.max(1,Math.round(lire($('#rp').value)||1));$$('[data-g]',z).forEach(i=>l[i.dataset.g].g=lire(i.value)||0)};
    $$('[data-s]',z).forEach(s=>s.onchange=()=>{const x=l[s.dataset.s];x.a=x.l[s.value]});$$('[data-k]',z).forEach(b=>b.onclick=()=>{lis();l.splice(b.dataset.k,1);peindre()});
    $('#ok').onclick=()=>{lis();const i=l.filter(x=>x.a&&x.g>0&&x.g<=5000);if(!r.n)return toast('Donne un nom à la recette');if(!i.length)return toast('Aucun ingrédient reconnu');
      garderRecette({id:uid(),n:r.n,p:r.p,t:r.t,em:'✨',i:i.map(x=>[x.a.id,x.g,x.a.n,'',x.a.v,x.a.m]),e:r.e})}}});
}
/* Texte reçu par le menu « Partager » d'Android : le service worker l'a mis de côté */
async function recevoirPartage(){
  if(!/[?&]recu\b/.test(location.search))return;history.replaceState(null,'',location.pathname+'#recettes');
  try{const c=await caches.open('partage'),x=await c.match('texte');if(x){const t=await x.text();await c.delete('texte');rendre();importer(t)}}catch{}
}
const ACTIONS_IDEES={gouts:questionnaire,quemanger:queManger,coller:collerRecette};
