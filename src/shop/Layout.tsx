import { useState, useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  Menu,
  ClipboardList,
  ChevronDown,
  Mail,
  MapPin,
  Phone,
  ArrowRight,
} from 'lucide-react'
import { useCatalogue, useList, categoryPath } from '../services'
import { Logo, SearchBox, Modal, WhatsApp } from '../ui'
export function Contacts() {
  const c = useCatalogue().content
  return (
    <div className="contacts">
      <span>
        <Phone />
        {c.phone ? (
          <a href={'tel:' + c.phone}>{c.phone}</a>
        ) : (
          'Phone number pending'
        )}
      </span>
      <WhatsApp />
      <span>
        <Mail />
        {c.email ? (
          <a href={'mailto:' + c.email}>{c.email}</a>
        ) : (
          'Email pending'
        )}
      </span>
      <span>
        <MapPin />
        {c.address ? (
          <a
            href={'https://maps.google.com/?q=' + encodeURIComponent(c.address)}
            rel="noreferrer"
            target="_blank"
          >
            {c.address} ↗
          </a>
        ) : (
          'Business address pending'
        )}
      </span>
      {c.hours && <span>{c.hours}</span>}
      <div className="row">
        {(['instagram', 'facebook', 'linkedin'] as const).map(
          (k) =>
            c[k] && (
              <a key={k} href={c[k]} rel="noreferrer" target="_blank">
                {k}
              </a>
            ),
        )}
      </div>
    </div>
  )
}
export function ContactCTA() {
  return (
    <section className="mint">
      <div className="wrap section between">
        <div>
          <h2>Planning a bulk purchase?</h2>
          <div className="actions">
            <Link to="/contact" className="btn line">
              Contact Us
            </Link>
            <Link to="/inquiry" className="btn">
              Request Bulk Quote <ArrowRight />
            </Link>
          </div>
        </div>
        <Contacts />
      </div>
    </section>
  )
}
export default function Layout() {
  const [menu, set] = useState(''),
    d = useCatalogue(),
    { content: c } = d,
    count = useList((s) => s.items.length),
    loc = useLocation()
  const cats = d.categories.filter((x) => !x.parent)
  useEffect(() => {
    set('')
  }, [loc])
  useEffect(() => {
    function close(e: KeyboardEvent) {
      if (e.key === 'Escape') set('')
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [])
  const links = (
    <>
      <NavLink to="/">Home</NavLink>
      <button
        className={loc.pathname.startsWith('/product') ? 'active' : ''}
        aria-expanded={menu === 'products'}
        onClick={() => set(menu === 'products' ? '' : 'products')}
      >
        Products <ChevronDown size={15} />
      </button>
      <NavLink to="/categories">Categories</NavLink>
      <NavLink to="/about">About Us</NavLink>
      <NavLink to="/contact">Contact Us</NavLink>
    </>
  )
  const extra = (
    <>
      <Link to="/products">All Products</Link>
      <Link to="/brands">Manufacturers</Link>
      <Link to="/offers">Offers</Link>
    </>
  )
  const categories = cats.map((x) => (
    <Link key={x.id} to={categoryPath(d, x)}>
      {x.name}
    </Link>
  ))
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <header className="site">
        <div className="wrap top">
          <button
            aria-label="Menu"
            className="icon burger"
            onClick={() => set('mobile')}
          >
            <Menu />
          </button>
          <Logo />
          <nav>{links}</nav>
          <SearchBox initial={new URLSearchParams(loc.search).get('q') || ''} />
          <Link
            to="/inquiry-list"
            aria-label={'Inquiry List, ' + count + ' items'}
            className="basket"
            title="Inquiry List"
          >
            <ClipboardList size={26} />
            <b key={count}>{count}</b>
          </Link>
          <Link to="/inquiry" className="btn quote">
            Request a Quote
          </Link>
        </div>
        {menu === 'products' && (
          <>
            <button
              aria-label="Close menu"
              className="overlay"
              onClick={() => set('')}
            />
            <div className="mega">
              <div className="wrap">
                <div>{extra}</div>
                {cats.map((x) => (
                  <div key={x.id}>
                    <Link to={categoryPath(d, x)}>{x.name}</Link>
                    {d.categories
                      .filter((y) => y.parent === x.id)
                      .map((y) => (
                        <Link key={y.id} to={categoryPath(d, y)}>
                          {y.name}
                        </Link>
                      ))}
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
        {menu === 'mobile' && (
          <Modal title="Menu" drawer onClose={() => set('')}>
            <div className="mobileNav">
              <Link to="/">Home</Link>
              {extra}
              <Link to="/about">About Us</Link>
              <Link to="/contact">Contact Us</Link>
              <Link to="/inquiry-list">Inquiry List ({count})</Link>
              <Link to="/inquiry" className="btn">
                Request a Quote
              </Link>
              <h3>
                <Link to="/categories">Categories</Link>
              </h3>
              {categories}
            </div>
          </Modal>
        )}
      </header>
      <main id="main" key={loc.pathname}>
        <Outlet />
      </main>
      <footer>
        <div className="wrap">
          <div className="foot">
            <div>
              <Logo />
              <p>{c.footer}</p>
            </div>
            <div>
              <h3>Explore</h3>
              {extra}
              <Link to="/about">About Us</Link>
              <Link to="/contact">Contact Us</Link>
            </div>
            <div>
              <h3>Categories</h3>
              {categories.slice(0, 6)}
              <Link to="/categories">View All Categories</Link>
            </div>
            <div>
              <h3>Get in touch</h3>
              <Contacts />
            </div>
          </div>
          <div className="between legal">
            <span>
              © {new Date().getFullYear()} {c.name}
            </span>
            <Link to="/privacy-policy">Privacy Policy</Link>
            <Link to="/terms">Terms & Conditions</Link>
            <Link to="/admin/login">Admin</Link>
          </div>
        </div>
      </footer>
    </>
  )
}
