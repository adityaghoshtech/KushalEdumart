import { chromium } from 'playwright'
import { strict as assert } from 'node:assert'
import fs from 'node:fs'
import sharp from 'sharp'
fs.mkdirSync('reports', { recursive: true })
const host = process.env.TEST_ORIGIN || 'http://localhost:3000'
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME ||
    (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: process.env.CI ? ['--no-sandbox'] : [],
})
const page = await browser.newPage({
  baseURL: host,
  viewport: { width: 390, height: 900 },
  reducedMotion: 'reduce',
})
const errors = []
page.setDefaultTimeout(5000)
page.on('pageerror', (err) => errors.push(err.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 160))
})
const click = (text) => page.getByText(text, { exact: true }).first().click()
const goto = async (path) => {
  await page.goto(path)
  await page.locator('main, .login').first().waitFor()
}
const shot = async (name) =>
  page.screenshot({ path: 'reports/' + name + '.png' })
try {
  const api = page.request,
    headers = { 'X-KEM': '1' }
  assert.equal((await api.get('/gateway/admin')).status(), 401)
  const info = await (await api.get('/gateway/catalogue')).json()
  assert(info.demo, 'Run these tests on an isolated demo server only.')
  assert(!info.data.inquiries && !info.data.logs)
  assert.equal(
    (await api.post('/gateway/login', { data: { sandbox: true } })).status(),
    403,
  )
  assert.equal(
    (await api.post('/gateway/inquiry', { headers, data: {} })).status(),
    400,
  )
  await goto('/')
  await click('Browse Products')
  await page.locator('.filterButton').click()
  await page
    .getByRole('dialog')
    .getByText('Canvas & Boards', { exact: true })
    .click()
  await page.waitForURL('**/products/category/canvas-boards')
  await page.locator('.filterButton').click()
  await page.getByRole('dialog').getByText('8 × 8 in', { exact: true }).click()
  await page.locator('.stick').click()
  await page.waitForURL(/Size=/)
  await click('View Product')
  await page.getByText(/SKU KEM-100-3/).waitFor()
  await click('100 pieces')
  await click('Add to Inquiry List')
  await click('12 × 16 in')
  await click('500 pieces')
  await click('Add to Inquiry List')
  await page.locator('.basket').click()
  await page.locator('.listItem').first().waitFor()
  await page.reload()
  await page.locator('.listItem').first().waitFor()
  assert.equal(await page.locator('.listItem').count(), 2)
  await click('Proceed to Inquiry')
  await click('Send Bulk Inquiry')
  await page.locator('[role=alert]').first().waitFor()
  for (const [k, v] of Object.entries({
    name: 'Example Buyer',
    business: 'Example Shop',
    email: 'buyer@example.invalid',
    phone: '9000000000',
    city: 'Pune',
    state: 'Maharashtra',
    address: 'Sample Street',
    pin: '411001',
  }))
    await page.locator('input[name=' + k + ']').fill(v)
  await page.locator('input[name=consent]').check()
  await click('Send Bulk Inquiry')
  await page.waitForURL('**/inquiry/success')
  const reference = (await page.locator('.receipt h3').innerText()).split(
    ' · ',
  )[1]
  assert.match(reference, /^KEM-/)
  assert.equal(await page.locator('.summary').count(), 2)
  await page.getByRole('searchbox').fill('KEM-100-5')
  await page.getByRole('searchbox').press('Enter')
  await page.locator('.card').first().waitFor()
  assert.equal(await page.locator('.card').count(), 1)
  await goto('/contact')
  for (const [k, v] of Object.entries({
    name: 'Example Buyer',
    business: 'Sample Shop',
    phone: '9000000000',
    email: 'buyer@example.invalid',
    subject: 'Delivery',
  }))
    await page.locator('input[name=' + k + ']').fill(v)
  await page.locator('textarea').fill('Do you deliver?')
  await page.locator('input[name=consent]').check()
  await click('Send Message')
  await click('Demo message saved')
  await goto('/admin/login')
  await shot('login')
  await click('Open demo workspace')
  await page.locator('.metrics').first().waitFor()
  await goto('/admin/inquiries')
  await click(reference)
  await page.locator('select').first().selectOption('Contacted')
  await click('Save changes')
  await page.locator('.toast').waitFor()
  const db = await (await api.get('/gateway/admin')).json()
  assert.equal(db.inquiries.find((x) => x.id === reference).status, 'Contacted')
  assert.equal(
    (
      await api.post('/gateway/admin/save', {
        headers,
        data: {
          version: db.version,
          module: 'categories',
          values: [{ id: 'c0' }],
          remove: true,
        },
      })
    ).status(),
    400,
  )
  await goto('/admin/inventory')
  await click('Adjust')
  await page.locator('input[name=stock]').fill('40')
  await click('Save changes')
  await page
    .getByText(/120 → 40/)
    .first()
    .waitFor()
  console.log(
    'Passed guest, validation, session, search, filtering, quantity, persistence, lead and stock workflows.',
  )
  const routes = [
    '/',
    '/products',
    '/product/primed-canvas-board',
    '/products/category/canvas-boards',
    '/products/category/canvas-boards/stretched-canvas',
    '/search?q=art',
    '/inquiry-list',
    '/inquiry',
    '/inquiry/success',
    '/contact',
    '/about',
    '/terms',
    '/privacy-policy',
    '/categories',
    '/brands',
    '/offers',
    ...[
      'dashboard',
      'products',
      'products/new',
      'products/p0/edit',
      'inventory',
      'inquiries',
      'inquiries/' + reference,
      'customers',
      'manufacturers',
      'categories',
      'testimonials',
      'media',
      'notifications',
      'content',
      'settings',
      'activity-logs',
      'offers',
    ].map((r) => '/admin/' + r),
  ]
  const widths = [320, 375, 390, 768, 1024, 1440, 1920]
  let count = 0
  for (const [n, route] of routes.entries()) {
    await goto(route)
    await page.evaluate(() => document.fonts.ready)
    for (const width of widths) {
      await page.setViewportSize({ width, height: width > 1000 ? 1000 : 885 })
      // Allow the responsive chart's ResizeObserver to apply the new viewport.
      if (route === '/admin/dashboard') {
        await page.evaluate(
          () =>
            new Promise((done) =>
              requestAnimationFrame(() =>
                requestAnimationFrame(() => done(true)),
              ),
            ),
        )
      }
      const overflow = await page.evaluate(() => {
        const root = document.documentElement
        return root.scrollWidth > innerWidth + 1
          ? [
              root.scrollWidth,
              ...Array.from(document.querySelectorAll('body *'))
                .filter(
                  (el) => el.getBoundingClientRect().right > innerWidth + 1,
                )
                .slice(0, 6)
                .map((e) => e.className),
            ]
          : null
      })
      if (overflow) errors.push([route, width, overflow])
      if (
        (width === 390 || width === 1440) &&
        ![3, 4, 5, 11, 12, 13, 14, 15, 19].includes(n)
      ) {
        const filename = 'reports/page-' + n + '-' + width + '.png'
        await page.screenshot({ path: filename })
      }
      count++
    }
  }
  console.log(count + ' route/viewport checks')
  for (const width of [390, 1440]) {
    const files = fs
      .readdirSync('reports')
      .filter((s) => s.startsWith('page-') && s.endsWith('-' + width + '.png'))
      .sort((a, b) => Number(a.split('-')[1]) - Number(b.split('-')[1]))
    const w = width === 390 ? 160 : 325,
      h = width === 390 ? 364 : 226,
      cols = width === 390 ? 6 : 4
    const tiles = await Promise.all(
      files.map(async (name, i) => ({
        input: await sharp('reports/' + name)
          .resize(w, h)
          .png()
          .toBuffer(),
        left: (i % cols) * w,
        top: Math.floor(i / cols) * h,
      })),
    )
    await sharp({
      create: {
        width: cols * w,
        height: h * Math.ceil(files.length / cols),
        channels: 3,
        background: '#ddd',
      },
    })
      .composite(tiles)
      .png()
      .toFile('reports/grid' + width + '.png')
  }
  assert.deepEqual(errors, [])
  console.log('All tests passed')
} catch (e) {
  await shot('failure')
  console.log(errors)
  throw e
} finally {
  await browser.close()
}
