'use strict';
const sharp = require('sharp');
const pngToIco = require('png-to-ico');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', 'assets');
const src = path.join(root, 'icon.svg');

(async () => {
  fs.mkdirSync(root, { recursive: true });
  const base = await sharp(src, { density: 512 }).resize(1024, 1024).png().toBuffer();
  const sizes = [16, 20, 24, 32, 40, 48, 64, 128, 256];
  const bufs = [];
  for (const s of sizes) bufs.push(await sharp(base).resize(s, s).png().toBuffer());
  fs.writeFileSync(path.join(root, 'icon.ico'), await pngToIco(bufs));
  fs.writeFileSync(path.join(root, 'icon.png'), await sharp(base).resize(512, 512).png().toBuffer());
  fs.writeFileSync(path.join(root, 'tray.png'), await sharp(base).resize(32, 32).png().toBuffer());
  console.log('icons ready');
})().catch(e => { console.error(e); process.exit(1); });
