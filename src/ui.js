/* =====================  Interface : en-tête, rail, barre d'outils, accueil, notifications, pannes  =====================
   Tout ce que la personne voit autour de la vue 3D est ici. Le moteur (app.js) ne touche plus au décor :
   il appelle seulement buildRibbon() (tout redessiner), msg()/notify() (informer) et tabClick() (changer d'espace). */
const ICX={
 bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l1.500 2h-15zM10 21h4"/>',menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
 cube:'<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9zM12 12l8-4.500M12 12v9M12 12L4 7.500"/>',
 home:'<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.500 4-6.500 8-6.500s7 2 8 6.500"/>',
 kbd:'<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
 save:'<path d="M5 3h11l3 3v15H5zM8 3v6h7V3M8 21v-7h8v7"/>',check:'<path d="M5 12.500l4.500 4.500L19 7.500"/>'};
function uiIcons(){if(!IC.bell)Object.assign(IC,ICX)}

/* ---------- notifications : cartes qui s'empilent, puis rangées dans la cloche ---------- */
const JOURNAL=[];let jNew=0;
function notify(txt,ms=3200,o={}){
 txt=String(txt==null?'':txt);if(!txt)return;
 const kind=o.kind||(/^(Oups|Impossible|Erreur|Échec)|impossible\b|introuvable|n’a pas pu/i.test(txt)?'bad':/^(Connecté|Enregistré|Copié|Créé)/.test(txt)?'ok':'info');
 JOURNAL.unshift({t:Date.now(),txt,kind});if(JOURNAL.length>40)JOURNAL.pop();jNew++;bellSync();
 const box=document.getElementById('toasts');if(!box)return;
 [...box.children].filter(c=>c.dataset.t===txt).forEach(c=>c.remove());
 while(box.children.length>=3)box.firstChild.remove();
 const d=document.createElement('div');d.className='toast '+kind;d.dataset.t=txt;
 const s=document.createElement('span');s.textContent=txt;d.appendChild(s);
 if(o.action){const b=document.createElement('button');b.textContent=o.action.label;b.onclick=()=>{d.remove();o.action.fn()};d.appendChild(b)}
 box.appendChild(d);
 const dur=o.sticky?0:kind=='bad'?Math.max(ms,7000):ms;
 if(dur)setTimeout(()=>{d.classList.add('out');setTimeout(()=>d.remove(),220)},dur);
 return d}
function bellSync(){const b=document.getElementById('bell');if(!b)return;const i=b.querySelector('i');if(i){i.hidden=!jNew;i.textContent=jNew>9?'9+':jNew}}
function bellMenu(el){jNew=0;bellSync();const hh=d=>new Date(d).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
 menuAt(el,[{hd:'Messages récents'}].concat(JOURNAL.length?JOURNAL.slice(0,12).map(j=>({l:hh(j.t)+'  '+j.txt.slice(0,70),fn:()=>{}})):[{l:'Aucun message pour le moment',dis:1}]))}

/* ---------- pannes : ce qui casse ne doit jamais emporter le travail ---------- */
let lastErr='',lastErrT=0;
function report(e,ctx){
 const m=String(e&&e.message||e||'erreur').slice(0,200);if(/ResizeObserver loop|Script error\.?$/.test(m))return;
 console.error('CathIA',ctx||'',e);const t=Date.now();if(m===lastErr&&t-lastErrT<4000)return;lastErr=m;lastErrT=t;
 if(!__boot.ok)return;
 notify('Oups : '+m+'. Votre travail est conservé ; si cela recommence, rechargez la page.',8000,{kind:'bad'})}
addEventListener('error',e=>{if(e.target&&e.target!==window)return;report(e.error||e.message,'error')});
addEventListener('unhandledrejection',e=>report(e.reason,'promesse'));

