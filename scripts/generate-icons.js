const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const sizes = [16, 48, 128];
const svgPath = path.join(__dirname, '../public/icons/icon.svg');
const distPath = path.join(__dirname, '../dist/icons');

// Create dist/icons directory if it doesn't exist
if (!fs.existsSync(distPath)) {
  fs.mkdirSync(distPath, { recursive: true });
}

Promise.all(sizes.map(size => {
  return sharp(svgPath)
    .resize(size, size)
    .png()
    .toFile(path.join(distPath, `icon${size}.png`))
    .then(() => console.log(`Generated ${size}x${size} icon`));
})).then(() => {
  console.log('All icons generated successfully!');
}).catch(err => {
  console.error('Error generating icons:', err);
});
