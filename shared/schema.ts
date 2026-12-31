import { z } from 'zod'
const text = z.string().trim().max(2500),
  short = text.max(120),
  required = short.min(1, 'Required'),
  id = z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/),
  slug = z
    .string()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase words with hyphens')
    .max(120)
const image = z.string().regex(/^\/(images|uploads)\/[\w-]+\.webp$/)
const url = z.union([z.literal(''), z.url({ protocol: /^https$/ }).max(500)])
const num = z.number().int().min(0).max(9999999)
const entity = { id, name: required, active: z.boolean(), description: text }
const variant = z.object({
  sku: required.regex(/^[A-Za-z0-9_.-]+$/, 'Enter a SKU without spaces'),
  mrp: z.number().positive().max(9999999),
  stock: num,
  threshold: num,
  available: z.boolean(),
  attributes: z.array(z.object({ name: required, value: required })).max(20),
})
export const product = z.object({
  ...entity,
  slug,
  category: id,
  brand: id,
  images: z.array(image).min(1).max(12),
  variants: z.array(variant).min(1).max(150),
  featured: z.boolean(),
  archived: z.boolean(),
  material: short,
  grade: short,
  usage: text,
  pack: short,
  specs: text,
  seo: short,
  tags: short,
  moq: num.min(1).max(999999),
  unit: required,
  related: z.array(id),
})
export const category = z.object({
  ...entity,
  slug,
  image,
  parent: short,
  order: num,
  highlight: z.boolean(),
})
export const brand = z.object({
  ...entity,
  logo: image.or(z.literal('')),
  website: url,
})
const phone = z
  .string()
  .trim()
  .regex(/^(\+?91[ -]?)?[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number')
export const customer = z.object({
  name: required.min(2),
  business: required,
  phone,
  email: z.email().max(160),
  whatsapp: phone.or(z.literal('')),
  city: required,
  state: required,
  pin: z.string().regex(/^[1-9]\d{5}$/, 'Use a 6-digit PIN'),
  address: text.min(4),
  gstin: z
    .string()
    .regex(/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[A-Z0-9]$/, 'Check GSTIN')
    .or(z.literal('')),
})
export const contact = customer
  .pick({ name: true, business: true, phone: true, email: true })
  .extend({ subject: required, message: text.min(4), consent: z.literal(true) })
export const line = z.object({ sku: required, qty: num.min(1).max(999999) })
export const request = customer
  .extend({
    message: text,
    consent: z.literal(true),
    items: z.array(line).max(100),
  })
  .refine((x) => x.items.length > 0 || x.message.length > 3, {
    path: ['message'],
    message: 'Describe the products and quantities you need.',
  })
export const statuses = [
  'New',
  'Contacted',
  'Under Discussion',
  'Quotation Sent',
  'Confirmed',
  'Completed',
  'Closed',
] as const
export const progress = z.object({
  status: z.enum(statuses),
  notes: text,
  quote: text,
  assigned: short,
})
export const testimonial = z.object({
  ...entity,
  business: required,
  rating: num.max(5),
})
export const offer = z
  .object({
    ...entity,
    from: z.iso.date(),
    to: z.iso.date(),
    banner: image.or(z.literal('')),
    target: short,
    kind: z.enum(['Percentage', 'Fixed amount', 'Campaign']),
    value: num,
  })
  .refine((x) => x.from <= x.to, { message: 'Check campaign dates' })
export const content = z.object({
  name: required,
  logo: image.or(z.literal('')),
  line1: required,
  line2: required,
  subtitle: required,
  hero: image,
  why: text,
  statement: text,
  about: text,
  history: text,
  owner: text,
  vision: text,
  mission: text,
  footer: text,
  seo: short,
  phone: short.regex(/^(\+?[0-9 -]{7,18})?$/),
  whatsapp: short.regex(/^(\d{10,15})?$/),
  address: text,
  hours: short,
  email: z.email().or(z.literal('')),
  instagram: url,
  facebook: url,
  linkedin: url,
  emailAlerts: z.boolean(),
  whatsappAlerts: z.boolean(),
})
export type Product = z.infer<typeof product>
export type ProductVariant = z.infer<typeof variant>
export type Inventory = Pick<ProductVariant, 'sku' | 'stock' | 'threshold'>
export type Category = z.infer<typeof category>
export type Manufacturer = z.infer<typeof brand>
export type Customer = z.infer<typeof customer>
export type InquiryItem = z.infer<typeof line> & {
  name: string
  variant: string
  image: string
  mrp: number
}
export type Inquiry = z.infer<typeof progress> & {
  id: string
  customer: Customer
  items: InquiryItem[]
  date: string
  message: string
  history: string[]
}
export type Testimonial = z.infer<typeof testimonial>
export type WebsiteContent = z.infer<typeof content>
export type Offer = z.infer<typeof offer>
export type Notification = {
  id: string
  title: string
  detail: string
  href: string
}
export interface Catalogue {
  products: Product[]
  categories: Category[]
  brands: Manufacturer[]
  testimonials: Testimonial[]
  offers: Offer[]
  content: WebsiteContent
}
export interface Database extends Catalogue {
  inquiries: Inquiry[]
  customers: (Customer & { id: string })[]
  media: string[]
  logs: { date: string; module: string; actor: string; detail: string }[]
  version: number
}
export function family(categories: Category[], key: string): Category[] {
  const result: Category[] = []
  let cat = categories.find((c) => c.id === key)
  while (cat && !result.includes(cat)) {
    result.unshift(cat)
    cat = categories.find((c) => c.id === cat!.parent)
  }
  return result
}
export const variantText = (v: ProductVariant) =>
  v.attributes.map((a) => a.value).join(' · ') || 'Standard'
export const inStock = (v: ProductVariant) => v.available && v.stock > 0
