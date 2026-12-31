import { chromium } from 'playwright'
import sharp from 'sharp'
import fs from 'node:fs'
fs.mkdirSync('reports', { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
const page = await browser.newPage()
page.on('pageerror', (e) => console.log(e.message))
for (let w of process.argv.slice(3).map(Number)) {
  await page.setViewportSize({ width: w, height: w >= 900 ? 1050 : 880 })
  await page.goto('http://localhost:3000' + process.argv[2], {
    waitUntil: 'networkidle',
  })
  await sharp(await page.screenshot())
    .resize({ width: Math.min(w, 1200) })
    .png()
    .toFile('reports/look' + w + '.png')
}
await browser.close()
