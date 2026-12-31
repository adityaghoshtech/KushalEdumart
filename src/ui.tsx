import {
  useState,
  useRef,
  useEffect,
  type ReactNode,
  type ComponentProps,
} from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ChevronRight,
  ClipboardPlus,
  Search,
  X,
  MessageCircle,
  PackageOpen,
} from 'lucide-react'
import {
  type Product,
  type Category,
  type ProductVariant,
  variantText,
  inStock,
} from '../shared/schema'
import {
  add,
  categoryPath,
  matches,
  money,
  useCatalogue,
  manufacturer,
} from './services'
export function Logo() {
  const { name, logo } = useCatalogue().content
  return (
    <Link className="logo" to="/" aria-label={name}>
      <img src={logo || '/mark.svg'} alt="" />
      {name === 'Kushal Edu Mart' ? (
        <span>
          Kushal<small>EDU MART</small>
        </span>
      ) : (
        <b>{name}</b>
      )}
    </Link>
  )
}
export function Modal({
  title,
  children,
  onClose,
  drawer = false,
}: {
  title: string
  children: ReactNode
  onClose: () => void
  drawer?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      dialog.close()
      document.body.style.overflow = ''
    }
  }, [])
  return (
    <dialog
      aria-label={title}
      className={drawer ? 'drawer' : ''}
      ref={ref}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose()
      }}
    >
      <section>
        <div className="between">
          <h3>{title}</h3>
          <button
            className="icon"
            aria-label="Close"
            onClick={onClose}
            type="button"
          >
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  )
}
export function Field({
  label,
  error,
  children,
  ...props
}: ComponentProps<'input'> & { label: string; error?: string }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children || <input {...props} aria-invalid={!!error} />}
      {error && <small role="alert">{error}</small>}
    </label>
  )
}
export function Skeleton() {
  return (
    <div className="wrap section" aria-label="Loading" role="status">
      <div className="skeleton" />
      <div className="skeleton" />
    </div>
  )
}
export function Crumbs({ links, last }: { links?: string[][]; last: string }) {
  return (
    <nav aria-label="Breadcrumb" className="crumbs">
      <Link to="/">Home</Link>
      {links?.map(([url, name]) => (
        <span key={url}>
          <ChevronRight />
          {<Link to={url}>{name}</Link>}
        </span>
      ))}
      <span>
        <ChevronRight />
        {last}
      </span>
    </nav>
  )
}
export function Empty({
  title,
  children,
}: {
  title: string
  children?: ReactNode
}) {
  return (
    <div className="empty">
      <PackageOpen size={48} />
      <h2>{title}</h2>
      {children || (
        <Link to="/products" className="btn">
          Browse Products <ArrowRight />
        </Link>
      )}
    </div>
  )
}
export function SearchBox({
  initial = '',
  onSearch,
}: {
  initial?: string
  onSearch?: (q: string) => void
}) {
  const d = useCatalogue(),
    [q, set] = useState(initial),
    [show, open] = useState(false),
    nav = useNavigate()
  useEffect(() => set(initial), [initial])
  const found = q.trim()
    ? d.products.filter((p) => matches(d, p, q)).slice(0, 5)
    : []
  return (
    <form
      className="search"
      role="search"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) open(false)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') open(false)
      }}
      onSubmit={(e) => {
        e.preventDefault()
        open(false)
        if (onSearch) onSearch(q.trim())
        else {
          nav('/search?q=' + encodeURIComponent(q.trim()))
          set('')
        }
      }}
    >
      <button aria-label="Search">
        <Search size={19} />
      </button>
      <input
        type="search"
        value={q}
        aria-label="Search products"
        placeholder="Search products, brands..."
        maxLength={100}
        onFocus={() => open(true)}
        onChange={(e) => {
          set(e.target.value)
          open(true)
        }}
      />
      {show && q.trim() && (
        <div className="popover">
          {found.map((p) => (
            <Link
              key={p.id}
              to={
                '/product/' +
                p.slug +
                '?sku=' +
                encodeURIComponent(
                  p.variants.find((v) => matches(d, p, q, v))?.sku || '',
                )
              }
              onClick={() => {
                open(false)
                set('')
              }}
            >
              <img src={p.images[0]} alt="" />
              {p.name}
            </Link>
          ))}
          <button>
            {found.length
              ? 'View all results'
              : 'No matches · Try another search'}
            <ArrowRight />
          </button>
        </div>
      )}
    </form>
  )
}
export function CategoryCard({ c }: { c: Category }) {
  const d = useCatalogue()
  return (
    <Link className="category" to={categoryPath(d, c)}>
      <img loading="lazy" src={c.image} alt="" />
      <strong>
        {c.name}
        <ChevronRight size={16} />
      </strong>
    </Link>
  )
}
export function Card({
  p,
  v = p.variants[0],
}: {
  p: Product
  v?: ProductVariant
}) {
  const d = useCatalogue(),
    url =
      '/product/' +
      p.slug +
      (v !== p.variants[0] ? '?sku=' + encodeURIComponent(v.sku) : '')
  return (
    <article className="card">
      <Link to={url}>
        <div className="cardImg">
          <img src={p.images[0]} alt={p.name} loading="lazy" />
        </div>
        <small>
          {manufacturer(d, p)} ·{' '}
          {d.categories.find((c) => c.id === p.category)?.name}
        </small>
        <h3>{p.name}</h3>
      </Link>
      <p>
        {variantText(v)}
        {p.variants.length > 1 ? ' · ' + p.variants.length + ' options' : ''}
      </p>
      <div className="price">
        MRP <b>{money(v.mrp)}</b>
        {!inStock(v) && <small>Out of stock</small>}
      </div>
      <div className="row">
        <Link to={url} className="btn pale">
          View Product
        </Link>
        <button
          className="btn"
          aria-label={'Add ' + p.name + ' to inquiry list'}
          title={'Add ' + variantText(v) + ' to Inquiry List'}
          onClick={() => add(p, v)}
        >
          <ClipboardPlus size={19} />
        </button>
      </div>
    </article>
  )
}
export function WhatsApp({
  reference = '',
  phone,
  children,
}: {
  reference?: string
  phone?: string
  children?: ReactNode
}) {
  const { content } = useCatalogue(),
    n = (phone || content.whatsapp).replace(/\D/g, '')
  if (!n) return <span className="muted">WhatsApp number pending</span>
  return (
    <a
      className="row"
      target="_blank"
      rel="noreferrer"
      href={
        'https://wa.me/' +
        (n.length === 10 ? '91' : '') +
        n +
        '?text=' +
        encodeURIComponent(
          'Hello, I’d like to discuss ' +
            (reference ? 'inquiry ' + reference : 'a bulk quote') +
            '.',
        )
      }
    >
      <MessageCircle size={19} />
      {children || 'Chat on WhatsApp'}
    </a>
  )
}
export function Pagination({
  page,
  total,
  set,
}: {
  page: number
  total: number
  set: (i: number) => void
}) {
  return total > 1 ? (
    <div className="row pages">
      <button
        className="btn line"
        disabled={page === 1}
        onClick={() => set(page - 1)}
      >
        Previous
      </button>
      {page} / {total}
      <button
        className="btn line"
        disabled={page === total}
        onClick={() => set(page + 1)}
      >
        Next
      </button>
    </div>
  ) : null
}