/* ---------- espaces de travail (rail) ---------- */
const SPACES={'Accueil':'Accueil','Mise en plan':'Mise en plan','Nomenclature':'Nomenclature','Bibliothèque de modèles':'Modèles de référence','Modèles partagés':'Réalisations de la communauté','Esquisse':'Esquisse'};
function vbarBuild(){uiIcons();const e=document.getElementById('rail');if(!e||typeof pages=='undefined')return;ensurePages();if(pages.some(p=>p.views.length))planOn=true;
 const mdl=MODEL_TABS.includes(viewTab)||viewTab=='Esquisse',lib=viewTab=='Bibliothèque de modèles',com=viewTab=='Modèles partagés';
 const b=(on,i,l,fn,t)=>`<button class="${on?'on':''}" onclick="${fn}" title="${esc(t||l)}"${on?' aria-current="page"':''}>${ic(i,24)}<span>${l}</span></button>`;
 e.innerHTML=b(viewTab=='Accueil','home','Accueil',"tabClick('Accueil')",'Accueil : nouveau projet, reprendre, ouvrir')
  +b(mdl,'cube','Modèle 3D',"tabClick(MODEL_TABS.includes(viewTab)?viewTab:'Créer')",'Modèle 3D : créer, assembler, façonner')
  +b(viewTab=='Mise en plan','plan','Plan',"gotoPage(pages.some(p=>p.views.length)?Math.max(0,curPage):0)",'Mise en plan cotée')
  +(expert?b(viewTab=='Nomenclature','nom','Nomenclature',"tabClick('Nomenclature')",'Nomenclature des pièces'):'')
  +b(lib,'table','Modèles',"tabClick('Bibliothèque de modèles')",'Modèles de référence : établi, bancs, tables…')
  +b(com,'asm','Communauté',"tabClick('Modèles partagés')",'Réalisations publiées par d’autres groupes')
  +'<span class="sp"></span>'+b(false,'help','Aide','help()','Comment ça marche ?');
 const pg=document.getElementById('pgbar');
 if(pg)pg.innerHTML=planOn?pages.map((p,i)=>`<button class="${viewTab=='Mise en plan'&&i==curPage?'p':''}" onclick="gotoPage(${i})" ondblclick="renamePage(${i})" title="Double-clic : renommer">${esc(p.name)}<span class="px" title="Fermer cette page" onclick="event.stopPropagation();closePlanPage(${i})">✕</span></button>`).join('')+'<button onclick="gotoPage(-1)" title="Nouvelle page">＋ Page</button>':''}

/* ---------- en-tête : menus ---------- */
const ck=(on,l)=>(on?'✓  ':'      ')+l;
function menuFichier(){return[{l:'Nouveau projet',ic:'new',fn:()=>newProj()},{l:'Ouvrir…',ic:'open',fn:()=>openDlg()},{l:'Enregistrer sur cet appareil',ic:'html',k:'Ctrl+S',fn:()=>saveProj()},{l:'Enregistrer en .json',ic:'json',fn:()=>saveJSON()},
 gasOK()?{sep:1}:null,gasOK()?{l:'Enregistrer dans mon Drive',ic:'drive',fn:()=>saveCloud()}:null,gasOK()?{l:'Publier dans la communauté',ic:'asm',fn:()=>saveCloud(true)}:null,{sep:1},
 {l:'Exporter…',ic:'pdf',fn:()=>exportDlg()},{l:'Imprimer le plan',ic:'print',fn:()=>printAll()},{sep:1},{l:'Modèles de référence',ic:'table',fn:()=>tabClick('Bibliothèque de modèles')},{l:'Réalisations de la communauté',ic:'asm',fn:()=>tabClick('Modèles partagés')}]}
