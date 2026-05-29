const sharp = require('sharp');
const path = require('path');

const RES_DIR = 'D:/项目/music-player/android/app/src/main/res';

const SIZES = {
  mdpi: 48,
  hdpi: 72,
  xhdpi: 96,
  xxhdpi: 144,
  xxxhdpi: 192,
};

const FG_SIZES = {
  mdpi: 108,
  hdpi: 162,
  xhdpi: 216,
  xxhdpi: 324,
  xxxhdpi: 432,
};

function createSvgIcon(size, letterOnly = false) {
  const fontSize = letterOnly ? size * 0.65 : size * 0.55;
  const viewSize = size;

  return `<svg width="${viewSize}" height="${viewSize}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#7c6cf0"/>
      <stop offset="100%" style="stop-color:#9d8fff"/>
    </linearGradient>
  </defs>
  <rect width="${viewSize}" height="${viewSize}" rx="${viewSize * 0.2}" fill="url(#bg)"/>
  <text x="50%" y="52%" dominant-baseline="middle" text-anchor="middle"
        font-family="Arial, sans-serif" font-weight="bold"
        font-size="${fontSize}px" fill="#ffffff">H</text>
</svg>`;
}

async function generateIcons() {
  for (const [density, size] of Object.entries(SIZES)) {
    const svg = createSvgIcon(size);
    const pngBuffer = await sharp(Buffer.from(svg)).resize(size, size).png().toBuffer();
    const mipmapDir = path.join(RES_DIR, `mipmap-${density}`);

    // Legacy icon
    await sharp(pngBuffer).toFile(path.join(mipmapDir, 'ic_launcher.webp'));
    // Round icon
    await sharp(pngBuffer).toFile(path.join(mipmapDir, 'ic_launcher_round.webp'));

    // Adaptive foreground (larger size, centered "H" on transparent)
    const fgSize = FG_SIZES[density];
    const fgSvg = createSvgIcon(fgSize * 0.6, true); // smaller "H" centered
    // Use the main icon as foreground - resize to adaptive foreground size with padding
    const fgBuffer = await sharp(Buffer.from(createSvgIcon(fgSize)))
      .resize(fgSize, fgSize)
      .png()
      .toBuffer();
    await sharp(fgBuffer).toFile(path.join(mipmapDir, 'ic_launcher_foreground.webp'));

    console.log(`  ${density}: ${size}x${size} / fg: ${fgSize}x${fgSize}`);
  }

  console.log('Icons generated successfully!');
}

generateIcons().catch(console.error);
