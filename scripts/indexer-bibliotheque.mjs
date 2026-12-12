// Recalcule library/index.json à partir des dossiers library/communaute/ et library/verifies/ (lancé à chaque publication du site).
// Un modèle = <id>.cathia.html + <id>.fiche.json (+ <id>.png) à plat, OU un sous-dossier <id>/ contenant modele.slw.html, fiche.json, vignette.png.
import fs from 'node:fs';import path from 'node:path';
const racine = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'library');
const LOTS = { community: 'communaute', verified: 'verifies' };
const lire = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return {}; } };
const sortie = {};
for (const [cle, dossier] of Object.entries(LOTS)) {
  const base = path.join(racine, dossier), liste = [];
  if (fs.existsSync(base)) for (const e of fs.readdirSync(base, { withFileTypes: true })) {
    let id, html, fiche, png;
    if (e.isDirectory()) { id = e.name; const d = path.join(base, id); html = ['modele.slw.html', 'modele.cathia.html'].map(n => path.join(d, n)).find(fs.existsSync) || path.join(d, 'modele.slw.html'); fiche = path.join(d, 'fiche.json'); png = path.join(d, 'vignette.png'); }
    else if (/\.(slw|cathia)\.html$/.test(e.name)) { id = e.name.replace(/\.(slw|cathia)\.html$/, ''); html = path.join(base, e.name); fiche = path.join(base, id + '.fiche.json'); png = path.join(base, id + '.png'); }
    else continue;
    if (!fs.existsSync(html)) continue;
    const f = lire(fiche), rel = p => 'library/' + dossier + '/' + path.relative(base, p).split(path.sep).join('/');
    liste.push({ id, name: f.nom || id.replace(/[-_]+/g, ' '), fiche: { type: f.type || '', tx: f.tx || '', dif: f.dif || 0, u: f.u || [], par: f.par || [], h: f.h || 0, desc: f.desc || '' },
      t: Date.parse(f.date) || fs.statSync(html).mtimeMs, html: rel(html), thumb: fs.existsSync(png) ? rel(png) : '' });
  }
  sortie[cle] = liste.sort((a, b) => b.t - a.t);
}
fs.writeFileSync(path.join(racine, 'index.json'), JSON.stringify(sortie, null, 1) + '\n');
console.log('Bibliothèque : ' + Object.entries(sortie).map(([k, v]) => v.length + ' ' + k).join(', '));