function menuEdition(){const has=sel.length||selA!=null;return[{l:'Annuler',ic:'undo',k:'Ctrl+Z',fn:()=>undo(),dis:!(Hi>0)},{l:'Rétablir',ic:'redo',k:'Ctrl+Y',fn:()=>redo(),dis:!(Hi<H.length-1)},{sep:1},
 {l:'Tout sélectionner',ic:'cur',k:'Ctrl+A',fn:()=>selAll()},{l:'Dupliquer',ic:'dup',k:'Ctrl+D',fn:()=>dup(),dis:!has},{l:'Répétition…',ic:'rep',fn:()=>repWin(),dis:!has},{l:'Supprimer',ic:'del',k:'Suppr',fn:()=>delSel(),dis:!has},{l:'Poser au sol',ic:'ground',fn:()=>toGround(),dis:!has},{sep:1},
 {l:'Grouper',ic:'asm',k:'Ctrl+G',fn:()=>groupSel(),dis:!has},{l:'Dégrouper',ic:'ungrp',k:'Ctrl+Maj+G',fn:()=>ungroup(),dis:selA==null},{l:'Sortir du groupe',ic:'move',fn:()=>outOfGroup(),dis:!has},{sep:1},
 {l:'Détacher (déplacer seule)',ic:'unl',fn:()=>unlinkSel(true),dis:!has},{l:'Rattacher',ic:'lnk',fn:()=>unlinkSel(false),dis:!has},{sep:1},{l:'Collisions',ic:'coll',fn:()=>dCollisions()},{l:'Liste des opérations',ic:'bom',fn:()=>dOps()}]}
function menuAffichage(){const m=MODEL_TABS.includes(viewTab);return[{hd:'Vue 3D'},{l:'Isométrique',ic:'cube',fn:()=>{goModel();setView('iso')}},{l:'De face',fn:()=>{goModel();setView('front')}},{l:'De dessus',fn:()=>{goModel();setView('top')}},{l:'De droite',fn:()=>{goModel();setView('right')}},{l:'Cadrer tout le modèle',ic:'eye',fn:()=>{goModel();fit()}},{sep:1},
 {l:ck(cam===camO,'Vue orthogonale'),fn:()=>{toggleProj();projLbl()}},{l:ck(showDims,'Cotes 3D'),fn:()=>toggleDims()},{l:ck(gr.visible,'Grille'),fn:()=>toggleGrid()},{l:ck(ghost,'Transparence'),fn:()=>toggleGhost()},{sep:1},
 {l:ck(expert,'Mode expert (formes, esquisse, nomenclature…)'),ic:expert?'expert':'expert0',fn:()=>toggleExpert()}]}
