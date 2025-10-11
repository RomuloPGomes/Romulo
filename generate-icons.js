const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

// Criar diretório de ícones se não existir
const iconDir = path.join(__dirname, 'icons');
if (!fs.existsSync(iconDir)) {
    fs.mkdirSync(iconDir);
}

// Tamanhos dos ícones
const sizes = [72, 96, 128, 144, 152, 192, 384, 512];

// Desenha uma ponte estilizada (tabuleiro + pilares + cabos/arco)
function drawBridge(ctx, size) {
    const w = size;
    const h = size;

    // Fundo gradiente
    const gradient = ctx.createLinearGradient(0, 0, w, h);
    gradient.addColorStop(0, '#1e3c72');
    gradient.addColorStop(1, '#2a5298');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);

    // Horizonte/água sutil
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(0, h * 0.7, w, h * 0.3);

    // Pilares
    ctx.fillStyle = '#ecf0f1';
    const pierWidth = Math.max(4, Math.floor(w * 0.045));
    const pierHeight = Math.floor(h * 0.25);
    const pierY = Math.floor(h * 0.6);
    const pierX1 = Math.floor(w * 0.25);
    const pierX2 = Math.floor(w * 0.75) - pierWidth;
    ctx.fillRect(pierX1, pierY, pierWidth, pierHeight);
    ctx.fillRect(pierX2, pierY, pierWidth, pierHeight);

    // Tabuleiro da ponte
    ctx.fillStyle = '#ffffff';
    const deckY = Math.floor(h * 0.58);
    const deckH = Math.max(6, Math.floor(h * 0.06));
    const deckR = Math.floor(deckH / 2);
    // Retângulo arredondado
    const deckX = Math.floor(w * 0.12);
    const deckW = Math.floor(w * 0.76);
    ctx.beginPath();
    ctx.moveTo(deckX + deckR, deckY);
    ctx.lineTo(deckX + deckW - deckR, deckY);
    ctx.quadraticCurveTo(deckX + deckW, deckY, deckX + deckW, deckY + deckR);
    ctx.lineTo(deckX + deckW, deckY + deckH - deckR);
    ctx.quadraticCurveTo(deckX + deckW, deckY + deckH, deckX + deckW - deckR, deckY + deckH);
    ctx.lineTo(deckX + deckR, deckY + deckH);
    ctx.quadraticCurveTo(deckX, deckY + deckH, deckX, deckY + deckH - deckR);
    ctx.lineTo(deckX, deckY + deckR);
    ctx.quadraticCurveTo(deckX, deckY, deckX + deckR, deckY);
    ctx.closePath();
    ctx.fill();

    // Cabos (suspensa/arqueada)
    ctx.strokeStyle = 'rgba(236, 240, 241, 0.9)';
    ctx.lineWidth = Math.max(2, Math.floor(w * 0.01));
    ctx.beginPath();
    const anchorLeftX = deckX + Math.floor(deckW * 0.15);
    const anchorRightX = deckX + Math.floor(deckW * 0.85);
    const topY = Math.floor(h * 0.32);
    ctx.moveTo(anchorLeftX, deckY);
    ctx.quadraticCurveTo(w * 0.5, topY, anchorRightX, deckY);
    ctx.stroke();

    // Tirantes
    ctx.lineWidth = Math.max(1, Math.floor(w * 0.006));
    const steps = 6;
    for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = anchorLeftX + t * (anchorRightX - anchorLeftX);
        // y da curva
        const midX = w * 0.5; const cY = topY;
        const y = (1 - t) * (1 - t) * deckY + 2 * (1 - t) * t * cY + t * t * deckY;
        ctx.beginPath();
        ctx.moveTo(x, deckY);
        ctx.lineTo(x, y);
        ctx.stroke();
    }

    // Texto sutil (opcional): OAE
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.font = `bold ${Math.floor(w * 0.16)}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OAE', w / 2, h * 0.82);
}

// Função para gerar um ícone de tamanho específico
function generateIcon(size) {
    const canvas = createCanvas(size, size);
    const ctx = canvas.getContext('2d');
    drawBridge(ctx, size);

    // Salvar o arquivo
    const buffer = canvas.toBuffer('image/png');
    fs.writeFileSync(path.join(iconDir, `icon-${size}.png`), buffer);
    console.log(`Gerado icon-${size}.png`);
}

// Gerar todos os ícones
sizes.forEach(size => generateIcon(size));
console.log('Todos os ícones foram gerados!');

// Também gerar um ícone base 512x512 no raiz para @capacitor/assets
(function generateBase512() {
    const baseSize = 512;
    const canvas = createCanvas(baseSize, baseSize);
    const ctx = canvas.getContext('2d');
    drawBridge(ctx, baseSize);
    const buffer = canvas.toBuffer('image/png');
    fs.writeFileSync(path.join(__dirname, 'icon-512x512.png'), buffer);
    console.log('Gerado icon-512x512.png (base)');
})();