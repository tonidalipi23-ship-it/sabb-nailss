// Génère les icônes (écran d'accueil de l'app admin, petite icône de notification) à partir du monogramme S.
// Le contour du S vient du Bodoni Moda italique (extrait avec fontTools) : voir public/icon.svg.
// Usage : node scripts/make-admin-icons.mjs
import { readFileSync } from 'node:fs'
import sharp from 'sharp'

const icon = readFileSync('public/icon.svg', 'utf8')
const path = icon.match(/<path [^>]*\/>/)[0]
const transform = path.match(/transform="([^"]+)"/)[1]
const d = path.match(/ d="([^"]+)"/)[1]

// Recentre le S à une taille donnée (en unités du carré de 64), sur fond moka plein : le téléphone arrondit lui-même.
const sized = (k, { bg = true, fill = '#c4a266' } = {}) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  ${bg ? '<rect width="64" height="64" fill="#1d1511"/>' : ''}
  <g transform="translate(32 32) scale(${k}) translate(-32 -32)"><path transform="${transform}" fill="${fill}" d="${d}"/></g>
</svg>`

const out = [
  ['public/admin-icon-192.png', sized(0.9), 192],
  ['public/admin-icon-512.png', sized(0.9), 512],
  ['public/admin-icon-maskable-512.png', sized(0.72), 512],
  ['public/admin-apple-touch-icon.png', sized(0.86), 180],
  ['public/admin-badge-96.png', sized(1.2, { bg: false, fill: '#fff' }), 96],
]
for (const [file, svg, size] of out) {
  await sharp(Buffer.from(svg)).resize(size, size).png().toFile(file)
  console.log('✓', file)
}
