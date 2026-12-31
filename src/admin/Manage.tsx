import { useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { family, type Category } from '../../shared/schema'
import { save, slugify } from '../services'
import {
  Editor,
  Filter,
  Save,
  Table,
  Upload,
  useDB,
  type RecordValues,
} from './common'
import { Leads } from './Leads'
const types = {
  categories: 'category',
  brands: 'manufacturer',
  offers: 'offer',
  testimonials: 'testimonial',
  customers: 'customer',
}
type Group = keyof typeof types
export function Manage({ group }: { group: Group }) {
  const d = useDB(),
    [q, set] = useState(''),
    [draft, edit] = useState<RecordValues>(),
    [history, show] = useState('')
  const create = () => {
    const base = {
        id: crypto.randomUUID(),
        name: '',
        active: true,
        description: '',
      },
      today = new Date().toISOString().slice(0, 10)
    const models = {
      categories: {
        ...base,
        slug: '',
        image: d.media[0] || '',
        parent: '',
        order: d.categories.length,
        highlight: false,
      },
      brands: { ...base, logo: '', website: '' },
      testimonials: { ...base, business: '', rating: 0, active: false },
      offers: {
        ...base,
        target: '',
        banner: '',
        kind: 'Campaign',
        value: 0,
        from: today,
        to: today,
      },
      customers: {
        id: base.id,
        name: '',
        business: '',
        phone: '',
        email: '',
        whatsapp: '',
        city: '',
        state: '',
        pin: '',
        address: '',
        gstin: '',
      },
    }
    edit(models[group])
  }
  const rows: RecordValues[] = d[group].filter((x) =>
    JSON.stringify(x).toLowerCase().includes(q.toLowerCase()),
  )
  const choices = {
    parent: [
      ['', 'No parent'],
      ...d.categories
        .filter(
          (x) => !family(d.categories, x.id).some((c) => c.id === draft?.id),
        )
        .map((x) => [x.id, x.name]),
    ],
    kind: ['Campaign', 'Percentage', 'Fixed amount'].map((k) => [k, k]),
    target: [
      ['', 'All products'],
      ...[...d.categories, ...d.products].map((x) => [x.id, x.name]),
    ],
  }
  function actions(x: RecordValues) {
    return (
      <div className="row">
        <button
          onClick={() => {
            edit(x)
            show('')
            window.scrollTo(0, 0)
          }}
        >
          Edit
        </button>
        {group === 'customers' ? (
          <button
            onClick={() => {
              show(String(x.id))
              edit(undefined)
              window.scrollTo(0, 0)
            }}
          >
            History
          </button>
        ) : (
          <button
            onClick={() => {
              if (!x.active || confirm('Hide ' + x.name + '?'))
                save(group, [{ ...x, active: !x.active }])
            }}
          >
            {x.active ? 'Hide' : 'Publish'}
          </button>
        )}
        <button
          className="danger"
          onClick={() => {
            if (confirm('Delete ' + x.name + '?')) save(group, [x], true)
          }}
        >
          Delete
        </button>
      </div>
    )
  }
  function tree(parent = ''): ReactNode {
    return d.categories
      .filter((x) => x.parent === parent)
      .sort((a, b) => a.order - b.order)
      .map((c) => (
        <div className="tree" key={c.id}>
          <div className="between">
            <div className="row">
              <img width={44} src={c.image} alt="" />
              <b>{c.name}</b>
              <small>{c.active ? '' : 'Hidden'}</small>
            </div>
            {actions(c)}
          </div>
          {tree(c.id)}
        </div>
      ))
  }
  const customer = d.customers.find((x) => x.id === history)
  return (
    <>
      <Filter q={q} set={set}>
        <button className="btn" onClick={create}>
          + Add {types[group]}
        </button>
      </Filter>
      {group === 'testimonials' && (
        <p>
          Publish only approved feedback with permission from the customer. Use
          0 for an unrated review.
        </p>
      )}
      {customer && (
        <section className="panel">
          <div className="between">
            <h3>{customer.business} · Previous inquiries</h3>
            <button onClick={() => show('')}>Close</button>
          </div>
          {customer.phone ? (
            <Leads phone={customer.phone} />
          ) : (
            d.inquiries
              .filter((i) => i.customer.email === customer.email)
              .map((i) => (
                <p key={i.id}>
                  <Link to={'/admin/inquiries/' + i.id}>
                    {i.id} · {i.status}
                  </Link>
                </p>
              ))
          )}
        </section>
      )}
      {draft && (
        <form
          className="panel"
          onSubmit={async (e) => {
            e.preventDefault()
            if (await save(group, [draft])) edit(undefined)
          }}
        >
          <Editor
            value={draft}
            labels={{
              active: 'Published',
              highlight: 'Show on homepage',
              whatsapp: 'WhatsApp',
              gstin: 'GSTIN',
              pin: 'PIN code',
            }}
            choices={choices}
            apply={(v) =>
              edit({
                ...v,
                ...(draft.slug === slugify(String(draft.name)) &&
                draft.name !== v.name
                  ? { slug: slugify(String(v.name)) }
                  : {}),
              })
            }
          />
          <div className="actions">
            <Save />
            <button type="button" onClick={() => edit(undefined)}>
              Cancel
            </button>
          </div>
        </form>
      )}
      {group === 'categories' && !q ? (
        <section className="panel">{tree()}</section>
      ) : (
        <Table
          cols={[
            'Name',
            group === 'customers' ? 'Business' : 'Visibility',
            group === 'brands' ? 'Products' : 'Details',
            'Actions',
          ]}
          rows={rows.map((x) => [
            x.name,
            group === 'customers'
              ? x.business
              : x.active
                ? 'Published'
                : 'Hidden',
            group === 'brands' ? (
              <Link
                to={
                  '/products?Manufacturer=' + encodeURIComponent(String(x.name))
                }
              >
                {d.products.filter((p) => p.brand === x.id).length} products
              </Link>
            ) : (
              String(x.phone || x.description || x.slug || '').slice(0, 45)
            ),
            actions(x),
          ])}
        />
      )}
    </>
  )
}
export function Media() {
  const d = useDB()
  return (
    <>
      <Upload />
      <div className="media">
        {d.media.map((url, i) => (
          <div key={url} className="panel">
            <a href={url} target="_blank" rel="noreferrer">
              <img src={url} alt={'Media ' + (i + 1)} />
            </a>
            <button
              className="danger"
              onClick={() => {
                if (confirm('Remove from the media library?'))
                  save('media', [url], true)
              }}
            >
              Remove
            </button>
          </div>
        ))}
      </div>
    </>
  )
}
export function Content({ settings = false }: { settings?: boolean }) {
  const d = useDB(),
    [value, set] = useState(d.content)
  const settingsKeys = [
      'name',
      'logo',
      'emailAlerts',
      'whatsappAlerts',
      'instagram',
      'facebook',
      'linkedin',
      'seo',
    ],
    contacts = ['email', 'phone', 'whatsapp', 'address', 'hours']
  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault()
        save('content', [value])
      }}
    >
      {!settings && (
        <div className="toolbar">
          <Link to="/admin/categories" className="btn line">
            Homepage categories
          </Link>
          <Link className="btn line" to="/admin/products">
            Featured products
          </Link>
        </div>
      )}
      <Editor
        value={value}
        only={
          settings
            ? [...settingsKeys, ...contacts]
            : Object.keys(value).filter((k) => !settingsKeys.includes(k))
        }
        apply={(v) => set(v as typeof value)}
        labels={{
          line1: 'Headline',
          line2: 'Highlighted headline',
          hero: 'Hero photography',
          why: 'Why choose us',
          statement: 'Brand statement',
          about: 'Company profile',
          owner: 'Owner profile',
          whatsapp: 'WhatsApp (digits with country code)',
          seo: 'SEO description',
          hours: 'Business hours',
        }}
      />
      {settings && (
        <p>
          Delivery preferences are saved here. Messaging services require
          backend integration.
        </p>
      )}
      <Save />
    </form>
  )
}
