import { useState, type ReactNode } from 'react'
import Papa from 'papaparse'
import { save, useApp } from '../services'
import { Pagination, Field } from '../ui'
export const useDB = () => useApp((s) => s.db!)
export function Save({ label = 'Save changes' }: { label?: string }) {
  const busy = useApp((s) => s.busy)
  return (
    <button className="btn" disabled={busy}>
      {busy ? 'Saving…' : label}
    </button>
  )
}
export function Table({
  cols,
  rows,
  size = 12,
}: {
  cols: string[]
  rows: ReactNode[][]
  size?: number
}) {
  const [n, set] = useState(1),
    total = Math.ceil(rows.length / size),
    page = Math.min(n, total) || 1
  return (
    <>
      {rows.length ? (
        <>
          <div className="tableBox" tabIndex={0}>
            <table>
              <thead>
                <tr>
                  {cols.map((c, i) => (
                    <th key={i}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.slice((page - 1) * size, page * size).map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) => (
                      <td key={j}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} total={total} set={set} />
        </>
      ) : (
        <p className="muted">No matching records.</p>
      )}
    </>
  )
}
export function csv(name: string, rows: object[]) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(
    new Blob([Papa.unparse(rows, { escapeFormulae: true })], {
      type: 'text/csv',
    }),
  )
  link.download = name + '.csv'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 2000)
}
export function Upload({ done }: { done?: (url: string) => void }) {
  const busy = useApp((s) => s.busy)
  return (
    <Field
      label="Upload photo (up to 5 MB)"
      disabled={busy}
      type="file"
      accept="image/jpeg,image/webp,image/png"
      onChange={async (e) => {
        const input = e.target,
          file = input.files?.[0]
        if (!file) return
        const data = new FormData()
        data.set('image', file)
        input.value = ''
        if (await save('media', [data])) done?.(useApp.getState().db!.media[0])
      }}
    />
  )
}
export const title = (v: string) =>
  v.replace(/([A-Z])/g, ' $1').replace(/^./, (x) => x.toUpperCase())
export type RecordValues = Record<string, string | number | boolean>
export function Editor({
  value,
  apply,
  choices = {},
  exclude = [],
  only,
  labels = {},
}: {
  value: RecordValues
  apply: (x: RecordValues) => void
  choices?: Record<string, string[][]>
  exclude?: string[]
  only?: string[]
  labels?: Record<string, string>
}) {
  const { media } = useDB()
  return (
    <div className="fields">
      {(only || Object.keys(value))
        .filter((k) => k !== 'id' && !exclude.includes(k))
        .map((k) => {
          const item = value[k],
            label = labels[k] || title(k),
            options = choices[k],
            update = (v: string | boolean) =>
              apply({ ...value, [k]: typeof item === 'number' ? Number(v) : v })
          const photo = ['image', 'logo', 'banner', 'hero'].includes(k)
          if (typeof item === 'boolean')
            return (
              <label className="check" key={k}>
                <input
                  type="checkbox"
                  checked={item}
                  onChange={(e) => update(e.target.checked)}
                />
                {label}
              </label>
            )
          if (photo)
            return (
              <div key={k} className="wide">
                <b>{label}</b>
                <div className="thumbs row">
                  {['logo', 'banner'].includes(k) && (
                    <button type="button" onClick={() => update('')}>
                      None
                    </button>
                  )}
                  {media.map((src, i) => (
                    <button
                      key={src}
                      type="button"
                      className={item === src ? 'chosen' : ''}
                      onClick={() => update(src)}
                    >
                      <img src={src} alt={'Select photo ' + (i + 1)} />
                    </button>
                  ))}
                </div>
              </div>
            )
          if (options)
            return (
              <Field label={label} key={k}>
                <select value={item} onChange={(e) => update(e.target.value)}>
                  {options.map(([key, text]) => (
                    <option key={key} value={key}>
                      {text}
                    </option>
                  ))}
                </select>
              </Field>
            )
          if (
            [
              'description',
              'usage',
              'specs',
              'notes',
              'quote',
              'message',
              'why',
              'about',
              'history',
              'vision',
              'mission',
              'footer',
              'owner',
              'address',
            ].includes(k)
          )
            return (
              <Field label={label} key={k}>
                <textarea
                  value={item}
                  rows={3}
                  onChange={(e) => update(e.target.value)}
                />
              </Field>
            )
          return (
            <Field
              key={k}
              label={label}
              value={item}
              type={
                typeof item === 'number'
                  ? 'number'
                  : ['from', 'to'].includes(k)
                    ? 'date'
                    : 'text'
              }
              min={typeof item === 'number' ? 0 : undefined}
              step={k === 'mrp' ? 0.01 : undefined}
              onChange={(e) => update(e.target.value)}
            />
          )
        })}
    </div>
  )
}
export function Filter({
  q,
  set,
  children,
}: {
  q: string
  set: (s: string) => void
  children?: ReactNode
}) {
  return (
    <div className="toolbar">
      <input
        type="search"
        aria-label="Search records"
        placeholder="Search records…"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      {children}
    </div>
  )
}
