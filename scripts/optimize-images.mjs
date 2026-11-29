import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const publicDir = path.join(root, 'public');
const productDir = path.join(publicDir, 'images', 'products');

const productImages = [
  'jyn008.jpg',
  'jyn010.jpg',
  'jyn011.jpg',
  'jyn023.jpg',
  'mmexport1787121261486.jpg',
  'o1cn01qntlp821k1jvrdmrl_-988576965-0-cib.jpg',
  'sms_underpad_high_barrier_medical_underpad_for_surgical.jpg',
];

for (const filename of productImages) {
  const input = path.join(productDir, filename);
  const stem = filename.replace(/\.(jpe?g|png)$/i, '');
  for (const width of [480, 960]) {
    await sharp(input)
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 78, effort: 5, smartSubsample: true })
      .toFile(path.join(productDir, `${stem}-${width}.webp`));
  }
}

const logoInput = path.join(publicDir, 'mint-logo-orig.png');
await sharp(logoInput)
  .resize({ width: 300, withoutEnlargement: true })
  .webp({ quality: 88, alphaQuality: 92, effort: 6 })
  .toFile(path.join(publicDir, 'mint-logo-300.webp'));

await sharp(path.join(publicDir, 'mint-leaf-icon.png'))
  .resize({ width: 96, height: 96, fit: 'contain' })
  .webp({ quality: 82, alphaQuality: 88, effort: 6 })
  .toFile(path.join(publicDir, 'mint-leaf-icon-96.webp'));

const logoForCard = await sharp(logoInput)
  .resize({ height: 280, withoutEnlargement: true })
  .png()
  .toBuffer();

const whiteCard = Buffer.from(`
<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#3A7A59"/>
      <stop offset="1" stop-color="#5BAF7D"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <circle cx="1090" cy="80" r="230" fill="#ffffff" opacity="0.05"/>
  <circle cx="105" cy="585" r="190" fill="#ffffff" opacity="0.05"/>
  <rect x="80" y="94" width="420" height="442" rx="36" fill="#ffffff"/>
  <text x="565" y="260" fill="#ffffff" font-family="Arial, sans-serif" font-size="68" font-weight="700">MINT Hygiene</text>
  <text x="565" y="320" fill="#eaf3ee" font-family="Arial, sans-serif" font-size="30">Nonwoven materials &amp; hygiene products</text>
  <line x1="565" y1="355" x2="1100" y2="355" stroke="#ffffff" stroke-opacity="0.35"/>
  <text x="565" y="410" fill="#ffffff" font-family="Arial, sans-serif" font-size="27">Spunbond · SMS · Laminated · Medical pads</text>
  <text x="565" y="455" fill="#eaf3ee" font-family="Arial, sans-serif" font-size="25">OEM / ODM supply from Zibo, China</text>
  <text x="565" y="530" fill="#ffffff" font-family="Arial, sans-serif" font-size="23">www.mint-gp.com</text>
</svg>`);

await sharp(whiteCard)
  .composite([{ input: logoForCard, left: 150, top: 176 }])
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile(path.join(publicDir, 'images', 'og-default.jpg'));

console.log('Optimized logo, product images and social-share image.');
