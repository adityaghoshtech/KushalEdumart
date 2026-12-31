import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useState } from 'react'
import { ArrowRight, Trash2, CircleCheckBig } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  contact,
  request,
  variantText,
  type InquiryItem,
} from '../../shared/schema'
import { Crumbs, Empty, Field, WhatsApp } from '../ui'
import {
  change,
  describe,
  findVariant,
  gateway,
  money,
  useApp,
  useCatalogue,
  useList,
  notify,
} from '../services'
import { Stepper } from './Detail'
import { Contacts } from './Layout'
export function List() {
  const d = useCatalogue(),
    items = useList((s) => s.items)
  return (
    <div className="wrap page">
      <Crumbs last="Inquiry List" />
      {items.length ? (
        <>
          <div className="between heading">
            <h1>Inquiry List ({items.length})</h1>
            <Link className="textlink" to="/products">
              + Add More Products
            </Link>
          </div>
          {items.map(({ sku, qty }) => {
            const found = findVariant(d, sku)
            return (
              <div className="listItem" key={sku}>
                {found ? (
                  <>
                    <img src={found.p.images[0]} alt="" />
                    <div>
                      <h3>
                        <Link
                          to={
                            '/product/' +
                            found.p.slug +
                            '?sku=' +
                            encodeURIComponent(sku)
                          }
                        >
                          {found.p.name}
                        </Link>
                      </h3>
                      <small>
                        {sku} · {variantText(found.v)}
                      </small>
                      <p>MRP {money(found.v.mrp)}</p>
                    </div>
                    <Stepper
                      min={found.p.moq}
                      qty={qty}
                      set={(v) => change(sku, v)}
                    />
                  </>
                ) : (
                  <span>Unavailable · {sku}</span>
                )}
                <button
                  className="icon"
                  aria-label={'Remove ' + sku}
                  onClick={() => {
                    change(sku, 0)
                    notify('Item removed')
                  }}
                >
                  <Trash2 size={20} />
                </button>
              </div>
            )
          })}
          <p>MRP is shown for reference. Wholesale price on inquiry.</p>
          <div className="between">
            <Link to="/products">Continue Browsing</Link>
            <Link className="btn" to="/inquiry">
              Proceed to Inquiry <ArrowRight />
            </Link>
          </div>
        </>
      ) : (
        <Empty title="Your inquiry list is empty">
          <p>
            Add products and choose quantities to request a single bulk quote.
          </p>
          <Link to="/products" className="btn">
            Browse Products
          </Link>
        </Empty>
      )}
    </div>
  )
}
export function Summary({ items }: { items: InquiryItem[] }) {
  return (
    <>
      {items.map((i) => (
        <div className="summary" key={i.sku}>
          <img src={i.image} alt="" />
          <div>
            <strong>{i.name}</strong>
            <small>
              {i.variant} · {i.sku}
            </small>
          </div>
          <b>× {i.qty}</b>
        </div>
      ))}
    </>
  )
}
const labels = {
  name: 'Full name',
  business: 'Business or shop name',
  phone: 'Phone number',
  whatsapp: 'WhatsApp if different (optional)',
  email: 'Email address',
  city: 'City',
  state: 'State',
  pin: 'PIN code',
  address: 'Business address',
  gstin: 'GSTIN (optional)',
  subject: 'Subject',
}
type Receipt = { id: string; items: InquiryItem[] }
export function InquiryForm({ general = false }: { general?: boolean }) {
  const d = useCatalogue(),
    items = useList((s) => s.items),
    demo = useApp((s) => s.demo),
    nav = useNavigate(),
    [sent, finish] = useState('')
  const summary = items.flatMap(({ sku, qty }) => {
    const pair = findVariant(d, sku)
    return pair ? [describe(pair.p, pair.v, qty)] : []
  })
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof request> & { subject?: string }>({
    resolver: general
      ? zodResolver(contact as unknown as typeof request)
      : zodResolver(request),
    defaultValues: { items },
  })
  const title = general ? 'Contact Us' : 'Request a Bulk Quote'
  const send = handleSubmit(async (values) => {
    try {
      const r = await gateway<Receipt>(general ? 'contact' : 'inquiry', values)
      useApp.setState({ db: undefined })
      if (general) {
        finish(r.id)
        return
      }
      try {
        sessionStorage.setItem('kem-receipt', JSON.stringify(r))
      } catch {}
      useList.setState({ items: [] })
      nav('/inquiry/success', { replace: true, state: r })
    } catch (e) {
      setError('root', { message: (e as Error).message })
    }
  })
  return (
    <div className="wrap page">
      <Crumbs last={title} />
      <h1 className="heading">{title}</h1>
      <div className="split formSplit">
        {general && (
          <div className="panel">
            <h2>{d.content.name}</h2>
            <Contacts />
            {!d.content.hours && <p>Business hours pending confirmation.</p>}
            <Link to="/inquiry" className="btn">
              Request Bulk Quote
            </Link>
          </div>
        )}
        {sent ? (
          <div className="panel">
            <h3>{demo ? 'Demo message saved' : 'Message received'}</h3>
            <p>Reference {sent}</p>
          </div>
        ) : (
          <form onSubmit={send} className="panel">
            <h3>{general ? 'Send a message' : 'Your details'}</h3>
            <p>Fields are required unless marked optional.</p>
            <div className="fields">
              {(Object.keys(labels) as (keyof typeof labels)[])
                .filter((k) =>
                  general
                    ? [
                        'name',
                        'business',
                        'phone',
                        'email',
                        'subject',
                      ].includes(k)
                    : k !== 'subject',
                )
                .map((k) => (
                  <Field
                    key={k}
                    label={labels[k]}
                    error={errors[k]?.message}
                    type={
                      k === 'email'
                        ? 'email'
                        : k === 'phone' || k === 'whatsapp'
                          ? 'tel'
                          : 'text'
                    }
                    {...register(k)}
                  />
                ))}
            </div>
            <Field
              label={
                general
                  ? 'Message'
                  : items.length
                    ? 'Additional requirements (optional)'
                    : 'Products and quantities required'
              }
              error={errors.message?.message}
            >
              <textarea rows={4} {...register('message')} />
            </Field>
            {demo && (
              <p className="notice">
                Demo only. Use sample contact details. No messages will be sent.
              </p>
            )}
            <label className="check">
              <input type="checkbox" {...register('consent')} />I agree to be
              contacted about my inquiry.
            </label>
            {errors.consent && <p role="alert">Please confirm your consent.</p>}
            {errors.root && <p role="alert">{errors.root.message}</p>}
            <button
              className="btn"
              disabled={
                isSubmitting || (!general && summary.length !== items.length)
              }
            >
              {isSubmitting
                ? 'Submitting…'
                : general
                  ? 'Send Message'
                  : 'Send Bulk Inquiry'}{' '}
              <ArrowRight />
            </button>
          </form>
        )}
        {!general && (
          <aside className="panel">
            <h3>Inquiry summary</h3>
            {summary.length !== items.length && (
              <p role="alert">Please remove unavailable products.</p>
            )}
            <Summary items={summary} />
            {!items.length && (
              <p>
                You can describe your needs in the form or select products from
                our catalogue.
              </p>
            )}
            <Link
              to={items.length ? '/inquiry-list' : '/products'}
              className="textlink"
            >
              {items.length ? 'Edit inquiry list' : 'Browse Products'} →
            </Link>
          </aside>
        )}
      </div>
    </div>
  )
}
export function Success() {
  const demo = useApp((s) => s.demo)
  let result: Receipt | undefined = useLocation().state
  try {
    result ??= JSON.parse(sessionStorage.getItem('kem-receipt') || 'null')
  } catch {}
  if (!result?.id || !Array.isArray(result.items))
    return <Empty title="No recent inquiry" />
  return (
    <div className="wrap section receipt">
      <div className="center">
        <CircleCheckBig className="success" />
        <h1>Your inquiry has been successfully submitted!</h1>
        <p>
          {demo
            ? 'Demo confirmation only. No request was sent to the business.'
            : 'Our team will contact you to discuss pricing and availability.'}
        </p>
        <h3>Reference · {result.id}</h3>
      </div>
      <Summary items={result.items} />
      <div className="actions">
        <WhatsApp reference={result.id} />
        <Link to="/products" className="btn">
          Continue Browsing
        </Link>
        <Link to="/">Return to Homepage</Link>
      </div>
    </div>
  )
}
