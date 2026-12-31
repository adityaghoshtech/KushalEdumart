import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  line,
  type Database,
  type Catalogue,
  type Product,
  type Category,
  type InquiryItem,
  type ProductVariant,
  variantText,
  family,
} from '../shared/schema'
export async function gateway<T>(route: string, data?: unknown): Promise<T> {
  const file = data instanceof FormData
  const r = await fetch('/gateway/' + route, {
    method: data ? 'POST' : 'GET',
    credentials: 'same-origin',
    headers: file
      ? { 'X-KEM': '1' }
      : { 'Content-Type': 'application/json', 'X-KEM': '1' },
    body: file ? data : JSON.stringify(data),
  })
  const value = await r
    .json()
    .catch(() => ({ error: 'Connection failed. Please retry.' }))
  if (!r.ok) {
    if (r.status === 401) useApp.setState({ admin: false, db: undefined })
    throw Error(value.error || 'Unable to save. Please retry.')
  }
  return value
}
interface State {
  data: Catalogue
  admin: boolean
  demo: boolean
  db?: Database
  toast: string
  busy: boolean
  error: string
}
export const useApp = create<State>(() => ({
  data: null!,
  admin: false,
  demo: true,
  toast: '',
  busy: false,
  error: '',
}))
export async function refresh() {
  try {
    useApp.setState({
      ...(await gateway<Pick<State, 'data' | 'admin' | 'demo'>>('catalogue')),
      error: '',
    })
  } catch {
    useApp.setState({ error: 'We couldn’t load the catalogue.' })
  }
}
let timer: number
export function notify(toast: string) {
  clearTimeout(timer)
  useApp.setState({ toast })
  timer = window.setTimeout(() => useApp.setState({ toast: '' }), 3600)
}
export async function save(module: string, values: unknown[], remove = false) {
  const { db, busy } = useApp.getState()
  if (!db || busy) return false
  useApp.setState({ busy: true })
  try {
    const payload =
      values[0] instanceof FormData
        ? values[0]
        : { version: db.version, module, values, remove }
    useApp.setState({
      db: await gateway<Database>(
        payload instanceof FormData ? 'admin/media' : 'admin/save',
        payload,
      ),
    })
    await refresh()
    notify(remove ? 'Removed' : 'Changes saved')
    return true
  } catch (e) {
    notify((e as Error).message)
    return false
  } finally {
    useApp.setState({ busy: false })
  }
}
type Line = { sku: string; qty: number }
export const useList = create<{ items: Line[] }>()(
  persist(() => ({ items: [] as Line[] }), {
    name: 'kem-inquiry',
    merge: (v, base) => ({
      items:
        line
          .array()
          .max(100)
          .safeParse((v as { items?: unknown })?.items).data || base.items,
    }),
  }),
)
export function change(sku: string, qty: number) {
  const list = useList.getState().items,
    items = list.filter((i) => i.sku !== sku)
  if (qty > 0) {
    if (items.length >= 100) {
      notify('Maximum 100 variants per inquiry.')
      return false
    }
    const item = { sku, qty: Math.min(999999, Math.round(qty)) }
    useList.setState({
      items:
        items.length === list.length
          ? [...items, item]
          : list.map((x) => (x.sku === sku ? item : x)),
    })
  } else useList.setState({ items })
  return true
}
export function add(p: Product, v = p.variants[0], qty = p.moq) {
  const existing = useList.getState().items.find((i) => i.sku === v.sku)
  if (!change(v.sku, qty + (existing?.qty || 0))) return false
  notify(p.name + ' added to inquiry list')
  return true
}
export function findVariant(d: Catalogue, sku: string) {
  const p = d.products.find((p) => p.variants.some((v) => v.sku === sku)),
    v = p?.variants.find((v) => v.sku === sku)
  return p && v ? { p, v } : null
}
export function describe(
  p: Product,
  v: ProductVariant,
  qty: number,
): InquiryItem {
  return {
    sku: v.sku,
    qty,
    name: p.name,
    mrp: v.mrp,
    image: p.images[0],
    variant: variantText(v),
  }
}
export const categoryPath = (d: Catalogue, c: Category) =>
  '/products/category/' +
  family(d.categories, c.id)
    .map((n) => n.slug)
    .join('/')
export const manufacturer = (d: Catalogue, p: Product) =>
  d.brands.find((b) => b.id === p.brand)?.name
export function matches(
  d: Catalogue,
  p: Product,
  q: string,
  v?: ProductVariant,
) {
  const source = [
    p.name,
    p.specs,
    p.material,
    p.tags,
    p.grade,
    manufacturer(d, p),
    ...family(d.categories, p.category).map((c) => c.name),
    ...(v ? [v] : p.variants).map(
      (v) =>
        v.sku +
        ' ' +
        variantText(v) +
        ' ' +
        v.attributes.map((a) => a.name).join(' '),
    ),
  ]
    .join(' ')
    .toLowerCase()
  return q
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((word) => source.includes(word))
}
export const money = (price: number) =>
  '₹' + price.toLocaleString('en-IN', { maximumFractionDigits: 2 })
export function useCatalogue() {
  return useApp((s) => s.data)
}
export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
