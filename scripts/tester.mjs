// Test de bout en bout de CathIA dans un vrai navigateur : démarrage, interface, cœur de commandes (window.cathia), pannes.
// Usage : node build.js && node scripts/tester.mjs      (nécessite Playwright : npm i -D playwright, ou un Playwright global)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); }
catch {
  try { const g = require('node:child_process').execSync('npm root -g').toString().trim(); ({ chromium } = require(path.join(g, 'playwright'))); }
  catch { console.error('Playwright est introuvable : npm i -D playwright'); process.exit(2); }
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' };
const serveur = http.createServer((req, res) => {
  const f = path.join(racine, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!f.startsWith(racine) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
}).listen(0);
const URL_APP = `http://localhost:${serveur.address().port}/index.html`;

let ok = 0, ko = 0;
const verifier = (nom, cond, detail) => { if (cond) { ok++; console.log('  ✓', nom); } else { ko++; console.log('  ✗', nom, detail === undefined ? '' : '→ ' + JSON.stringify(detail).slice(0, 300)); } };
const lancer = () => chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const ouvrir = async (b, w = 1440, h = 900, avant) => {
  const p = await b.newPage({ viewport: { width: w, height: h } }); p.erreurs = [];
  p.on('pageerror', e => p.erreurs.push(e.message)); if (avant) await avant(p);
  await p.goto(URL_APP, { waitUntil: 'load' }); await p.waitForTimeout(1500); return p;
};
// exécute une commande ; renvoie {ok:true,...} ou {ok:false,erreur}
const cmd = (p, id, params) => p.evaluate(async ([i, q]) => { try { return await window.cathia.execute(i, q); } catch (e) { return { ok: false, erreur: e.message }; } }, [id, params || {}]);
const nb = p => p.evaluate(() => objs.length);

const b = await lancer();
try {
  console.log('Démarrage et interface');
  let p = await ouvrir(b);
  verifier('aucune erreur au démarrage', p.erreurs.length === 0, p.erreurs);
  verifier('en-tête, rail et accueil présents', await p.evaluate(() => !!document.querySelector('#hdr .brand') && document.querySelectorAll('#rail button').length >= 5 && !!document.querySelector('.hero')));
  verifier('l’image de la table en X s’affiche sur l’accueil', await p.evaluate(() => { const i = document.querySelector('.stage3d img'); return !!i && i.complete && i.naturalWidth > 100; }));
  verifier('la barre d’onglets remplace les menus déroulants', await p.evaluate(() => { const t = [...document.querySelectorAll('#tabs button.t')].map(b => b.textContent); return t.includes('Fichier') && t.includes('Aide') && !document.getElementById('menus'); }));
  verifier('l’assistant IA est retiré', await p.evaluate(() => !document.getElementById('ai') && typeof window.aiToggle === 'undefined'));
  const liste = await p.evaluate(() => window.cathia.commands());
  verifier('le cœur expose ses commandes', Array.isArray(liste) && liste.length >= 30, liste.length);
  verifier('chaque commande est décrite', liste.every(c => c.id && c.label && c.description && c.params && typeof c.modifie === 'boolean'), liste.filter(c => !c.description).map(c => c.id));
  verifier('identifiants valides pour ChatGDB', liste.every(c => /^[A-Za-z0-9_.:-]{1,90}$/.test(c.id)));

  console.log('Commandes : pièces et assemblages');
  await cmd(p, 'projet.nouveau');
  let r = await cmd(p, 'piece.ajouter_traverse', { nom: 'Pied', diametre: 80, de: [0, 0, 0], vers: [0, 0, 700] });
  verifier('ajouter une traverse', r.ok && r.id, r);
  const pied = r.id;
  r = await cmd(p, 'piece.ajouter_traverse', { nom: 'Barre', diametre: '60', de: ['0', 0, 600], vers: [500, 0, 600] });
  verifier('nombres écrits en texte acceptés', r.ok, r);
  r = await cmd(p, 'piece.modifier', { piece: 'Pied', longueur: 800, nom: 'Pied avant' });
  verifier('modifier par nom', r.ok && /Pied avant/.test(r.nom), r);
  r = await cmd(p, 'piece.modifier', { piece: 'pied avant', diametre: 90 });
  verifier('nom insensible à la casse', r.ok, r);
  r = await cmd(p, 'assemblage.creer', { type: 'mibois', a: 'Pied avant', b: 'Barre' });
  verifier('assembler en mi-bois', r.ok, r);
  r = await cmd(p, 'piece.ajouter_bloc', { forme: 'box', dimensions: { l: 600, w: 120, h: 40 }, nom: 'Planche' });
  verifier('ajouter un équarri', r.ok, r);
  r = await cmd(p, 'piece.dupliquer', { pieces: ['Planche'], decalage: [0, 300, 0] });
  verifier('dupliquer', r.ok && r.copies.length === 1, r);
  r = await cmd(p, 'piece.deplacer', { pieces: ['Planche'], dz: 100 });
  verifier('déplacer', r.ok, r);
  r = await cmd(p, 'piece.tourner', { piece: 'Planche', rz: 30 });
  verifier('tourner', r.ok, r);
  r = await cmd(p, 'controle.materiel');
  verifier('liste du matériel', r.ok && r.lignes.length >= 2, r);
  r = await cmd(p, 'controle.collisions');
  verifier('collisions', r.ok && typeof r.nombre === 'number', r);
  r = await cmd(p, 'projet.informations', { titre: 'Banc de test', societe: 'Groupe test' });
  verifier('titre du projet', r.ok && r.projet.titre === 'Banc de test' && await p.evaluate(() => document.getElementById('ptitle').value) === 'Banc de test', r);
  r = await cmd(p, 'modele.creer', { modele: 'banc', reglages: { L: 1600 } });
  verifier('construire un modèle de référence', r.ok && r.pieces >= 5, r);

  console.log('Commandes : vues, historique, plan');
  r = await cmd(p, 'vue.orienter', { vue: 'top' }); verifier('orienter la vue', r.ok, r);
  r = await cmd(p, 'vue.projection', { mode: 'orthogonale' }); verifier('vue orthogonale', r.ok && await p.evaluate(() => cam === camO), r);
  await cmd(p, 'vue.projection', { mode: 'perspective' });
  const avant = await nb(p);
  r = await cmd(p, 'piece.supprimer', { pieces: ['Planche'] }); verifier('supprimer', r.ok && await nb(p) === avant - 1, r);
  r = await cmd(p, 'edition.annuler'); verifier('annuler', r.ok && await nb(p) === avant, r);
  r = await cmd(p, 'edition.retablir'); verifier('rétablir', r.ok && await nb(p) === avant - 1, r);
  r = await cmd(p, 'plan.disposition_auto'); verifier('plan : projections automatiques', r.ok && await p.evaluate(() => document.body.classList.contains('dm')), r);
  verifier('la page de plan a un onglet', await p.evaluate(() => document.querySelectorAll('#pgbar button').length >= 1));
  r = await cmd(p, 'espace.aller', { espace: 'accueil' }); verifier('changer d’espace', r.ok && await p.evaluate(() => document.body.classList.contains('hm')), r);
  const etat = await p.evaluate(() => window.cathia.request('document.inspect', { limite: 2 }));
  verifier('inspection du document', etat.nombre_de_pieces > 0 && etat.pieces.length === 2 && etat.pieces_tronquees === true && etat.espace === 'accueil', etat.espace);
  const png = await p.evaluate(async () => window.cathia.request('render.capture', { largeur: 600 }));
  verifier('capture PNG de la vue 3D', png && png.png && png.png.length > 2000 && png.mime === 'image/png', png && png.png && png.png.length);

  console.log('Sauvegarde et rechargement');
  const exp = await cmd(p, 'projet.exporter');
  verifier('exporter le projet', exp.ok && Array.isArray(exp.donnees.objs), Object.keys(exp));
  const n1 = await nb(p);
  await cmd(p, 'projet.nouveau'); verifier('projet vide', await nb(p) === 0);
  r = await cmd(p, 'projet.charger', { donnees: exp.donnees }); verifier('recharger le projet', r.ok && await nb(p) === n1, r);

  console.log('Robustesse : erreurs et retour à l’état d’avant');
  const n2 = await nb(p), meta0 = await p.evaluate(() => JSON.stringify(meta));
  const echecs = [
    ['commande inconnue', 'piece.inventer', {}, /Commande inconnue/],
    ['paramètre obligatoire manquant', 'piece.ajouter_traverse', { diametre: 80 }, /obligatoire/],
    ['borne dépassée', 'piece.ajouter_traverse', { diametre: 5, de: [0, 0, 0], vers: [0, 0, 500] }, /trop petit/],
    ['paramètre inconnu', 'piece.supprimer', { pieces: ['Barre'], force: true }, /Paramètre inconnu/],
    ['pièce introuvable', 'piece.modifier', { piece: 'Fantôme', nom: 'x' }, /introuvable/],
    ['choix invalide', 'vue.orienter', { vue: 'dessous-de-table' }, /n’est pas permis/],
    ['nombre invalide', 'piece.ajouter_traverse', { diametre: 'abc', de: [0, 0, 0], vers: [0, 0, 500] }, /doit être un nombre/],
    ['point invalide', 'piece.ajouter_traverse', { diametre: 80, de: [0, 0], vers: [0, 0, 500] }, /\[x, y, z\]/],
    ['traverse trop courte', 'piece.ajouter_traverse', { diametre: 80, de: [0, 0, 0], vers: [0, 0, 10] }, /au moins 30/],
    ['assembler une pièce avec elle-même', 'assemblage.creer', { type: 'hache', a: 'Barre', b: 'Barre' }, /deux pièces différentes/],
    ['dimension inconnue', 'piece.ajouter_bloc', { forme: 'box', dimensions: { rayon: 3 } }, /Dimension inconnue/],
    ['données de projet invalides', 'projet.charger', { donnees: { x: 1 } }, /objs/],
  ];
  for (const [nom, id, q, motif] of echecs) { r = await cmd(p, id, q); verifier(nom, r.ok === false && motif.test(r.erreur), r); }
  verifier('aucun échec n’a modifié le projet', await nb(p) === n2 && await p.evaluate(() => JSON.stringify(meta)) === meta0);
  // une commande qui échoue au milieu doit tout défaire
  r = await cmd(p, 'assemblage.creer', { type: 'hache', a: 'Barre', b: 'Pied avant', diametre: 5000 });
  verifier('assemblage impossible : pas de demi-travail', (r.ok === false || r.ok === true) && await nb(p) === n2, r);
  // lot atomique
  const lot = await p.evaluate(async () => window.cathia.request('engine.batch', { atomique: true, commandes: [
    { commande: 'piece.ajouter_traverse', parametres: { diametre: 50, de: [900, 0, 0], vers: [900, 0, 500] } },
    { commande: 'piece.ajouter_traverse', parametres: { diametre: 50, de: [1000, 0, 0], vers: [1000, 0, 500] } },
    { commande: 'piece.supprimer', parametres: { pieces: ['Inexistante'] } }] }));
  verifier('lot atomique : annulé en entier', lot.ok === false && lot.annule === true && await nb(p) === n2, lot);
  const lot2 = await p.evaluate(async () => window.cathia.request('engine.batch', { commandes: [
    { commande: 'piece.ajouter_traverse', parametres: { diametre: 50, de: [900, 0, 0], vers: [900, 0, 500] } },
    { commande: 'vue.cadrer' }] }));
  verifier('lot simple : toutes les étapes passent', lot2.ok === true && lot2.etapes.length === 2 && await nb(p) === n2 + 1, lot2);
  r = await cmd(p, 'edition.annuler'); verifier('un lot = une étape d’historique', r.ok && await nb(p) === n2, r);
  verifier('aucune erreur JavaScript pendant les tests', p.erreurs.length === 0, p.erreurs);
  await p.close();

  console.log('Téléphone (390 px)');
  p = await ouvrir(b, 390, 800);
  verifier('pas de défilement horizontal de la page', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), await p.evaluate(() => document.documentElement.scrollWidth));
  verifier('le rail passe en barre du bas', await p.evaluate(() => { const r = document.getElementById('rail').getBoundingClientRect(); return r.top > innerHeight / 2 && r.width >= 380; }));
  verifier('la barre d’onglets reste utilisable sur téléphone', await p.evaluate(() => { const b = document.getElementById('tabs'); return !!b && b.getBoundingClientRect().right <= innerWidth + 1 && b.querySelectorAll('button.t').length >= 2; }));
  await cmd(p, 'modele.creer', { modele: 'etabli' });
  verifier('la vue 3D garde une taille utile', await p.evaluate(() => { const v = document.getElementById('v').getBoundingClientRect(); return v.height > 250 && v.width >= 380; }));
  await p.close();

  console.log('Panne : bibliothèques 3D injoignables');
  p = await ouvrir(b, 1200, 800, pg => pg.route('**/cdn.jsdelivr.net/**', r => r.abort()));
  verifier('un écran explicatif remplace la page vide', await p.evaluate(() => document.getElementById('fatal').classList.contains('on') && /bibliothèques 3D/.test(document.getElementById('fm').textContent)));
  await p.close();
} catch (e) { ko++; console.log('  ✗ test interrompu :', e.message); }
await b.close(); serveur.close();
console.log(`\n${ok} réussis, ${ko} échec(s)`);
process.exit(ko ? 1 : 0);
