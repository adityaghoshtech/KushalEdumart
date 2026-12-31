import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Boxes,
  Truck,
  ShieldCheck,
  FileText,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Star,
} from 'lucide-react'
import { useState, useRef } from 'react'
import { useCatalogue } from '../services'
import { Card, CategoryCard } from '../ui'
import { ContactCTA } from './Layout'
const benefits = [
  [Boxes, 'Wide Product Range', 'Across the catalogue'],
  [Truck, 'Bulk Supply', 'For retailers & institutions'],
  [ShieldCheck, 'Trusted Manufacturers', 'Quality you can count on'],
  [FileText, 'Quick Quotations', 'Simple, hassle-free process'],
] as const
export function Why() {
  const { content: c } = useCatalogue()
  return (
    <div className="wrap section split why">
      <img
        src="/images/books.webp"
        alt="Spiral notebooks and acrylic colours"
        loading="lazy"
      />
      <div>
        <h2>Why choose {c.name}?</h2>
        <p>{c.why}</p>
        <div className="checks">
          {[
            'Wide product selection',
            'Quality-focused sourcing',
            'Retailer-friendly quotes',
            'Multiple sizes and finishes',
            'Reliable business support',
            'Simpler procurement',
          ].map((t) => (
            <span key={t}>
              <CheckCircle2 />
              {t}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
function Testimonials() {
  const { testimonials: rows } = useCatalogue(),
    [i, set] = useState(0),
    t = rows[i]
  return (
    <div className="wrap section center">
      <h2>What our customers say</h2>
      {t ? (
        <>
          <blockquote>“{t.description}”</blockquote>
          <strong>
            {t.name} · {t.business}
          </strong>
          <div>
            {Array.from({ length: t.rating }, (_, n) => (
              <Star key={n} fill="#ffc928" stroke="none" />
            ))}
          </div>
          {rows.length > 1 && (
            <div className="row pages">
              <button
                className="round"
                aria-label="Previous testimonial"
                onClick={() => set((i + rows.length - 1) % rows.length)}
              >
                <ChevronLeft />
              </button>
              <button
                className="round"
                aria-label="Next testimonial"
                onClick={() => set((i + 1) % rows.length)}
              >
                <ChevronRight />
              </button>
            </div>
          )}
        </>
      ) : (
        <p>
          Verified retailer and institution feedback will appear here once
          approved.
        </p>
      )}
    </div>
  )
}
export default function Home() {
  const { content: c, categories, products } = useCatalogue(),
    rail = useRef<HTMLDivElement>(null)
  const move = (dir: number) => {
    const el = rail.current!
    el.scrollBy({
      left: dir * (el.firstElementChild!.clientWidth + 20) * 2,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    })
  }
  const list = categories.filter((x) => x.highlight),
    featured = products.filter((x) => x.featured)
  const [pos, scroll] = useState(0)
  return (
    <>
      <section className="hero">
        <img
          className="still"
          src={c.hero}
          srcSet={
            c.hero === '/images/hero.webp'
              ? '/images/mobile.webp 768w, /images/hero.webp 1536w'
              : undefined
          }
          sizes="(max-width: 720px) 100vw, 56vw"
          fetchPriority="high"
          alt="Artist brushes, blank canvas, colours and stationery"
        />
        <div className="wrap">
          <div className="intro">
            <h1>
              {c.line1}
              <br />
              <em>
                {c.line2}
                <svg viewBox="0 0 235 19" aria-hidden>
                  <path
                    fill="#FFC928"
                    d="M1 15Q76 -4 192 4L231 9 202 8 235 12 215 11 224 14Q114 3 13 18L27 14Z"
                  />
                  <path fill="#ffc928" d="M45 9Q107 -6 204 4Q119 0 45 11" />
                </svg>
              </em>
            </h1>
            <p>{c.subtitle}</p>
            <div className="actions">
              <Link to="/products" className="btn gold">
                Browse Products <ArrowRight size={20} />
              </Link>
              <Link to="/inquiry" className="btn outline">
                <FileText size={19} />
                Request Bulk Quote
              </Link>
            </div>
          </div>
        </div>
      </section>
      <section className="benefits">
        <div className="wrap">
          {benefits.map(([Icon, label, sub], i) => (
            <div key={label}>
              <Icon />
              <div>
                <strong>{label}</strong>
                <small>
                  {i
                    ? sub
                    : 'Across ' +
                      categories.filter((x) => !x.parent).length +
                      ' categories'}
                </small>
              </div>
            </div>
          ))}
        </div>
      </section>
      {list.length > 0 && (
        <section className="wrap shopby">
          <div className="between heading">
            <h2>Shop by Category</h2>
            <div className="row">
              <Link className="textlink" to="/categories">
                View All Categories <ArrowRight size={17} />
              </Link>
              {list.length > 1 && (
                <>
                  <button
                    className="round"
                    disabled={pos === 0}
                    aria-label="Previous categories"
                    onClick={() => move(-1)}
                  >
                    <ChevronLeft />
                  </button>
                  <button
                    className="round"
                    disabled={pos === 2}
                    aria-label="Next categories"
                    onClick={() => move(1)}
                  >
                    <ChevronRight />
                  </button>
                </>
              )}
            </div>
          </div>
          <div
            className="rail"
            ref={rail}
            onScroll={(e) => {
              const el = e.currentTarget
              scroll(
                el.scrollLeft <= 1
                  ? 0
                  : el.scrollWidth - el.scrollLeft - el.clientWidth <= 2
                    ? 2
                    : 1,
              )
            }}
          >
            {list.map((c) => (
              <CategoryCard key={c.id} c={c} />
            ))}
          </div>
        </section>
      )}
      <section className="soft">
        <div className="wrap section">
          <div className="between heading">
            <h2>{featured.length ? 'Featured Products' : 'Latest Products'}</h2>
            <Link className="textlink" to="/products">
              View All Products <ArrowRight size={17} />
            </Link>
          </div>
          <div className="grid">
            {(featured.length ? featured : products.slice(0, 4)).map((p) => (
              <Card p={p} key={p.id} />
            ))}
          </div>
        </div>
      </section>
      <Why />
      <section className="statement">
        <h2>{c.statement}</h2>
      </section>
      <Testimonials />
      <ContactCTA />
    </>
  )
}
