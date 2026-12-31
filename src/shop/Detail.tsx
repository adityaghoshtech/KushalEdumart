import { useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  Expand,
  ClipboardPlus,
  Minus,
  Plus,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { family, inStock, variantText, type Product } from '../../shared/schema'
import {
  useCatalogue,
  categoryPath,
  add,
  manufacturer,
  money,
} from '../services'
import { Empty, Modal, Crumbs, Card } from '../ui'
export function Stepper({
  qty,
  set,
  min = 1,
}: {
  qty: number
  set: (q: number) => void
  min?: number
}) {
  const [raw, edit] = useState<string>()
  return (
    <div className="stepper">
      <button
        aria-label="Decrease quantity"
        disabled={qty <= min}
        onClick={() => set(qty - 1)}
      >
        <Minus />
      </button>
      <input
        aria-label="Quantity"
        type="number"
        value={raw ?? qty}
        min={min}
        max={999999}
        onChange={(e) => {
          const v = e.target.value
          edit(v)
          if (e.target.validity.valid && v) set(Number(v))
        }}
        onBlur={() => edit(undefined)}
      />
      <button
        aria-label="Increase quantity"
        disabled={qty >= 999999}
        onClick={() => set(qty + 1)}
      >
        <Plus />
      </button>
    </div>
  )
}
function Gallery({ p }: { p: Product }) {
  const [index, pick] = useState(0),
    [open, set] = useState(false),
    [zoom, toggle] = useState(false),
    start = useRef(0)
  function move(n: number) {
    pick((index + p.images.length + n) % p.images.length)
  }
  const photo = (
    <img
      src={p.images[index]}
      alt={p.name + ' · view ' + (index + 1)}
      onTouchStart={(e) => (start.current = e.touches[0].clientX)}
      onTouchEnd={(e) => {
        const diff = e.changedTouches[0].clientX - start.current
        if (Math.abs(diff) > 45) move(diff > 0 ? -1 : 1)
      }}
    />
  )
  return (
    <div className="gallery">
      <button
        className="mainImg"
        aria-label="Open fullscreen gallery"
        onClick={() => set(true)}
      >
        {photo}
        <Expand />
      </button>
      <div className="row thumbs">
        {p.images.map((src, i) => (
          <button
            key={i}
            className={index === i ? 'chosen' : ''}
            onClick={() => pick(i)}
          >
            <img src={src} alt={'View ' + (i + 1)} />
          </button>
        ))}
      </div>
      {open && (
        <Modal title={p.name} onClose={() => set(false)}>
          <div className="viewer">
            <button
              aria-label="Previous image"
              className="icon"
              onClick={() => move(-1)}
            >
              <ChevronLeft />
            </button>
            <button
              aria-label="Toggle zoom"
              className={zoom ? 'zoom' : ''}
              onClick={() => toggle(!zoom)}
            >
              {photo}
            </button>
            <button
              aria-label="Next image"
              className="icon"
              onClick={() => move(1)}
            >
              <ChevronRight />
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}
export default function Detail() {
  const d = useCatalogue(),
    { slug } = useParams(),
    [params, setParams] = useSearchParams(),
    nav = useNavigate()
  const p = d.products.find((p) => p.slug === slug),
    [qty, set] = useState(p?.moq || 1),
    [range, choose] = useState('')
  if (!p) return <Empty title="Product unavailable" />
  const cats = family(d.categories, p.category),
    v = p.variants.find((x) => x.sku === params.get('sku')) || p.variants[0]
  const related = d.products
    .filter((x) => x !== p)
    .sort((a, b) => score(b) - score(a))
    .slice(0, 4)
  function score(x: Product) {
    return p!.related.includes(x.id)
      ? 2
      : Number(family(d.categories, x.category)[0] === cats[0])
  }
  const attrs = new Set(
    p.variants.flatMap((x) => x.attributes.map((a) => a.name)),
  )
  const details = [
    ['Manufacturer', manufacturer(d, p)],
    ['Material', p.material],
    ['Quality grade', p.grade],
    ['Usage', p.usage],
    ['Packaging', p.pack],
    ['Specifications', p.specs],
    ...v.attributes.map((a) => [a.name, a.value]),
  ]
  return (
    <div className="wrap page">
      <Crumbs
        links={[
          ['/products', 'Products'],
          ...cats.map((c) => [categoryPath(d, c), c.name]),
        ]}
        last={p.name}
      />
      <div className="split detail">
        <Gallery p={p} />
        <div>
          <span className="textlink">{manufacturer(d, p)}</span>
          <h1>{p.name}</h1>
          <div className="row muted">
            SKU {v.sku}
            <span className={'badge ' + (!inStock(v) ? 'warn' : '')}>
              {inStock(v) ? 'In stock' : 'Out of stock'}
            </span>
          </div>
          <div className="price">
            MRP <b>{money(v.mrp)}</b>
          </div>
          <p>Wholesale price on inquiry.</p>
          <strong>
            {attrs.size === 1 ? [...attrs][0] : 'Choose a variant'}
          </strong>
          <div className="actions options">
            {p.variants.map((a) => (
              <button
                aria-pressed={v === a}
                key={a.sku}
                onClick={() =>
                  setParams({ sku: a.sku }, { preventScrollReset: true })
                }
              >
                {variantText(a)}
              </button>
            ))}
          </div>
          <strong>Bulk quantity</strong>{' '}
          <small>
            Minimum {p.moq} {p.unit}
            {p.moq === 1 ? '' : 's'}
          </small>
          <div className="actions options">
            {[
              'Below 100',
              '100 pieces',
              '500 pieces',
              'Above 500',
              'Custom',
            ].map((x, i) => (
              <button
                key={x}
                disabled={i < 3 && p.moq > [99, 100, 500][i]}
                aria-pressed={range === x}
                onClick={() => {
                  choose(x)
                  set(Math.max(p.moq, [50, 100, 500, 501, qty][i]))
                  if (i === 4)
                    document
                      .querySelector<HTMLInputElement>('.stepper input')
                      ?.select()
                }}
              >
                {x}
              </button>
            ))}
          </div>
          <Stepper
            min={p.moq}
            qty={qty}
            set={(v) => {
              set(v)
              choose('Custom')
            }}
          />
          <div className="actions buy">
            <button className="btn" onClick={() => add(p, v, qty)}>
              <ClipboardPlus />
              Add to Inquiry List
            </button>
            <button
              className="btn gold"
              onClick={() => {
                if (add(p, v, qty)) nav('/inquiry')
              }}
            >
              Request Bulk Quote
            </button>
          </div>
        </div>
      </div>
      <div className="split section">
        <div>
          <h2>Product details</h2>
          <p>{p.description}</p>
          <Link
            className="textlink"
            to={
              '/products?Manufacturer=' +
              encodeURIComponent(manufacturer(d, p) || '')
            }
          >
            Explore {manufacturer(d, p)} →
          </Link>
        </div>
        <dl>
          {details.map(
            ([k, val], i) =>
              val && (
                <div key={i}>
                  <dt>{k}</dt>
                  <dd>{val}</dd>
                </div>
              ),
          )}
        </dl>
      </div>
      {related.length > 0 && (
        <>
          <h2 className="heading">Related products</h2>
          <div className="grid">
            {related.map((x) => (
              <Card key={x.id} p={x} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
