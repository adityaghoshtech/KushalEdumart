import {
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from 'recharts'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDB } from './common'
import { Alerts, Leads, useStock } from './Leads'
export default function Dashboard() {
  const d = useDB(),
    stock = useStock(),
    [days, set] = useState(7)
  const metrics = [
    ['Total products', d.products.length, 'products'],
    [
      'Active categories',
      d.categories.filter((x) => x.active).length,
      'categories',
    ],
    ['Product variants', stock.length, 'inventory'],
    [
      'New inquiries',
      d.inquiries.filter((x) => x.status === 'New').length,
      'inquiries',
    ],
    [
      'Pending quotations',
      d.inquiries.filter((x) =>
        ['New', 'Contacted', 'Under Discussion'].includes(x.status),
      ).length,
      'inquiries',
    ],
    [
      'Completed inquiries',
      d.inquiries.filter((x) => x.status === 'Completed').length,
      'inquiries',
    ],
    [
      'Low-stock products',
      new Set(stock.filter((x) => x.status === 'Low stock').map((x) => x.p.id))
        .size,
      'inventory',
    ],
    [
      'Out-of-stock products',
      d.products.filter((x) => x.variants.every((v) => !v.stock)).length,
      'inventory',
    ],
  ]
  const activity = Array.from({ length: days }, (_, i) => {
    const date = new Date(Date.now() - 86400000 * (days - i - 1))
    return {
      day: date.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
      Inquiries: d.inquiries.filter(
        (x) => new Date(x.date).toDateString() === date.toDateString(),
      ).length,
    }
  })
  return (
    <>
      <div className="toolbar">
        <Link to="/admin/products/new" className="btn">
          + Add product
        </Link>
        <Link to="/admin/inquiries" className="btn line">
          Review inquiries
        </Link>
      </div>
      <div className="metrics">
        {metrics.map(([name, count, link]) => (
          <Link to={'/admin/' + link} className="panel" key={name}>
            {name}
            <b>{count}</b>
          </Link>
        ))}
      </div>
      <div className="adminGrid">
        <div className="panel">
          <div className="between">
            <h3>Inquiry activity</h3>
            <select
              aria-label="Period"
              value={days}
              onChange={(e) => set(Number(e.target.value))}
            >
              <option value="7">7 days</option>
              <option value="30">30 days</option>
            </select>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart
              data={activity}
              margin={{ left: -24, right: 16, top: 22 }}
            >
              <CartesianGrid vertical={false} stroke="#dce5ea" />
              <XAxis dataKey="day" fontSize={12} />
              <YAxis allowDecimals={false} fontSize={12} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="Inquiries"
                stroke="#0e8c87"
                strokeWidth={3}
                fill="#28d1c5"
                fillOpacity={0.17}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="panel">
          <h3>Inventory alerts</h3>
          <Alerts onlyStock />
        </div>
      </div>
      <h2>Recent inquiries</h2>
      <Leads recent />
      <h2>Recently added</h2>
      <div className="metrics">
        {d.products.slice(0, 4).map((p) => (
          <Link
            key={p.id}
            className="panel"
            to={'/admin/products/' + p.id + '/edit'}
          >
            <img width={70} src={p.images[0]} alt="" />
            {p.name}
          </Link>
        ))}
      </div>
    </>
  )
}