const goModel=()=>{if(!(MODEL_TABS.includes(viewTab)))tabClick('Créer')};
function menuAide(){return[{l:'Comment ça marche ?',ic:'help',fn:()=>help()},{l:'Raccourcis clavier',ic:'kbd',fn:()=>shortcutsDlg()},{l:'Réglages',ic:'gear',fn:()=>settingsDlg()},{sep:1},{l:'À propos de CathIA',fn:()=>aboutDlg()}]}
const MENUS=[['Fichier',menuFichier],['Édition',menuEdition],['Affichage',menuAffichage],['Aide',menuAide]];
function openMenu(i,el){menuAt(el,MENUS[i][1]());document.querySelectorAll('#menus button').forEach((b,k)=>b.classList.toggle('on',k==i))}
function mobileMenu(el){menuAt(el,[{hd:'Fichier'}].concat(menuFichier(),[{hd:'Édition'}],menuEdition(),[{hd:'Affichage'}],menuAffichage(),[{hd:'Aide'}],menuAide()))}
function shortcutsDlg(){modal(`<h3>Raccourcis clavier</h3><table class="bom"><tbody>${[['Ctrl + Z / Ctrl + Y','Annuler / rétablir'],['Ctrl + S','Enregistrer'],['Ctrl + D','Dupliquer la sélection'],['Ctrl + A','Tout sélectionner'],['Ctrl + G / Ctrl + Maj + G','Grouper / dégrouper'],['Suppr','Supprimer la sélection'],['F2','Renommer la pièce'],['Ctrl + clic','Ajouter ou retirer une pièce de la sélection'],['Maj + clic','Sélectionner une plage dans l’arborescence'],['Clic droit (appui long sur téléphone)','Menu de la pièce'],['Échap','Annuler l’action en cours'],['Molette, ↑ ↓ dans un champ','Régler une valeur (Maj ×10, Alt ×0,1)']].map(([k,v])=>`<tr><td class="n">${k}</td><td>${v}</td></tr>`).join('')}</tbody></table><div class="r"><button class="p" onclick="closeMd()">Fermer</button></div>`)}
function aboutDlg(){modal(`<h3>CathIA</h3><p>Conception 3D de mobilier et d’installations de froissartage, avec plans cotés et liste du bois à couper.</p><p class="mu">Version ${CORE.version} · une application de la Fédération des Scouts et Guides Gay-Bleu (FSGGB).<br>Les projets restent dans ce navigateur, ou dans votre propre Drive si vous les y enregistrez.</p><div class="r"><button class="p" onclick="closeMd()">Fermer</button></div>`)}
function exportDlg(){modal(`<h3>Exporter</h3><div class="bsx"><div class="bsl">${[['m3d','Image du modèle 3D (PNG)'],['m3p','Modèle 3D (PDF)'],['plan','Plan (PDF, toutes les pages)'],['pnp','Plan (PNG)'],['svg','Plan (SVG)'],['csv','Liste de matériel (CSV)']].map(([x,l])=>`<button onclick="bsPrev('${x}')">${l}</button>`).join('')}</div><div class="bsp" id="bsp"><p class="mu">Choisissez un format : l’aperçu s’affiche ici, tel qu’il sera exporté.</p></div></div><div class="r" style="margin-top:12px"><button onclick="closeMd()">Fermer</button></div>`);$('#mb').classList.add('wide')}
function accountMenu(el){const L=AUTH.tok?[{hd:AUTH.email||'Connecté'},gasOK()?{l:'Mes projets (Drive)',ic:'drive',fn:()=>openDrive()}:null,{l:'Se déconnecter',ic:'help',fn:()=>authOut()}]:[{l:'Se connecter',ic:'user',fn:()=>authDlg()}];menuAt(el,L)}

/* ---------- en-tête : barre de droite et titre ---------- */
function hdrBuild(){
 uiIcons();
 const m=document.getElementById('menus');if(m&&!m.children.length)m.innerHTML=MENUS.map(([n],i)=>`<button onclick="openMenu(${i},this)" aria-haspopup="menu">${n}</button>`).join('');
 const hr=document.getElementById('hr');if(!hr)return;
 const bt=(i,t,fn,dis,cls)=>`<button${cls?` class="${cls}"`:''} onclick="${fn}" title="${esc(t)}" aria-label="${esc(t)}"${dis?' disabled':''}>${ic(i,18)}</button>`;
 hr.innerHTML=`<span id="saved" class="hide-s" style="font-size:12px;color:#aeb4e8;margin-right:6px"></span>`
  +bt('undo','Annuler (Ctrl+Z)','undo()',!(Hi>0))+bt('redo','Rétablir (Ctrl+Y)','redo()',!(Hi<H.length-1))+bt('hist','Historique : revenir à une étape','histMenu(event)',!(H.length>1),'hide-s')
  +'<span class="sep hide-s"></span>'
  +`<button id="bell" onclick="bellMenu(this)" title="Messages récents" aria-label="Messages récents">${ic('bell',18)}<i hidden></i></button>`
  +`<button class="${expert?'on':''} hide-s" onclick="toggleExpert()" title="${expert?'Mode expert actif : cliquez pour revenir au mode simple':'Mode simple : cliquez pour afficher les outils avancés (esquisse, formes, nomenclature)'}">${ic(expert?'expert':'expert0',18)}<span style="margin-left:6px">${expert?'Expert':'Simple'}</span></button>`
  +bt('gear','Réglages','settingsDlg()',false,'hide-s')
  +(gasOK()?(avatarHtml()||`<button onclick="accountMenu(this)" title="${AUTH.tok?esc(AUTH.email||'Compte'):'Se connecter'}" aria-label="Compte">${ic('user',18)}</button>`):'')
  +`<button id="mmenu" onclick="mobileMenu(this)" aria-label="Menu">${ic('menu',20)}</button>`;
 const a=hr.querySelector('#avatar');if(a)a.onclick=function(){accountMenu(this)};
 bellSync();savedMark(true)}
