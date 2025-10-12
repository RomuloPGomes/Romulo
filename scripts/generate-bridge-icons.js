// Gera ícones do app com um desenho simples de ponte usando node-canvas
// Requisitos: pacote 'canvas' no package.json

const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

function setFittedFont(ctx, text, maxWidth, maxFontSizePx) {
  // Tenta um ajuste rápido proporcional; garante um mínimo legível
  let fontSize = Math.max(10, Math.floor(maxFontSizePx));
  ctx.font = `bold ${fontSize}px Sans-Serif`;
  let w = ctx.measureText(text).width;
  if (w > 0 && w > maxWidth) {
    const scale = maxWidth / w;
    fontSize = Math.max(10, Math.floor(fontSize * scale));
    ctx.font = `bold ${fontSize}px Sans-Serif`;
  }
  return fontSize;
}

function drawOAE(ctx, size, options = {}) {
  const bg = options.bg || '#ffffff';
  const primary = options.primary || '#1f7ad4';
  // fundo
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  // círculo base
  const padding = size * 0.06;
  const r = (size - padding * 2) / 2;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
  ctx.fillStyle = primary;
  ctx.fill();
  // texto OAE centralizado
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // Ajuste por largura disponível dentro do círculo, com margem interna
  const maxTextWidth = (2 * r) * 0.66; // reduzir para 66% do diâmetro
  const maxFontSize = size * 0.40; // teto menor para caber folgado
  const fitted = setFittedFont(ctx, 'OAE', maxTextWidth, maxFontSize);
  ctx.fillText('OAE', size / 2, size / 2 + size * 0.01);
}

function generatePwaIcons() {
  const sizes = [72, 96, 128, 144, 152, 192, 384, 512];
  const outDir = path.join(__dirname, '..', 'icons');
  ensureDir(outDir);

  sizes.forEach((s) => {
    const canvas = createCanvas(s, s);
  const ctx = canvas.getContext('2d');
  drawOAE(ctx, s, { bg: '#ffffff', primary: '#1f7ad4' });
    const p = path.join(outDir, `icon-${s}.png`);
    fs.writeFileSync(p, canvas.toBuffer('image/png'));
  });
  // alias 512x512
  const s = 512;
  const canvas = createCanvas(s, s);
  const ctx = canvas.getContext('2d');
  drawOAE(ctx, s, { bg: '#ffffff', primary: '#1f7ad4' });
  fs.writeFileSync(path.join(outDir, `icon-512x512.png`), canvas.toBuffer('image/png'));
}

function generateAndroidForegrounds() {
  // tamanhos foreground adaptativo por densidade
  const densities = [
    { dir: 'mipmap-mdpi', size: 108 },
    { dir: 'mipmap-hdpi', size: 162 },
    { dir: 'mipmap-xhdpi', size: 216 },
    { dir: 'mipmap-xxhdpi', size: 324 },
    { dir: 'mipmap-xxxhdpi', size: 432 },
  ];
  const resDir = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res');
  densities.forEach(({ dir, size }) => {
    const canvas = createCanvas(size, size);
    const ctx = canvas.getContext('2d');
    // fundo transparente para foreground
    ctx.clearRect(0, 0, size, size);
  // desenhar apenas o texto OAE em branco no foreground (transparente ao redor)
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
  const maxTextWidth = size * 0.70; // margem maior (texto menor)
  const maxFontSize = size * 0.44;
  setFittedFont(ctx, 'OAE', maxTextWidth, maxFontSize);
  ctx.fillText('OAE', size / 2, size / 2);
    const out = path.join(resDir, dir, 'ic_launcher_foreground.png');
    fs.writeFileSync(out, canvas.toBuffer('image/png'));
  });
}

function main() {
  generatePwaIcons();
  generateAndroidForegrounds();
  // Atualização opcional: cor do background do adaptativo (Android)
  const valuesDir = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'res', 'values');
  try {
    const bgXml = path.join(valuesDir, 'ic_launcher_background.xml');
    if (fs.existsSync(bgXml)) {
      let xml = fs.readFileSync(bgXml, 'utf8');
      xml = xml.replace(/<color name="ic_launcher_background">[^<]+<\/color>/, '<color name="ic_launcher_background">#1f7ad4</color>');
      fs.writeFileSync(bgXml, xml);
    }
  } catch {}
}

if (require.main === module) {
  main();
  console.log('Ícones gerados.');
}
