// Generates the iPhone app icon and launch screen from public/logo.svg.
// Run: npm run ios:assets
import sharp from 'sharp'
import { readFile } from 'node:fs/promises'

const BG = '#111318'
const svg = await readFile('public/logo.svg')
const assets = 'ios/App/App/Assets.xcassets'

// App icon: 1024×1024, no transparency (iOS requirement).
await sharp(svg, { density: 400 }).resize(1024, 1024).flatten({ background: BG }).png().toFile(`${assets}/AppIcon.appiconset/AppIcon-512@2x.png`)

// Launch screen: dark background with the logo in the middle.
const logo = await sharp(svg, { density: 300 }).resize(560, 560).png().toBuffer()
const splash = await sharp({ create: { width: 2732, height: 2732, channels: 3, background: BG } })
  .composite([{ input: logo, gravity: 'center' }])
  .png()
  .toBuffer()
for (const name of ['splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png']) {
  await sharp(splash).toFile(`${assets}/Splash.imageset/${name}`)
}
console.log('iOS icon and splash generated')