let savedAt=0;
function savedMark(keep){if(!keep)savedAt=Date.now();const e=document.getElementById('saved');if(e&&savedAt&&typeof objs!='undefined'&&objs.length)e.textContent='Enregistré automatiquement à '+new Date(savedAt).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}
(function(){const t=document.getElementById('ptitle');if(!t)return;
 t.addEventListener('input',()=>{meta.titre=t.value;touch()});t.addEventListener('keydown',e=>{if(e.key=='Enter')t.blur()});t.addEventListener('blur',()=>{if(!t.value.trim()){meta.titre='Mon installation';t.value=meta.titre;touch()}})})();

/* ---------- barre d'outils (ancien « ruban ») ---------- */
function buildRibbon(){
 uiIcons();
 setTimeout(()=>{viewPanel();vbarBuild();projLbl();hdrBuild();const t=document.getElementById('ptitle');if(t&&document.activeElement!==t&&t.value!==meta.titre)t.value=meta.titre||''});
 const M=document.body.classList,cm=M.contains('dm')?tool:M.contains('sk')?sk.tool:'';
 if(!expert&&EXPERT_ONLY.includes(curTab))curTab=EXPERT_ONLY.includes(viewTab)?(viewTab='Opérations'):curTab;
 if(!expert&&EXPERT_ONLY.includes(curTab))curTab='Opérations';
 const act=(i,k)=>(k=='snap'&&snapOn)||(k=='hid'&&SHID())||(k=='axe'&&SAX())||(k=='dm3'&&showDims)||(k=='ortho'&&cam===camO)||(k=='ghost'&&ghost)||(k=='grid'&&gr.visible)||(k=='expert'&&expert)||(k=='nom'&&nom.show)||(k&&k==cm&&!['snap','hid','axe','dm3','ortho','ghost','grid','expert','nom'].includes(k));
 const inModel=MODEL_TABS.includes(viewTab)||viewTab=='Esquisse',tabs=inModel?['Créer','Opérations'].concat(expert?['Formes','Esquisse']:[]):[];
 const key=TABS[curTab]?curTab:TABS[viewTab]?viewTab:'Créer';
 document.getElementById('tabs').innerHTML=inModel?tabs.map(t=>`<button class="t ${t==key?'on':''}" onclick="tabClick('${t}')">${TNAME[t]||t}</button>`).join(''):`<span class="ttl">${esc(SPACES[viewTab]||viewTab)}</span>`;
 document.getElementById('rp').innerHTML=TABS[key].filter(([g])=>expert||!g.startsWith('*')).map(([g,bs])=>`<div class="gp"><div class="gb">${bs.filter(b=>expert||!['hid','axe','nom'].includes(b[3])).map(([i,l0,f,k,sp])=>{const l=typeof l0=='function'?l0():l0;const w=why(f),main=`<button class="rbt${act(i,k)?' act':''}${w?' dis':''}" onclick="${w?`msg(${esc(JSON.stringify(w))},5000)`:f}" title="${esc(l+(w?' — indisponible : '+w:''))}">${ic(i,28)}<span>${esc(l)}</span></button>`;return sp?`<span class="sb">${main}<button class="chv" title="Choisir le type" onclick="menuAt(this,SPLIT['${sp}'])">▾</button></span>`:main}).join('')}</div><div class="gl">${g.replace('*','')}</div></div>`).join('')}

