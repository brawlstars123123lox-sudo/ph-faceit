'use strict';
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');
const pngToIco = require('png-to-ico');
const root = path.join(__dirname, '..', 'assets');
const srcPath = path.join(root, 'logo.png');
function keyOut(png) {
  const d = png.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = Math.max(d[i], d[i + 1], d[i + 2]);
    const t = Math.min(1, Math.max(0, (lum - 10) / 40));
    d[i + 3] = Math.round(d[i + 3] * t);
  }
  return png;
}
function resize(src, sw, sh, w, h) {
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    const y0 = Math.floor(y * sh / h), y1 = Math.max(y0 + 1, Math.ceil((y + 1) * sh / h));
    for (let x = 0; x < w; x++) {
      const x0 = Math.floor(x * sw / w), x1 = Math.max(x0 + 1, Math.ceil((x + 1) * sw / w));
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let yy = y0; yy < y1; yy++) for (let xx = x0; xx < x1; xx++) {
        const i = (yy * sw + xx) * 4;
        r += src[i]; g += src[i + 1]; b += src[i + 2]; a += src[i + 3]; n++;
      }
      const o = (y * w + x) * 4;
      out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n; out[o + 3] = a / n;
    }
  }
  return out;
}
function toPNG(w, h, data) {
  const p = new PNG({ width: w, height: h });
  data.copy(p.data);
  return PNG.sync.write(p);
}
(async () => {
  if (!fs.existsSync(srcPath)) { console.error('NET LOGO: zagruzi desktop/assets/logo.png'); process.exit(1); }
  const src = keyOut(PNG.sync.read(fs.readFileSync(srcPath)));
  const sizes = [256, 128, 64, 48, 32, 24, 16];
  const bufs = sizes.map(s => toPNG(s, s, resize(src.data, src.width, src.height, s, s)));
  fs.writeFileSync(path.join(root, 'icon.ico'), await pngToIco(bufs));
  fs.writeFileSync(path.join(root, 'icon.png'), bufs[0]);
  fs.writeFileSync(path.join(root, 'tray.png'), bufs[4]);
  console.log('icons ready from logo.png');
})().catch(e => { console.error(e); process.exit(1); });
