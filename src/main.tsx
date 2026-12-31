import { createRoot } from 'react-dom/client'
import { useEffect, Suspense, lazy, Component, type ReactNode } from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import '@fontsource-variable/inter'
import '@fontsource-variable/manrope'
import './style.css'
import { refresh, useApp } from './services'
import Layout from './shop/Layout'
import Home from './shop/Home'
import { Skeleton, Empty } from './ui'
const Catalogue = lazy(() => import('./shop/Catalogue')),
  Detail = lazy(() => import('./shop/Detail')),
  Page = lazy(() => import('./shop/Pages')),
  Admin = lazy(() => import('./admin/Admin'))
const inquiry = () => import('./shop/Inquiry')
const List = lazy(() => inquiry().then((m) => ({ default: m.List }))),
  Form = lazy(() => inquiry().then((m) => ({ default: m.InquiryForm }))),
  Success = lazy(() => inquiry().then((m) => ({ default: m.Success })))
const pages = {
  about: 'About Us',
  categories: 'Categories',
  brands: 'Manufacturers',
  offers: 'Offers',
  terms: 'Terms & Conditions',
  'privacy-policy': 'Privacy Policy',
}
class Boundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <div className="empty">
        <h2>Something went wrong</h2>
        <button className="btn" onClick={() => location.reload()}>
          Reload page
        </button>
      </div>
    ) : (
      this.props.children
    )
  }
}
function App() {
  const { pathname } = useLocation(),
    { data, toast, error } = useApp()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  useEffect(() => {
    if (!data) return
    const key = pathname.split('/').at(-1)!,
      product = data.products.find((p) => p.slug === key)
    const title =
      product?.name ||
      data.categories.find((c) => c.slug === key)?.name ||
      pages[key as keyof typeof pages] ||
      key.replaceAll('-', ' ') ||
      data.content.seo
    document.title =
      title.charAt(0).toUpperCase() + title.slice(1) + ' | ' + data.content.name
  }, [pathname, data])
  if (error)
    return (
      <Empty title={error}>
        <button className="btn" onClick={refresh}>
          Retry
        </button>
      </Empty>
    )
  if (!data) return <Skeleton />
  return (
    <>
      <meta
        name="description"
        content={
          data.products.find((p) => pathname === '/product/' + p.slug)?.seo ||
          data.content.seo
        }
      />
      {pathname.startsWith('/admin') && (
        <meta name="robots" content="noindex" />
      )}
      <Suspense fallback={<Skeleton />}>
        <Routes>
          <Route path="/admin/*" element={<Admin />} />
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            {Object.entries(pages).map(([path, title]) => (
              <Route path={path} key={path} element={<Page title={title} />} />
            ))}
            {['products', 'products/category/*', 'search'].map((path) => (
              <Route path={path} key={path} element={<Catalogue />} />
            ))}
            <Route path="product/:slug" element={<Detail />} />
            <Route path="inquiry-list" element={<List />} />
            <Route path="inquiry" element={<Form />} />
            <Route path="contact" element={<Form general />} />
            <Route path="inquiry/success" element={<Success />} />
            <Route path="*" element={<Empty title="Page not found" />} />
          </Route>
        </Routes>
      </Suspense>
      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </>
  )
}
refresh()
createRoot(document.getElementById('root')!).render(
  <Boundary>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </Boundary>,
)
