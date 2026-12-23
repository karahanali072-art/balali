// node render.js [--kisa 1: 15 sn] [--bpm 63] [--fps 30] [--cikti ad.mp4] [--parca 4] | --kare 100,400 --klasor k
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), { spawn, execFileSync } = require('child_process');
const A = {}; process.argv.slice(2).forEach((a, i, l) => { if (a.startsWith('--')) A[a.slice(2)] = l[i + 1]; });
const FPS = +A.fps || 30, bar = 240 / (+A.bpm || 63), total = A.klip ? Math.round(15.1 * FPS) : Math.round((A.kisa ? 4 : 20) * bar * FPS), out = A.cikti || 'gunes-ay-gercek-yuksek.mp4', N = +A.parca || 4;
const T = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' };
(async () => {
  const sv = http.createServer((q, r) => { const f = path.join(__dirname, path.normalize(decodeURI(q.url.split('?')[0]))); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1'); await new Promise(r => sv.on('listening', r));
  const open = async () => { const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await br.newPage({ viewport: { width: 1080, height: 1920 } }); p.setDefaultTimeout(0);
    p.on('pageerror', e => { console.error('HATA', e.message); process.exit(1); }); p.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|favicon|404/.test(m.text())) console.error(m.text().slice(0, 900)); });
    await p.goto(`http://127.0.0.1:${sv.address().port}/${A.klip ? 'klip' : 'index'}.html${A.kisa ? '?k=15' : A.insta ? '?insta=1' : ''}`); await p.waitForFunction('window.hazir', null, { timeout: 300000 }); return [br, p]; };
  const shot = (p, i) => p.evaluate(a => kare(...a), [i, FPS, bar]).then(s => Buffer.from(s, 'base64'));
  if (A.kare) { const [br, p] = await open(); fs.mkdirSync(A.klasor, { recursive: true }); for (const i of A.kare.split(',')) { const t = Date.now(); fs.writeFileSync(`${A.klasor}/k${i.padStart(4, '0')}.jpg`, await shot(p, +i)); console.log(i, Date.now() - t, 'ms'); } await br.close(); sv.close(); return; }
  const w0 = A.dilim ? [+A.dilim] : [...Array(N).keys()], parts = [...Array(N).keys()].map(w => `${out}.${w}.mkv`);
  await Promise.all(w0.map(async w => { const [br, p] = await open(), a = Math.floor(total * w / N), z = Math.floor(total * (w + 1) / N);
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', FPS, '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-threads', '1', '-preset', 'medium', '-crf', '17', '-vf', 'scale=out_range=tv:out_color_matrix=bt709,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', parts[w]], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = a; i < z; i++) { if (!ff.stdin.write(await shot(p, i))) await new Promise(r => ff.stdin.once('drain', r)); if ((i - a) % 60 === 0) console.log(w, i - a, '/', z - a); }
    ff.stdin.end(); await new Promise(r => ff.on('close', r)); await br.close(); }));
  sv.close(); fs.writeFileSync(out + '.txt', parts.map(f => `file '${path.resolve(f)}'`).join('\n')); execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', out + '.txt', '-c', 'copy', '-movflags', '+faststart', out], { stdio: 'inherit' }); [...parts, out + '.txt'].forEach(f => fs.unlinkSync(f)); console.log('bitti', total / FPS);
})();
