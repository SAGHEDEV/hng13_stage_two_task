// import Jimp from 'jimp';
// import { createCanvas } from 'canvas';
// import * as fs from 'fs';
// import * as path from 'path';
import * as fs from 'fs';
import sharp from 'sharp';

export const handleErrorMessages = (error: unknown) => {
  const errorMessage =
    typeof error === 'object' && error !== null && 'message' in error
      ? (error as { message: string }).message
      : String(error);
  console.error('❌ Error fetching data', errorMessage);
  return errorMessage;
};

// export function generateSummaryImage({
//   totalCountries,
//   topCountries,
//   timestamp,
// }: {
//   totalCountries: number;
//   topCountries: { name: string; estimated_gdp: number }[];
//   timestamp: string;
// }) {
//   const width = 800;
//   const height = 500;
//   const canvas = createCanvas(width, height);
//   const ctx = canvas.getContext('2d');

//   // Background
//   ctx.fillStyle = '#0f172a'; // dark slate
//   ctx.fillRect(0, 0, width, height);

//   // Header
//   ctx.fillStyle = '#facc15';
//   ctx.font = 'bold 28px Arial';
//   ctx.fillText('🌍 Country Summary Report', 40, 60);

//   // Stats
//   ctx.fillStyle = '#fff';
//   ctx.font = '20px Arial';
//   ctx.fillText(`Total Countries: ${totalCountries}`, 40, 120);

//   ctx.fillText('Top 5 by GDP:', 40, 170);
//   ctx.font = '18px Arial';
//   topCountries.forEach((country, i) => {
//     ctx.fillText(
//       `${i + 1}. ${country.name} - GDP: ${country.estimated_gdp}`,
//       60,
//       200 + i * 30,
//     );
//   });

//   ctx.font = '16px Arial';
//   ctx.fillStyle = '#94a3b8';
//   ctx.fillText(`Last refreshed: ${timestamp}`, 40, 380);

//   // Save image to cache folder
//   const cacheDir = path.join(process.cwd(), 'cache');
//   if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir);

//   const filePath = path.join(cacheDir, 'summary.png');
//   const buffer = canvas.toBuffer('image/png');
//   fs.writeFileSync(filePath, buffer);
// }

// export async function generateSummaryImageWithJimp({
//   totalCountries,
//   topCountries,
//   timestamp,
// }) {
//   const width = 800;
//   const height = 400;

//   // Create a blank image
//   const image = await Jimp.create(width, height, '#ffffff'); // ✅ not `new Jimp()`

//   const font = await Jimp.loadFont(Jimp.FONT_SANS_16_BLACK);

//   image.print(font, 20, 20, `🌍 Total Countries: ${totalCountries}`);
//   image.print(font, 20, 60, `💰 Top 5 GDPs:`);

//   topCountries.forEach((c, i) => {
//     image.print(
//       font,
//       40,
//       90 + i * 30,
//       `${i + 1}. ${c.name}: ${c.estimated_gdp.toLocaleString()}`,
//     );
//   });

//   image.print(font, 20, 320, `🕓 Last Refreshed: ${timestamp}`);

//   await image.writeAsync('cache/summary.png');
//   console.log('✅ Summary image generated at cache/summary.png');
// }

interface SummaryData {
  totalCountries: number;
  topCountries: { name: string; estimated_gdp: number | null }[];
  timestamp: string;
}

export async function generateSummaryImage(data: SummaryData) {
  const svgText = `
  <svg width="800" height="400">
    <rect width="100%" height="100%" fill="#f9fafb"/>
    <text x="50%" y="50" font-size="24" text-anchor="middle" fill="#111">🌍 Country Summary</text>
    <text x="50%" y="100" font-size="18" text-anchor="middle" fill="#333">
      Total Countries: ${data.totalCountries}
    </text>
    <text x="50%" y="140" font-size="18" text-anchor="middle" fill="#333">
      Top 5 GDPs:
    </text>
    ${data.topCountries
      .map(
        (c, i) =>
          `<text x="50%" y="${180 + i * 30}" font-size="16" text-anchor="middle" fill="#555">
            ${i + 1}. ${c.name} — $${c.estimated_gdp?.toLocaleString() ?? 'N/A'}
          </text>`,
      )
      .join('')}
    <text x="50%" y="340" font-size="14" text-anchor="middle" fill="#777">
      Last Refresh: ${new Date(data.timestamp).toLocaleString()}
    </text>
  </svg>`;

  const svgBuffer = Buffer.from(svgText);

  const outputPath = 'cache/summary.png';
  if (!fs.existsSync('cache')) fs.mkdirSync('cache');

  await sharp(svgBuffer).png().toFile(outputPath);

  console.log(`✅ Summary image generated at ${outputPath}`);
}
