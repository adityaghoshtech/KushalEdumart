import { useState, useEffect, lazy } from 'react'
import {
  Navigate,
  Link,
  NavLink,
  useLocation,
  Routes,
  Route,
} from 'react-router-dom'
import {
  LayoutDashboard,
  Package,
  Shapes,
  Boxes,
  ClipboardList,
  Users,
  Factory,
  FileText,
  Images,
  MessageSquareQuote,
  Bell,
  Settings,
  Tag,
  History,
  LogOut,
  Menu,
  Eye,
  EyeOff,
  ExternalLink,
} from 'lucide-react'
import { gateway, useApp, notify } from '../services'
import { Logo, Skeleton, Field, Modal } from '../ui'
import type { Database } from '../../shared/schema'
import { Manage, Content, Media } from './Manage'
import { Leads, Lead, Inventory, Alerts, Logs } from './Leads'
import { ProductForm, Products } from './Products'
import './admin.css'
const Dashboard = lazy(() => import('./Dashboard'))
const modules = [
  ['dashboard', 'Dashboard', LayoutDashboard, <Dashboard />],
  ['products', 'Products', Package, <Products />],
  ['categories', 'Categories', Shapes, <Manage group="categories" />],
  ['inventory', 'Inventory', Boxes, <Inventory />],
  ['inquiries', 'Inquiries', ClipboardList, <Leads />],
  ['customers', 'Customers', Users, <Manage group="customers" />],
  ['manufacturers', 'Manufacturers', Factory, <Manage group="brands" />],
  ['offers', 'Offers', Tag, <Manage group="offers" />],
  ['content', 'Website content', FileText, <Content />],
  [
    'testimonials',
    'Testimonials',
    MessageSquareQuote,
    <Manage group="testimonials" />,
  ],
  ['media', 'Media', Images, <Media />],
  ['notifications', 'Notifications', Bell, <Alerts />],
  ['activity-logs', 'Activity logs', History, <Logs />],
  ['settings', 'Settings', Settings, <Content settings />],
] as const
function Login() {
  const demo = useApp((s) => s.demo),
    [show, toggle] = useState(false),
    [error, set] = useState(''),
    [busy, wait] = useState(false),
    [forgot, reset] = useState(false)
  async function login(data: object) {
    wait(true)
    set('')
    try {
      await gateway('login', data)
      useApp.setState({ admin: true })
    } catch (e) {
      set((e as Error).message)
    } finally {
      wait(false)
    }
  }
  return (
    <div className="login">
      <section className="panel">
        <Logo />
        <h1>{forgot ? 'Password recovery' : 'Admin sign in'}</h1>
        {forgot ? (
          <>
            <p>
              Contact your site administrator to reset your password. Automated
              recovery is unavailable.
            </p>
            <button className="textlink" onClick={() => reset(false)}>
              Back to sign in
            </button>
          </>
        ) : (
          <>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                login(Object.fromEntries(new FormData(e.currentTarget)))
              }}
            >
              <Field
                label="Email or username"
                name="username"
                autoComplete="username"
                required
              />
              <Field label="Password">
                <div className="row">
                  <input
                    type={show ? 'text' : 'password'}
                    name="password"
                    required
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="icon"
                    aria-label={show ? 'Hide password' : 'Show password'}
                    onClick={() => toggle(!show)}
                  >
                    {show ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </Field>
              {error && <p role="alert">{error}</p>}
              <div className="between">
                <button disabled={busy} className="btn">
                  {busy ? 'Signing in…' : 'Sign in'}
                </button>
                <button
                  type="button"
                  className="textlink"
                  onClick={() => reset(true)}
                >
                  Forgot password?
                </button>
              </div>
            </form>
            {demo && (
              <>
                <p className="notice">
                  Preview mode uses a private sample workspace for this browser.
                  Use the demo button without entering credentials.
                </p>
                <button
                  disabled={busy}
                  className="btn pale"
                  onClick={() => login({ sandbox: true })}
                >
                  Open demo workspace
                </button>
              </>
            )}
          </>
        )}
      </section>
    </div>
  )
}
export default function Admin() {
  const { admin, db, demo } = useApp(),
    { pathname } = useLocation(),
    [small, collapse] = useState(false),
    [open, show] = useState(false),
    [error, set] = useState('')
  useEffect(() => {
    show(false)
  }, [pathname])
  useEffect(() => {
    let alive = true
    if (admin && !db)
      gateway<Database>('admin')
        .then((db) => {
          if (alive) useApp.setState({ db })
        })
        .catch((e) => set(e.message))
    return () => {
      alive = false
    }
  }, [admin, db])
  useEffect(() => {
    if (!admin) return
    const timer = setInterval(() => {
      gateway<{ admin: boolean }>('catalogue')
        .then((r) => {
          if (!r.admin) useApp.setState({ admin: false, db: undefined })
        })
        .catch(() => {})
    }, 60000)
    return () => clearInterval(timer)
  }, [admin])
  if (!admin)
    return pathname === '/admin/login' ? (
      <Login />
    ) : (
      <Navigate replace to="/admin/login" />
    )
  if (!db)
    return error ? (
      <div className="empty">
        <p>{error}</p>
        <button onClick={() => location.reload()}>Retry</button>
      </div>
    ) : (
      <Skeleton />
    )
  const title = pathname.endsWith('/new')
    ? 'Add product'
    : pathname.endsWith('/edit')
      ? 'Edit product'
      : pathname.includes('/inquiries/')
        ? 'Inquiry details'
        : modules.find(([path]) => pathname.endsWith('/' + path))?.[1]
  const links = (
    <nav className="adminNav">
      {modules.map(([path, label, Icon]) => (
        <NavLink key={path} to={'/admin/' + path} title={label}>
          <Icon />
          <span>{label}</span>
        </NavLink>
      ))}
      <button
        onClick={async () => {
          try {
            await gateway('logout', {})
            useApp.setState({ admin: false, db: undefined })
          } catch {
            notify('Sign out failed. Please retry.')
          }
        }}
      >
        <LogOut />
        <span>Sign out</span>
      </button>
    </nav>
  )
  return (
    <div className={'admin ' + (small ? 'collapsed' : '')}>
      <aside className="side">
        <Link to="/">
          <img src="/mark.svg" width="42" alt="Home" />
          <span>Admin portal</span>
        </Link>
        {links}
      </aside>
      {open && (
        <Modal title="Admin portal" drawer onClose={() => show(false)}>
          {links}
        </Modal>
      )}
      <div>
        <header className="adminTop between">
          <div className="row">
            <button
              aria-label="Toggle sidebar"
              className="icon"
              onClick={() =>
                matchMedia('(max-width: 980px)').matches
                  ? show(true)
                  : collapse(!small)
              }
            >
              <Menu />
            </button>
            <h1>{title}</h1>
          </div>
          <div className="row">
            {demo && <span className="badge">Demo</span>}
            <Link
              to="/admin/notifications"
              className="icon"
              aria-label="Notifications"
            >
              <Bell size={20} />
            </Link>
            <Link className="icon" to="/" aria-label="Storefront">
              <ExternalLink size={20} />
            </Link>
          </div>
        </header>
        <main key={pathname}>
          <Routes>
            {modules.map(([path, , , element]) => (
              <Route key={path} path={path} element={element} />
            ))}
            <Route path="products/new" element={<ProductForm />} />
            <Route path="products/:id/edit" element={<ProductForm />} />
            <Route path="inquiries/:id" element={<Lead />} />
            <Route
              path="*"
              element={<Navigate replace to="/admin/dashboard" />}
            />
          </Routes>
        </main>
      </div>
    </div>
  )
}
