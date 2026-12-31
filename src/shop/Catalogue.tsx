import { useState } from 'react'
import { Link, useParams, useSearchParams, useLocation } from 'react-router-dom'
import { SlidersHorizontal, X } from 'lucide-react'
import { useCatalogue, manufacturer, matches, categoryPath } from '../services'
import { type Category, family, inStock } from '../../shared/schema'
import { Modal, Card, SearchBox, Crumbs, Empty, Pagination } from '../ui'
export default function Catalogue() {
  const d = useCatalogue(),
    path = useParams()['*'],
    search = useLocation().pathname === '/search',
    [params, setParams] = useSearchParams(),
    [drawer, show] = useState(false)
  const get = (k: string) => params.get(k) || ''
  const active = d.categories.find((c) => c.slug === path?.split('/').at(-1))
  if (
    path &&
    (!active || categoryPath(d, active) !== '/products/category/' + path)
  )
    return <Empty title="Category unavailable" />
  const ancestors = family(d.categories, active?.id || '')
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    next.delete('page')
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { preventScrollReset: true })
  }
  const scoped = d.products.filter(
    (p) => !active || family(d.categories, p.category).includes(active),
  )
  const facets = new Map<string, Set<string>>()
  function insert(key: string, value: string) {
    if (!value) return
    if (!facets.has(key)) facets.set(key, new Set())
    facets.get(key)!.add(value)
  }
  for (const p of scoped) {
    insert('Manufacturer', manufacturer(d, p) || '')
    insert(
      'Product type',
      d.categories.find((c) => c.id === p.category)?.name || '',
    )
    insert('Material', p.material)
    for (const v of p.variants)
      for (const a of v.attributes) insert(a.name, a.value)
  }
  const tests = [...params].filter(([k]) => !['q', 'page', 'sort'].includes(k))
  const rows = scoped.flatMap((p) => {
    const options = p.variants.filter(
      (v) =>
        matches(d, p, get('q'), v) &&
        tests.every(([k, x]) => {
          switch (k) {
            case 'Manufacturer':
              return manufacturer(d, p) === x
            case 'Product type':
              return d.categories.find((c) => c.id === p.category)?.name === x
            case 'Material':
              return p.material === x
            case 'Availability':
              return inStock(v) === (x === 'In stock')
            case 'Minimum':
              return v.mrp >= Number(x)
            case 'Maximum':
              return v.mrp <= Number(x)
            default:
              return v.attributes.some((a) => a.name === k && a.value === x)
          }
        }),
    )
    if (['high', 'low'].includes(get('sort')))
      options.sort((a, b) => (a.mrp - b.mrp) * (get('sort') === 'low' ? 1 : -1))
    return options.length ? [{ p, v: options[0] }] : []
  })
  rows.sort((a, b) =>
    get('sort') === 'az'
      ? a.p.name.localeCompare(b.p.name)
      : get('sort') === 'low'
        ? a.v.mrp - b.v.mrp
        : get('sort') === 'high'
          ? b.v.mrp - a.v.mrp
          : 0,
  )
  const total = Math.ceil(rows.length / 12),
    page = Math.max(1, Math.min(total, Math.floor(Number(get('page')) || 1)))
  const title = active?.name || (search ? 'Search results' : 'All Products')
  const query = new URLSearchParams(params)
  query.delete('page')
  for (const [k] of tests) if (k !== 'Manufacturer') query.delete(k)
  const categoryLink = (c: Category) => (
    <Link
      key={c.id}
      className={c === active ? 'chosen' : ''}
      to={categoryPath(d, c) + (query.size ? '?' + query : '')}
    >
      {c.name}
    </Link>
  )
  const filters = (
    <div className="facets">
      <div className="between">
        <h3>Filters</h3>
        <Link className="textlink" to="/products">
          Clear all
        </Link>
      </div>
      <details open>
        <summary>Categories</summary>
        <div className="catlinks">
          <Link to={'/products?' + query} className={!active ? 'chosen' : ''}>
            All Products
          </Link>
          {d.categories.filter((c) => !c.parent).map(categoryLink)}
          {active && (
            <div>
              <b>Subcategories</b>
              {d.categories
                .filter(
                  (c) =>
                    c.parent === active.id ||
                    (c.parent === active.parent && c.parent),
                )
                .map(categoryLink)}
            </div>
          )}
        </div>
      </details>
      {[
        ...facets.entries(),
        ['Availability', new Set(['In stock', 'Out of stock'])] as const,
      ].map(([k, opts], i) => (
        <details
          key={k}
          open={i === 0 || !!get(k) || k === 'Size' || k === 'Brush size'}
        >
          <summary>{k}</summary>
          {[...opts].map((v) => (
            <label key={v}>
              <input
                type="checkbox"
                checked={get(k) === v}
                onChange={(e) => update(k, e.target.checked ? v : '')}
              />
              {v}
            </label>
          ))}
        </details>
      ))}
      <details open>
        <summary>MRP range (₹)</summary>
        <div className="row">
          {['Minimum', 'Maximum'].map((k) => (
            <input
              type="number"
              aria-label={k}
              min="0"
              key={k}
              placeholder={k}
              value={get(k)}
              onChange={(e) => update(k, e.target.value)}
            />
          ))}
        </div>
      </details>
    </div>
  )
  return (
    <div className="wrap page">
      <Crumbs
        links={
          active
            ? [
                ['/products', 'Products'],
                ...ancestors
                  .slice(0, -1)
                  .map((c) => [categoryPath(d, c), c.name]),
              ]
            : []
        }
        last={title}
      />
      <div className="catalog">
        <aside>{filters}</aside>
        <div>
          <div className="between heading">
            <h1>
              {title} <small>({rows.length})</small>
            </h1>
          </div>
          <div className="tools">
            <SearchBox initial={get('q')} onSearch={(q) => update('q', q)} />
            <button
              className="btn line filterButton"
              onClick={() => show(true)}
            >
              <SlidersHorizontal size={18} /> Filters
            </button>
            <select
              aria-label="Sort products"
              value={get('sort')}
              onChange={(e) => update('sort', e.target.value)}
            >
              <option value="">Sort by relevance</option>
              <option value="low">MRP · Low to high</option>
              <option value="high">MRP · High to low</option>
              <option value="az">Name · A to Z</option>
            </select>
          </div>
          <div className="actions chips">
            {[...tests, ...(get('q') ? [['q', get('q')]] : [])].map(
              ([k, v]) => (
                <button key={k} onClick={() => update(k, '')}>
                  {k === 'q' ? 'Search' : k} · {v} <X size={15} />
                </button>
              ),
            )}
          </div>
          {rows.length ? (
            <div className="grid">
              {rows.slice((page - 1) * 12, page * 12).map(({ p, v }) => (
                <Card p={p} v={v} key={p.id} />
              ))}
            </div>
          ) : (
            <Empty title="No matching products">
              <p>Try a shorter name, a product code or a different size.</p>
              <button className="btn" onClick={() => setParams({})}>
                Clear all filters
              </button>
              <p>
                <Link to="/products">Explore all products →</Link>
              </p>
            </Empty>
          )}
          <Pagination
            page={page}
            total={total}
            set={(p) => {
              update('page', String(p))
              window.scrollTo(0, 0)
            }}
          />
        </div>
      </div>
      {drawer && (
        <Modal drawer title="Browse products" onClose={() => show(false)}>
          {filters}
          <button className="btn stick" onClick={() => show(false)}>
            Show {rows.length} products
          </button>
        </Modal>
      )}
    </div>
  )
}