/* ---------- accueil ---------- */
let HERO=null;
function homeShow(){uiIcons();const L=document.getElementById('hmv');if(!L)return;
 let saved=null;try{const st=JSON.parse(localStorage.getItem(KEY));if(st&&st.objs&&st.objs.length)saved=st}catch(e){}
 const d=saved&&saved.date?new Date(saved.date).toLocaleString('fr-FR',{dateStyle:'long',timeStyle:'short'}):'';
 const card=(i,t,s,fn,cls)=>`<button class="hmc ${cls||''}" onclick="${fn}">${ic(i,34)}<span><b>${t}</b><small>${s}</small></span></button>`;
 L.innerHTML=`<div class="home"><section class="hero"><div><h1>Concevez vos installations de froissartage</h1><p>Dessinez des traverses, assemblez-les en tenons et mi-bois, puis sortez le plan coté et la liste du bois à couper.</p><div class="cta">${saved?`<button class="p" onclick="tabClick('Créer');fit()">Reprendre « ${esc((saved.meta&&saved.meta.titre)||'Mon installation')} »</button><button onclick="objs.length?newProj():tabClick('Créer')">Nouveau modèle</button>`:`<button class="p" onclick="objs.length?newProj():tabClick('Créer')">Nouveau modèle 3D</button>`}<button onclick="tabClick('Bibliothèque de modèles')">Partir d’un modèle</button></div></div><div class="stage3d" id="hero3d" role="img" aria-label="Une table de camp en perches, assemblée en tenons et brêlages, qui tourne lentement"><small>Glissez pour tourner</small></div></section>
 <h2>Commencer</h2><div class="hmg">${saved?card('open','Reprendre le projet en cours',`${saved.objs.length} pièces · enregistré le ${d}`,"tabClick('Créer');fit()",'last'):''}${card('perche','Nouveau modèle 3D','Partir d’une traverse, assembler, façonner',"objs.length?newProj():tabClick('Créer')")}${card('table','Partir d’un modèle','Établi, bancs, tables, étagères… à régler',"tabClick('Bibliothèque de modèles')")}${card('plan','Mise en plan',pages.some(p=>p.views.length)?'Reprendre le plan coté':'Projections cotées et feuilles à imprimer',"gotoPage(pages.some(p=>p.views.length)?Math.max(0,curPage):0)")}</div>
 <h2>Ouvrir</h2><div class="hmg">${card('open','Un fichier de cet appareil','.cathia.html, .json ou plan .svg','openProj()')}${gasOK()?card('drive','Mes projets (Drive)',AUTH.tok?'Connecté : '+esc(AUTH.email||''):'Vos projets, dans votre propre Drive','openDrive()'):''}${card('asm','Réalisations de la communauté','Tente, table, mât… publiés par d’autres groupes',"tabClick('Modèles partagés')")}</div>
 <h2>Comment ça marche</h2><ol class="steps"><li><b>Poser des traverses</b>Ajoutez un bois rond, réglez son diamètre et sa longueur.</li><li><b>Les placer</b>Flèches droites pour déplacer, flèches courbes pour tourner.</li><li><b>Assembler</b>Tenon, mi-bois, queue d’aronde ou chevilles : l’aperçu 3D montre la coupe.</li><li><b>Sortir le plan</b>Mise en plan cotée, liste du matériel, montage pas à pas.</li></ol>
 <p class="foot"><a href="#" onclick="help();return false">Aide complète</a> · <a href="#" onclick="shortcutsDlg();return false">Raccourcis clavier</a></p></div>`;
 heroStart()}

