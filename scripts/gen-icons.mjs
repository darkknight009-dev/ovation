// Generates PWA icons from inline SVG using sharp.
// Run with: npm run icons
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

function svg(size, padded) {
  const s = size;
  const scale = padded ? 0.72 : 1;
  const half = 128 * scale;
  const inner = 40 * scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#171717"/>
  <g transform="translate(256 256)">
    <rect x="${-half}" y="${-half}" width="${half * 2}" height="${half * 2}" fill="#E54832" transform="rotate(45)"/>
    <rect x="${-inner}" y="${-inner}" width="${inner * 2}" height="${inner * 2}" fill="#F5F0E8"/>
  </g>
</svg>`;
}

const targets = [
  { file: "public/icons/icon-192.png", size: 192, padded: false },
  { file: "public/icons/icon-512.png", size: 512, padded: false },
  { file: "public/icons/icon-maskable-512.png", size: 512, padded: true },
  { file: "public/icons/apple-touch-icon.png", size: 180, padded: false },
  { file: "src/app/icon.png", size: 64, padded: false },
];

await mkdir("public/icons", { recursive: true });
for (const t of targets) {
  await sharp(Buffer.from(svg(t.size, t.padded))).png().toFile(t.file);
  console.log("wrote", t.file);
}
