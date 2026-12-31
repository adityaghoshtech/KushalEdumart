import * as s from '../shared/schema.js'
import { z } from 'zod'
import { randomUUID } from 'node:crypto'
export class Invalid extends Error {}
function ensure(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Invalid(message)
}
export function visible(d: s.Database): s.Catalogue {
  const categories = d.categories
    .filter((c) => s.family(d.categories, c.id).every((x) => x.active))
    .sort((a, b) => a.order - b.order)
  const brands = d.brands.filter((b) => b.active)
  const products = d.products
    .filter(
      (p) =>
        p.active &&
        !p.archived &&
        categories.some((c) => c.id === p.category) &&
        brands.some((b) => b.id === p.brand),
    )
    .map((p) => ({
      ...p,
      variants: p.variants.map((v) => ({
        ...v,
        threshold: 0,
        stock: Number(s.inStock(v)),
      })),
    }))
  const today = new Date().toISOString().slice(0, 10)
  return {
    categories,
    brands,
    products,
    content: { ...d.content, emailAlerts: false, whatsappAlerts: false },
    testimonials: d.testimonials.filter((t) => t.active),
    offers: d.offers.filter(
      (o) => o.active && o.from <= today && today <= o.to,
    ),
  }
}
const now = () => new Date().toISOString()
export function submit(d: s.Database, body: unknown, contact: boolean) {
  const data = contact ? s.contact.parse(body) : s.request.parse(body)
  const { message, consent, ...info } = data
  const customer =
    'subject' in info
      ? {
          name: info.name,
          business: info.business,
          phone: info.phone,
          email: info.email,
          city: '',
          address: '',
          state: '',
          pin: '',
          whatsapp: '',
          gstin: '',
        }
      : s.customer.parse(info)
  const items: s.InquiryItem[] = []
  if ('items' in info)
    for (const { sku, qty } of info.items) {
      const p = visible(d).products.find((p) =>
        p.variants.some((v) => v.sku === sku),
      )
      ensure(
        p && qty >= p.moq,
        'Please review your list. A product or minimum quantity has changed.',
      )
      const v = p.variants.find((v) => v.sku === sku)!
      items.push({
        sku,
        qty,
        variant: s.variantText(v),
        image: p.images[0],
        mrp: v.mrp,
        name: p.name,
      })
    }
  const id = 'KEM-' + randomUUID().slice(0, 13).toUpperCase()
  if (!d.customers.some((c) => c.phone === customer.phone))
    d.customers.unshift({ ...customer, id: randomUUID() })
  d.inquiries.unshift({
    id,
    customer,
    items,
    message: 'subject' in info ? info.subject + ' — ' + message : message,
    date: now(),
    assigned: '',
    notes: '',
    status: 'New',
    history: [now() + ' · New'],
    quote: '',
  })
  return { id, items }
}
const schemas = {
  products: s.product,
  categories: s.category,
  brands: s.brand,
  testimonials: s.testimonial,
  offers: s.offer,
  customers: s.customer
    .partial({ phone: true, pin: true })
    .extend({
      id: z.string(),
      phone: z.union([s.customer.shape.phone, z.literal('')]),
      pin: z.union([s.customer.shape.pin, z.literal('')]),
    }),
}
type Resource = keyof typeof schemas
export function log(
  d: s.Database,
  module: string,
  actor: string,
  detail: string,
) {
  d.logs.unshift({ module, actor, detail, date: now() })
  d.logs = d.logs.slice(0, 500)
}
export function update(d: s.Database, input: unknown, actor: string) {
  const { module, values, remove, version } = z
    .object({
      module: z.enum([
        'products',
        'categories',
        'brands',
        'testimonials',
        'offers',
        'customers',
        'content',
        'inquiries',
        'media',
      ]),
      values: z.array(z.unknown()).min(1).max(200),
      remove: z.boolean(),
      version: z.number(),
    })
    .parse(input)
  ensure(
    d.version === version,
    'Data changed. Refresh this page before saving.',
  )
  for (const value of values) {
    if (module === 'content') {
      d.content = s.content.parse(value)
      log(d, module, actor, 'Website updated')
      continue
    }
    if (module === 'media') {
      const key = z.string().parse(value)
      ensure(remove && d.media.includes(key), 'Unknown media')
      ensure(
        !JSON.stringify({ ...d, media: [], logs: [] }).includes(
          '"' + key + '"',
        ),
        'Image is still in use.',
      )
      d.media = d.media.filter((x) => x !== key)
      log(d, module, actor, 'Removed ' + key)
      continue
    }
    const { id } = z.object({ id: z.string().min(1).max(80) }).parse(value)
    if (module === 'inquiries') {
      const lead = d.inquiries.find((x) => x.id === id)
      ensure(lead, 'Unknown inquiry')
      const change = s.progress.parse(value)
      lead.history.unshift(
        now() +
          ' · ' +
          change.status +
          ' · ' +
          actor +
          (change.assigned ? ' → ' + change.assigned : ''),
      )
      Object.assign(lead, change)
      log(d, module, actor, id + ' · ' + change.status)
      continue
    }
    const rows: { id: string }[] = d[module as Resource]
    const index = rows.findIndex((x) => x.id === id)
    if (remove) {
      ensure(index >= 0, 'Item not found')
      rows.splice(index, 1)
    } else {
      const row = schemas[module].parse(value)
      if (module === 'products' && 'variants' in row) {
        for (const v of row.variants) {
          const before = d.products[index]?.variants.find(
            (x) => x.sku === v.sku,
          )
          if (before?.stock !== v.stock)
            log(
              d,
              'inventory',
              actor,
              v.sku + ' · ' + (before?.stock ?? 0) + ' → ' + v.stock,
            )
        }
      }
      if (index < 0) rows.unshift(row)
      else rows[index] = row
    }
    log(
      d,
      module,
      actor,
      (remove ? 'Removed ' : index < 0 ? 'Created ' : 'Updated ') + id,
    )
  }
  const unique = (x: string[], name: string) =>
    ensure(new Set(x).size === x.length, name + ' must be unique')
  unique(
    d.products.map((p) => p.slug),
    'Product slugs',
  )
  unique(
    d.categories.map((c) => c.slug),
    'Category slugs',
  )
  unique(
    d.products.flatMap((p) => p.variants.map((v) => v.sku.toLowerCase())),
    'SKUs',
  )
  for (const c of d.categories)
    ensure(
      !c.parent ||
        (d.categories.some((p) => p.id === c.parent) &&
          !s.family(d.categories, c.parent).includes(c)),
      'Check the category hierarchy and reassign child categories first.',
    )
  for (const p of d.products)
    ensure(
      d.categories.some((c) => c.id === p.category) &&
        d.brands.some((b) => b.id === p.brand),
      'Reassign products before removing this category or manufacturer.',
    )
  for (const o of d.offers)
    ensure(
      !o.target ||
        [...d.products, ...d.categories].some((p) => p.id === o.target),
      'Reassign the campaign target first.',
    )
  const media = new Set(d.media)
  for (const path of [
    d.content.hero,
    d.content.logo,
    ...d.categories.map((x) => x.image),
    ...d.products.flatMap((x) => x.images),
    ...d.offers.map((x) => x.banner),
    ...d.brands.map((x) => x.logo),
  ])
    ensure(!path || media.has(path), 'Select a photo from the media library.')
  for (const p of d.products)
    p.related = p.related.filter((id) => d.products.some((x) => x.id === id))
}