/* Scène d'accueil : une table de camp en perches (pieds, croix en mi-bois, plateau clayonné, brêlages) qui tourne lentement */
function heroStart(){
 const el=document.getElementById('hero3d');if(!el||typeof THREE=='undefined')return;
 if(HERO){HERO.stop();HERO=null}
 let r;try{r=new THREE.WebGLRenderer({antialias:true,alpha:true})}catch(e){return}
 r.setPixelRatio(Math.min(devicePixelRatio||1,2));el.insertBefore(r.domElement,el.firstChild);
 const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(32,1,.1,50),G=new THREE.Group();sc.add(G);
 sc.add(new THREE.HemisphereLight(0xffffff,0xb9bfe0,.95));const sun=new THREE.DirectionalLight(0xfff3dc,.85);sun.position.set(3,6,4);sc.add(sun);
 const wood=[0xb48350,0xa4743f,0xc09259,0x98693a].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.85,metalness:0})),rope=new THREE.MeshStandardMaterial({color:0xf3ead2,roughness:.95});
 const rod=(a,b,rad,m)=>{const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),h=A.distanceTo(B),g=new THREE.CylinderGeometry(rad,rad*1.03,h,14),o=new THREE.Mesh(g,m||wood[Math.floor(rnd()*4)]);o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),B.clone().sub(A).normalize());G.add(o);return o};
 const lash=(p,n,rad)=>{const t=new THREE.Mesh(new THREE.TorusGeometry(rad,.011,8,24),rope);t.position.set(...p);t.rotation.set(Math.PI/2,0,0);G.add(t);return t};
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const X=.95,Z=.5,H=.8,pr=.05;
 [[-X,-Z],[X,-Z],[X,Z],[-X,Z]].forEach(([x,z])=>{rod([x,0,z],[x,H,z],pr)});
 [-Z,Z].forEach(z=>{rod([-X,H*.55,z],[X,H*.55,z],.032);rod([-X-.02,H,z],[X+.02,H,z],.04)});
 [-X,X].forEach(x=>{rod([x,H*.55,-Z],[x,H*.55,Z],.032);rod([x,H,-Z-.02],[x,H,Z+.02],.04)});
 [-Z,Z].forEach(z=>{rod([-X,0,z],[X,H*.9,z],.03,wood[1]);rod([X,0,z],[-X,H*.9,z],.03,wood[2])});
 for(let i=0;i<8;i++){const x=-X+.12+i*((2*X-.24)/7);rod([x,H+.05,-Z-.1],[x,H+.05,Z+.1],.027,wood[i%4])}
 [-Z,Z].forEach(z=>{[-X,X].forEach(x=>{lash([x,H,z],0,.056);lash([x,H*.55,z],0,.056)});lash([0,H*.45,z],0,.036)});
 const grid=new THREE.GridHelper(6,24,0x9aa0c8,0xd5d8ea);grid.position.y=-.01;sc.add(grid);
 cam.position.set(3.9,2.0,3.7);cam.lookAt(0,.36,0);G.position.y=0;
 let ang=.5,drag=null,run=true,raf=0;const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const size=()=>{const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();draw()};
 const draw=()=>{G.rotation.y=ang;r.render(sc,cam)};
 const loop=()=>{if(!run)return;raf=requestAnimationFrame(loop);if(!document.body.classList.contains('hm')||!el.isConnected){stop();return}if(!drag&&!calm)ang+=.0035;draw()};
 const stop=()=>{run=false;cancelAnimationFrame(raf);ro.disconnect();try{r.dispose();r.domElement.remove()}catch(e){}if(HERO&&HERO.stop===stop)HERO=null};
 el.addEventListener('pointerdown',e=>{drag={x:e.clientX,a:ang};el.setPointerCapture(e.pointerId)});
 el.addEventListener('pointermove',e=>{if(drag){ang=drag.a+(e.clientX-drag.x)*.01;draw()}});
 ['pointerup','pointercancel'].forEach(n=>el.addEventListener(n,()=>{drag=null}));
 const ro=new ResizeObserver(size);ro.observe(el);size();HERO={stop};loop()}

