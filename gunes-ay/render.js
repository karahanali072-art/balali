// node render.js [--bpm 100] [--vurus 3] [--ses sarki.mp3] [--bas 0] [--cikti ad.mp4] [--kare 300,600]
const { chromium } = require('playwright'), { spawn, execFileSync } = require('child_process'), fs = require('fs'), path = require('path');
const A = {}; process.argv.slice(2).forEach((a, i, l) => { if (a.startsWith('--')) A[a.slice(2)] = l[i + 1]; });
const FPS = 30, bpm = +A.bpm || 100, beats = +A.vurus || 3, total = Math.round(27 * 60 / bpm * beats * FPS), cikti = A.cikti || 'gunes-ay.mp4';
(async () => {
  const br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const open = async () => { const p = await br.newPage(); p.on('pageerror', e => { console.error(e); process.exit(1); }); await p.goto('file://' + path.join(__dirname, 'sayfa.html')); return p; };
  const shot = (p, i) => p.evaluate(a => renderFrame(...a), [i, FPS, bpm, beats]).then(s => Buffer.from(s, 'base64'));
  if (A.kare) { const p = await open(); for (const i of A.kare.split(',')) fs.writeFileSync(`${A.klasor || '.'}/k${i.padStart(4, '0')}.jpg`, await shot(p, +i)); return br.close(); }
  const N = 4, parts = [];
  await Promise.all([...Array(N).keys()].map(async w => {
    const p = await open(), a = Math.floor(total * w / N), z = Math.floor(total * (w + 1) / N), f = `${cikti}.${w}.mkv`; parts[w] = f;
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', FPS, '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-threads', '2', '-preset', 'medium', '-crf', '19', '-maxrate', '14M', '-bufsize', '28M', '-vf', 'scale=out_range=tv:out_color_matrix=bt709,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', f], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = a; i < z; i++) { if (!ff.stdin.write(await shot(p, i))) await new Promise(r => ff.stdin.once('drain', r)); if ((i - a) % 100 === 0) console.log(w, i - a, '/', z - a); }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }));
  await br.close();
  const list = cikti + '.txt', dur = total / FPS; fs.writeFileSync(list, parts.map(f => `file '${path.resolve(f)}'`).join('\n'));
  const ses = A.ses ? ['-ss', A.bas || '0', '-i', A.ses, '-map', '0:v', '-map', '1:a', '-af', `afade=t=out:st=${dur - 2.5}:d=2.5`, '-c:a', 'aac', '-b:a', '256k', '-t', String(dur)] : [];
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, ...ses, '-c:v', 'copy', '-movflags', '+faststart', cikti], { stdio: 'inherit' });
  [...parts, list].forEach(f => fs.unlinkSync(f)); console.log('bitti', cikti, dur + ' sn');
})();
