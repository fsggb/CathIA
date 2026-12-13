// Génère les grandes images de l'accueil (library/hero/<modèle>.png, 1440×1080) en dessinant chaque modèle de référence.
// Usage : node build.js && node scripts/generer-accueil.mjs
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { fileURLToPath } from 'node:url'; import { createRequire } from 'node:module';
const racine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let chromium; for (const r of [racine + '/', '/opt/node22/lib/node_modules/']) { try { ({ chromium } = createRequire(r)('playwright')); break; } catch (e) {} }
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };
const srv = http.createServer((q, r) => { let f = path.join(racine, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith(path.sep)) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'text/plain' }); r.end(d); }); }).listen(0);
const port = srv.address().port, cache = path.join(os.tmpdir(), 'cathia-cdn');
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
fs.mkdirSync(path.join(racine, 'library', 'hero'), { recursive: true });
for (const k of (process.argv[2] ? process.argv[2].split(',') : ['table', 'cuisine', 'prepa', 'bancdos', 'etagere', 'fauteuil', 'vaisselier', 'banc', 'etabli'])) {
  const ctx = await b.newContext({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor: 1.5 }), pg = await ctx.newPage();
  await pg.route(/cdn\.jsdelivr|unpkg|cdnjs/, async rt => { const u = rt.request().url(), f = path.join(cache, Buffer.from(u).toString('hex').slice(-120)); if (fs.existsSync(f)) { await rt.fulfill({ body: fs.readFileSync(f), contentType: 'application/javascript' }); return; } try { const r = await rt.fetch(); fs.mkdirSync(cache, { recursive: true }); fs.writeFileSync(f, await r.body()); await rt.fulfill({ response: r }); } catch (e) { await rt.abort(); } });
  await pg.goto(`http://localhost:${port}/index.html`); await pg.waitForFunction(() => window.exBuild, null, { timeout: 40000 });
  await pg.evaluate(k => { PREF.anim = false; tabClick('Créer'); const q = {}; EXQ[k].forEach(([id, , v, t]) => q[id] = v); exBuild(k, q); }, k);
  await pg.waitForFunction(() => objs.length > 2, null, { timeout: 60000 }); await pg.waitForTimeout(1500);
  await pg.evaluate(() => { cs.visible = false; try { fit(); } catch (e) {} document.querySelectorAll('#v > *:not(canvas), .toasts, #toasts, .toast, #nt').forEach(e => e.style.display = 'none'); gr.visible = gr2.visible = axh.visible = false; ['toasts', 'say', 'vc'].forEach(i => { const e = document.getElementById(i); if (e) e.style.display = 'none'; }); select([], null); fit(); setView('iso'); fit(); cam.position.lerp(oc.target, 0.1); oc.update(); });
  /* cadrage serré : on recentre et on rapproche la caméra pour que le modèle remplisse ~80 % de l'image (utile aux modèles allongés comme l'établi) */
  if (k === 'etabli') await pg.evaluate(() => { for (let it = 0; it < 5; it++) { camP.updateMatrixWorld(true); camP.updateProjectionMatrix(); const box = new THREE.Box3(); objs.forEach(o => box.expandByObject(o.m)); const xs = [], ys = [];
    for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) { const v = new THREE.Vector3(x, y, z).project(camP); xs.push(v.x); ys.push(v.y); }
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, sx = (Math.max(...xs) - Math.min(...xs)) / 2, sy = (Math.max(...ys) - Math.min(...ys)) / 2;
    const tg = oc.target, d = camP.position.distanceTo(tg), hh = d * Math.tan(camP.fov * Math.PI / 360), hw = hh * camP.aspect, right = new THREE.Vector3().setFromMatrixColumn(camP.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(camP.matrixWorld, 1);
    const sh = right.multiplyScalar(cx * hw).add(up.multiplyScalar(cy * hh)); tg.add(sh); camP.position.add(sh);
    const s = Math.max(sx, sy) / 0.8, dir = camP.position.clone().sub(tg).multiplyScalar(s); camP.position.copy(tg).add(dir); oc.update(); } req(); });
  await pg.waitForTimeout(700);
  await pg.locator('#v canvas').screenshot({ path: path.join(racine, 'library', 'hero', k + '.png') }); console.log(k);
  await ctx.close();
}
await b.close(); srv.close();
