const fs = require('fs');
const https = require('https');
const path = require('path');

const targetDir = path.join(__dirname, 'public', 'samples');

const list = [
  // Headspa & Relaxation
  { url: 'https://images.unsplash.com/photo-1519823551278-64ac92734fb1?w=700&q=80', file: 'headspa-scalp.jpg' },
  // Lashes & Eyes
  { url: 'https://images.unsplash.com/photo-1583001931096-959e9a1a6223?w=700&q=80', file: 'lash-extensions.jpg' },
  // Waxing & Silken Skin
  { url: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=700&q=80', file: 'waxing-body.jpg' },
  // Reflexology & Hands
  { url: 'https://images.unsplash.com/photo-1512290903672-9742398ce4a2?w=700&q=80', file: 'hand-reflex.jpg' }
];

function fetchFile(item) {
  return new Promise((resolve, reject) => {
    const dest = path.join(targetDir, item.file);
    const writeStream = fs.createWriteStream(dest);

    function doReq(urlStr) {
      https.get(urlStr, { headers: { 'User-Agent': 'Mozilla/5.0' } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          return doReq(res.headers.location);
        }
        if (res.statusCode !== 200) {
          writeStream.close();
          return reject(new Error(`Failed with HTTP ${res.statusCode} for ${item.file}`));
        }
        res.pipe(writeStream);
        writeStream.on('finish', () => {
          writeStream.close();
          resolve(dest);
        });
      }).on('error', (err) => {
        writeStream.close();
        reject(err);
      });
    }

    doReq(item.url);
  });
}

(async () => {
  for (const item of list) {
    try {
      const saved = await fetchFile(item);
      const stat = fs.statSync(saved);
      console.log(`Success: ${item.file} (${stat.size} bytes)`);
    } catch (e) {
      console.error(`Failed ${item.file}:`, e.message);
    }
  }
})();
