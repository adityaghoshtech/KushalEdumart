import { Link, useParams } from 'react-router-dom'
import { useState } from 'react'
import { statuses, variantText, type Notification } from '../../shared/schema'
import { save } from '../services'
import { WhatsApp, Empty } from '../ui'
import { Summary } from '../shop/Inquiry'
import { Editor, Filter, Save, Table, csv, useDB } from './common'
export const stamp = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
export function Leads({
  recent = false,
  phone,
}: {
  recent?: boolean
  phone?: string
}) {
  const d = useDB(),
    [q, set] = useState(''),
    [status, filter] = useState('')
  const rows = d.inquiries
    .filter(
      (x) =>
        (phone === undefined || x.customer.phone === phone) &&
        (!status || x.status === status) &&
        [
          x.customer.name,
          x.customer.business,
          x.customer.phone,
          x.id,
          x.assigned,
        ]
          .join(' ')
          .toLowerCase()
          .includes(q.toLowerCase()),
    )
    .slice(0, recent ? 5 : undefined)
  return (
    <>
      {!recent && (
        <Filter q={q} set={set}>
          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">All statuses</option>
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <button
            className="btn line"
            disabled={!rows.length}
            onClick={() =>
              csv(
                'inquiries',
                rows.map((x) => ({
                  reference: x.id,
                  ...x.customer,
                  date: x.date,
                  status: x.status,
                  assigned: x.assigned,
                  items: x.items.map((i) => i.sku + ' x ' + i.qty).join(', '),
                  message: x.message,
                })),
              )
            }
          >
            Export CSV
          </button>
        </Filter>
      )}
      <Table
        cols={[
          'Inquiry',
          'Business',
          'Products',
          'Status',
          'Received',
          ...(recent ? [] : ['Customer', 'Phone', 'Assigned to']),
        ]}
        rows={rows.map((x) => [
          <Link to={'/admin/inquiries/' + x.id}>{x.id}</Link>,
          x.customer.business,
          x.items.length,
          <span className="badge">{x.status}</span>,
          stamp(x.date),
          ...(recent
            ? []
            : [x.customer.name, x.customer.phone, x.assigned || 'Unassigned']),
        ])}
      />
    </>
  )
}
export function Lead() {
  const { id } = useParams(),
    x = useDB().inquiries.find((i) => i.id === id),
    [changes, set] = useState({
      status: x?.status || 'New',
      notes: x?.notes || '',
      assigned: x?.assigned || '',
      quote: x?.quote || '',
    })
  if (!x) return <Empty title="Inquiry unavailable" />
  const c = x.customer
  return (
    <div className="adminGrid">
      <div className="panel">
        <h3>
          {x.id} · {stamp(x.date)}
        </h3>
        <dl>
          {Object.entries(c).map(
            ([k, v]) =>
              v &&
              k !== 'id' && (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ),
          )}
        </dl>
        <div className="actions">
          <a className="textlink" href={'mailto:' + c.email}>
            Email customer
          </a>
          {(c.whatsapp || c.phone) && (
            <WhatsApp phone={c.whatsapp || c.phone} reference={x.id} />
          )}
        </div>
        <p>{x.message}</p>
        <Summary items={x.items} />
      </div>
      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault()
          save('inquiries', [{ ...changes, id }])
        }}
      >
        <h3>Follow-up</h3>
        <Editor
          value={changes}
          apply={(v) => set(v as typeof changes)}
          labels={{
            notes: 'Internal notes',
            quote: 'Quotation details',
            assigned: 'Assigned administrator',
          }}
          choices={{ status: statuses.map((s) => [s, s]) }}
        />
        <Save />
        <h3>Status history</h3>
        {x.history.map((s, i) => (
          <p key={i}>{s}</p>
        ))}
      </form>
    </div>
  )
}
export function useStock() {
  return useDB().products.flatMap((p) =>
    p.variants.map((v) => ({
      p,
      v,
      status:
        v.stock === 0
          ? 'Out of stock'
          : v.stock <= v.threshold
            ? 'Low stock'
            : 'In stock',
    })),
  )
}
export function Inventory() {
  const d = useDB(),
    [q, set] = useState(''),
    [status, filter] = useState(''),
    [edit, select] = useState(''),
    rows = useStock().filter(
      ({ p, v, status: s }) =>
        (!status || status === s) &&
        (p.name + v.sku + variantText(v))
          .toLowerCase()
          .includes(q.toLowerCase()),
    )
  const found = rows.find((x) => x.v.sku === edit)
  return (
    <>
      <Filter q={q} set={set}>
        <select
          aria-label="Stock status"
          value={status}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All stock</option>
          <option>In stock</option>
          <option>Low stock</option>
          <option>Out of stock</option>
        </select>
      </Filter>
      {found && (
        <form
          className="toolbar panel"
          key={edit}
          onSubmit={async (e) => {
            e.preventDefault()
            const form = new FormData(e.currentTarget)
            if (
              await save('products', [
                {
                  ...found.p,
                  variants: found.p.variants.map((v) =>
                    v === found.v
                      ? {
                          ...v,
                          stock: Number(form.get('stock')),
                          threshold: Number(form.get('threshold')),
                        }
                      : v,
                  ),
                },
              ])
            )
              select('')
          }}
        >
          <b>{edit}</b>
          <label>
            Stock
            <input
              type="number"
              min="0"
              name="stock"
              required
              defaultValue={found.v.stock}
            />
          </label>
          <label>
            Reorder threshold
            <input
              name="threshold"
              type="number"
              min="0"
              defaultValue={found.v.threshold}
              required
            />
          </label>
          <Save />
          <button type="button" onClick={() => select('')}>
            Cancel
          </button>
        </form>
      )}
      <Table
        cols={[
          'SKU',
          'Product',
          'Variant',
          'Available',
          'Reorder at',
          'Status',
          'Action',
        ]}
        rows={rows.map(({ p, v, status }) => [
          v.sku,
          p.name,
          variantText(v),
          v.stock,
          v.threshold,
          <span className={'badge ' + (status === 'In stock' ? '' : 'warn')}>
            {status}
          </span>,
          <button onClick={() => select(v.sku)}>Adjust</button>,
        ])}
      />
      <h2>Stock movement history</h2>
      <Table
        cols={['Date', 'Administrator', 'SKU · Before → After']}
        rows={d.logs
          .filter((l) => l.module === 'inventory')
          .map((l) => [new Date(l.date).toLocaleString(), l.actor, l.detail])}
      />
    </>
  )
}
export function Alerts({ onlyStock = false }: { onlyStock?: boolean }) {
  const d = useDB(),
    alerts: Notification[] = useStock()
      .filter((x) => x.status !== 'In stock')
      .map(({ p, v, status }) => ({
        title: p.name,
        detail: v.sku + ' · ' + status + ' (' + v.stock + ')',
        id: v.sku,
        href: '/admin/inventory',
      }))
  if (onlyStock) {
    const seen = new Set<string>()
    for (let i = 0; i < alerts.length; i++) {
      const alert = alerts[i]
      if (seen.has(alert.title)) {
        alerts.splice(i--, 1)
        continue
      }
      seen.add(alert.title)
      const count = alerts.filter((a) => a.title === alert.title).length
      if (count > 1)
        alert.detail =
          count + ' variants · ' + alert.detail.split(' · ')[1].split(' (')[0]
    }
  }
  if (!onlyStock)
    alerts.unshift(
      ...d.inquiries
        .filter((x) => x.status === 'New')
        .map((x) => ({
          title: 'New inquiry · ' + x.id,
          id: x.id,
          detail: x.customer.business,
          href: '/admin/inquiries/' + x.id,
        })),
    )
  return (
    <>
      {!onlyStock && (
        <p className="notice">
          Email and WhatsApp delivery are not connected. No messages have been
          sent.
        </p>
      )}
      {!alerts.length && <p>No current alerts.</p>}
      {alerts.slice(0, onlyStock ? 5 : undefined).map((x) => (
        <Link className="alertRow" key={x.id} to={x.href}>
          <strong>{x.title}</strong>
          <small>{x.detail}</small>
        </Link>
      ))}
    </>
  )
}
export function Logs() {
  const d = useDB(),
    [q, set] = useState(''),
    [module, filter] = useState('')
  return (
    <>
      <Filter q={q} set={set}>
        <select
          aria-label="Module"
          value={module}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All modules</option>
          {[...new Set(d.logs.map((l) => l.module))].map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </Filter>
      <Table
        cols={['Time', 'Module', 'Administrator', 'Action']}
        rows={d.logs
          .filter(
            (l) =>
              (!module || l.module === module) &&
              (l.actor + l.detail).toLowerCase().includes(q.toLowerCase()),
          )
          .map((l) => [
            new Date(l.date).toLocaleString(),
            l.module,
            l.actor,
            l.detail,
          ])}
      />
    </>
  )
}
