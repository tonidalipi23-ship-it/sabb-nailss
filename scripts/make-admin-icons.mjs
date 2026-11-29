// Génère les icônes de l'app admin (écran d'accueil + petite icône de notification).
// Usage : node scripts/make-admin-icons.mjs
import sharp from 'sharp'

const nail = 'M32 10C45 13 50 25 50 36V47C50 52 46 55 41 55H23C18 55 14 52 14 47V36C14 25 19 13 32 10Z'
const shine = '<ellipse cx="25" cy="24" rx="4" ry="7" fill="#fff" opacity=".7"/>'

// Fond plein (le téléphone arrondit lui-même les coins) ; l'ongle reste dans la zone sûre des icônes « maskable ».
const appIcon = (scale) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="#4a0e1c"/>
  <g transform="translate(32 32.5) scale(${scale}) translate(-32 -32.5)">
    <path d="${nail}" fill="#f5ebe8"/>${shine}
  </g>
</svg>`

// Icône de la barre d'état Android : silhouette blanche sur fond transparent.
const badge = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <g transform="translate(32 32.5) scale(1.05) translate(-32 -32.5)"><path d="${nail}" fill="#fff"/></g>
</svg>`

const out = [
  ['public/admin-icon-192.png', appIcon(0.8), 192],
  ['public/admin-icon-512.png', appIcon(0.8), 512],
  ['public/admin-icon-maskable-512.png', appIcon(0.62), 512],
  ['public/admin-apple-touch-icon.png', appIcon(0.78), 180],
  ['public/admin-badge-96.png', badge, 96],
]
for (const [file, svg, size] of out) {
  await sharp(Buffer.from(svg)).resize(size, size).png().toFile(file)
  console.log('✓', file)
}
