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

// Função para gerar um ícone
function generateIcon(size) {
    const canvas = createCanvas(size, size);
    const ctx = canvas.getContext('2d');

    // Fundo gradiente
    const gradient = ctx.createLinearGradient(0, 0, size, size);
    gradient.addColorStop(0, '#3498db');
    gradient.addColorStop(1, '#2980b9');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);

    // Círculo central
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(size/2, size/2, size*0.35, 0, Math.PI * 2);
    ctx.fill();

    // Texto "OAE"
    const fontSize = Math.floor(size * 0.2);
    ctx.font = `bold ${fontSize}px Arial`;
    ctx.fillStyle = '#2c3e50';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OAE', size/2, size/2);

    // Salvar o arquivo
    const buffer = canvas.toBuffer('image/png');
    fs.writeFileSync(path.join(iconDir, `icon-${size}.png`), buffer);
    console.log(`Gerado icon-${size}.png`);
}

// Gerar todos os ícones
sizes.forEach(size => generateIcon(size));
console.log('Todos os ícones foram gerados!');