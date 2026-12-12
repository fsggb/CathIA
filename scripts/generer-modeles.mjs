// Génère les modèles de référence (réglages par défaut) en fichiers complets .slw.html dans library/verifies/, avec fiche et vignette,
// puis recalcule library/index.json. À relancer quand un modèle change :  node build.js && node scripts/generer-modeles.mjs
// (Playwright requis.) Les fichiers sont lus par l'application depuis GitHub : plus rien à calculer au démarrage ni à l'ouverture.
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module'; import { execFileSync } from 'node:child_process'; import os from 'node:os'; import crypto from 'node:crypto';
const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url), { chromium } = require('playwright');
const srv = http.createServer((q, r) => { const f = path.join(racine, decodeURIComponent(q.url.split('?')[0]).replace(/^\/$/, '/index.html')); fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end(); } r.setHeader('content-type', f.endsWith('.html') ? 'text/html' : 'application/octet-stream'); r.end(d); }); }).listen(0);
const port = srv.address().port, cache = path.join(os.tmpdir(), 'cathia-cdn'); fs.mkdirSync(cache, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); let p;
const ctxRoute = async pg => await pg.route('**/cdn.jsdelivr.net/**', r => { const u = r.request().url(), f = path.join(cache, crypto.createHash('md5').update(u).digest('hex')); if (!fs.existsSync(f)) { try { execFileSync('curl', ['-sS', '-f', '-m', '60', '--retry', '3', '-o', f, u]); } catch { return r.continue(); } } r.fulfill({ body: fs.readFileSync(f), contentType: 'application/javascript' }); });
const ouvrir = async () => { if (p) await p.context().close(); p = await (await b.newContext({ viewport: { width: 1300, height: 800 } })).newPage(); await ctxRoute(p); await p.goto(`http://localhost:${port}/index.html`); await p.waitForFunction(() => window.cathia, null, { timeout: 90000, polling: 300 }); await p.waitForTimeout(1500); };
await ouvrir();
const dir = path.join(racine, 'library', 'verifies'); fs.mkdirSync(dir, { recursive: true });
const ks = await p.evaluate(() => Object.keys(EXN));
for (const k of ks) {
  await ouvrir();
  const r = await p.evaluate(async k => {
    PREF.anim = false; const V = {}; EXQ[k].forEach(([id, , v]) => V[id] = v); exBuild(k, V); await new Promise(r => setTimeout(r, 4000));
    const f = LIBF[k] || {}; return { html: viewerHTML(true), nom: EXN[k], desc: LIBD[k], f, n: objs.length };
  }, k);
  fs.writeFileSync(path.join(dir, k + '.slw.html'), r.html);
  fs.writeFileSync(path.join(dir, k + '.fiche.json'), JSON.stringify({ nom: r.nom, type: r.f.type || '', dif: r.f.dif || 0, u: r.f.u || [], par: r.f.par || [], h: r.f.h || 0, desc: r.desc || '', date: '2026-12-01' }, null, 1) + '\n');
  const v = path.join(racine, 'library', 'vignettes', k + '.png'); if (fs.existsSync(v)) fs.copyFileSync(v, path.join(dir, k + '.png'));
  console.log(k, r.n + ' objets', Math.round(r.html.length / 1024) + ' Ko');
}
await b.close(); srv.close();
execFileSync('node', [path.join(racine, 'scripts', 'indexer-bibliotheque.mjs')], { stdio: 'inherit' });
