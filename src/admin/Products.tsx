import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Papa from 'papaparse'
import { save, money, notify, slugify } from '../services'
import { type Product, type ProductVariant, product } from '../../shared/schema'
import { Editor, Filter, Save, Table, Upload, csv, useDB } from './common'
import { Field, Empty } from '../ui'
const newVariant = (): ProductVariant => ({
  sku: '',
  mrp: 1,
  stock: 0,
  threshold: 10,
  available: true,
  attributes: [],
})
export function Products() {
  const d = useDB(),
    [q, set] = useState(''),
    [filter, status] = useState(''),
    [order, sort] = useState(''),
    [selected, select] = useState<string[]>([]),
    [price, setPrice] = useState('')
  const rows = d.products
    .filter(
      (p) =>
        (p.name + ' ' + p.variants.map((v) => v.sku).join(' '))
          .toLowerCase()
          .includes(q.toLowerCase()) &&
        (!filter ||
          (filter === 'Featured' ? p.featured : filter === visibility(p))),
    )
    .sort((a, b) =>
      order === 'Name'
        ? a.name.localeCompare(b.name)
        : order === 'MRP'
          ? a.variants[0].mrp - b.variants[0].mrp
          : 0,
    )
  function visibility(p: Product) {
    return p.archived ? 'Archived' : p.active ? 'Published' : 'Hidden'
  }
  const picked = rows.filter((p) => selected.includes(p.id))
  async function importCSV(file: File) {
    if (file.size > 1000000) return notify('Select a CSV under 1 MB.')
    const parsed = Papa.parse<{ record: string }>(await file.text(), {
      header: true,
      skipEmptyLines: true,
    })
    try {
      if (parsed.errors.length || !parsed.data.length) throw Error()
      const values = parsed.data.map((row) =>
        product.parse(JSON.parse(row.record)),
      )
      if (
        confirm(
          'Import ' +
            values.length +
            ' products? Matching IDs will be updated.',
        )
      )
        await save('products', values)
    } catch {
      notify('Use an exported CSV with a valid JSON record column.')
    }
  }
  return (
    <>
      <div className="toolbar">
        <Link to="/admin/products/new" className="btn">
          + Add product
        </Link>
        <button
          className="btn line"
          onClick={() =>
            csv(
              'products',
              (picked.length ? picked : rows).map((p) => ({
                id: p.id,
                name: p.name,
                record: JSON.stringify(p),
              })),
            )
          }
          disabled={!rows.length}
        >
          Export CSV
        </button>
        <label className="btn line file">
          Import CSV
          <input
            type="file"
            accept=".csv"
            onChange={(e) => {
              if (e.target.files?.[0]) importCSV(e.target.files[0])
              e.target.value = ''
            }}
          />
        </label>
      </div>
      <Filter q={q} set={set}>
        <select
          aria-label="Product status"
          value={filter}
          onChange={(e) => status(e.target.value)}
        >
          <option value="">All products</option>
          {['Featured', 'Published', 'Hidden', 'Archived'].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          aria-label="Sort by"
          value={order}
          onChange={(e) => sort(e.target.value)}
        >
          <option value="">Newest first</option>
          <option>Name</option>
          <option>MRP</option>
        </select>
        <label className="check">
          <input
            type="checkbox"
            checked={!!rows.length && picked.length === rows.length}
            onChange={(e) =>
              select(e.target.checked ? rows.map((p) => p.id) : [])
            }
          />
          Select all
        </label>
      </Filter>
      {picked.length > 0 && (
        <div className="toolbar">
          <span>{picked.length} selected</span>
          <input
            aria-label="New MRP"
            type="number"
            placeholder="MRP for all variants"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
          <button
            className="btn"
            disabled={!(Number(price) > 0)}
            onClick={async () => {
              if (
                confirm(
                  'Replace MRP for every variant of the selected products?',
                ) &&
                (await save(
                  'products',
                  picked.map((p) => ({
                    ...p,
                    variants: p.variants.map((v) => ({
                      ...v,
                      mrp: Number(price),
                    })),
                  })),
                ))
              )
                select([])
            }}
          >
            Update MRP
          </button>
        </div>
      )}
      <Table
        cols={[
          'Select',
          'Product',
          'Variants',
          'Base MRP',
          'Status',
          'Featured',
          'Actions',
        ]}
        rows={rows.map((p) => [
          <input
            type="checkbox"
            aria-label={'Select ' + p.name}
            checked={selected.includes(p.id)}
            onChange={(e) =>
              select(
                e.target.checked
                  ? [...selected, p.id]
                  : selected.filter((id) => id !== p.id),
              )
            }
          />,
          <Link className="row" to={'/admin/products/' + p.id + '/edit'}>
            <img width="42" src={p.images[0]} alt="" />
            {p.name}
          </Link>,
          p.variants.length,
          money(p.variants[0].mrp),
          <button
            disabled={p.archived}
            onClick={() => {
              if (!p.active || confirm('Hide this product?'))
                save('products', [{ ...p, active: !p.active }])
            }}
          >
            {visibility(p)}
          </button>,
          <input
            type="checkbox"
            aria-label={'Feature ' + p.name}
            checked={p.featured}
            onChange={() => save('products', [{ ...p, featured: !p.featured }])}
          />,
          <div className="row">
            <Link to={'/admin/products/' + p.id + '/edit'}>Edit</Link>
            <button
              onClick={() => {
                if (p.archived || confirm('Archive this product?'))
                  save('products', [{ ...p, archived: !p.archived }])
              }}
            >
              {p.archived ? 'Restore' : 'Archive'}
            </button>
            <button
              className="danger"
              onClick={() => {
                if (confirm('Delete ' + p.name + '? This cannot be undone.'))
                  save('products', [p], true)
              }}
            >
              Delete
            </button>
          </div>,
        ])}
      />
    </>
  )
}
export function ProductForm() {
  const d = useDB(),
    { id } = useParams(),
    nav = useNavigate(),
    existing = d.products.find((p) => p.id === id)
  const [p, set] = useState<Product>(
    () =>
      existing || {
        id: crypto.randomUUID(),
        name: '',
        slug: '',
        category: d.categories[0]?.id || '',
        brand: d.brands[0]?.id || '',
        active: false,
        archived: false,
        featured: false,
        material: '',
        grade: '',
        description: '',
        usage: '',
        pack: '',
        unit: 'piece',
        moq: 1,
        seo: '',
        specs: '',
        tags: '',
        images: [],
        related: [],
        variants: [newVariant()],
      },
  )
  if (id && !existing) return <Empty title="Product unavailable" />
  const { variants, related, images, ...info } = p
  function variant(i: number, v: ProductVariant) {
    set({ ...p, variants: variants.with(i, v) })
  }
  return (
    <form
      className="productForm"
      onSubmit={async (e) => {
        e.preventDefault()
        const parsed = product.safeParse(p)
        if (!parsed.success)
          return notify(
            parsed.error.issues[0].path.join(' · ') +
              ' — ' +
              parsed.error.issues[0].message,
          )
        if (await save('products', [p])) nav('/admin/products')
      }}
    >
      <div className="panel">
        <h3>Product information</h3>
        <Editor
          value={info}
          only={[
            'name',
            'slug',
            'brand',
            'category',
            'material',
            'grade',
            'unit',
            'moq',
            'pack',
            'tags',
            'description',
            'usage',
            'specs',
            'seo',
            'active',
            'featured',
            'archived',
          ]}
          apply={(v) =>
            set({
              ...p,
              ...v,
              ...(p.name !== v.name && slugify(p.name) === p.slug
                ? { slug: slugify(String(v.name)) }
                : {}),
            })
          }
          labels={{
            active: 'Published',
            brand: 'Manufacturer',
            specs: 'Specifications',
            seo: 'SEO description',
            moq: 'Minimum order',
            pack: 'Packaging',
          }}
          choices={{
            brand: d.brands.map((b) => [b.id, b.name]),
            category: d.categories.map((c) => [
              c.id,
              (d.categories.find((x) => x.id === c.parent)?.name || 'Main') +
                ' / ' +
                c.name,
            ]),
          }}
        />
        <details>
          <summary>Related products</summary>
          {d.products
            .filter((x) => x.id !== p.id)
            .map((x) => (
              <label className="check" key={x.id}>
                <input
                  type="checkbox"
                  checked={related.includes(x.id)}
                  onChange={(e) =>
                    set({
                      ...p,
                      related: e.target.checked
                        ? [...related, x.id]
                        : related.filter((k) => k !== x.id),
                    })
                  }
                />
                {x.name}
              </label>
            ))}
        </details>
      </div>
      <div className="panel">
        <h3>Product photography</h3>
        <p>Select up to 12 images. Your first selection is the cover.</p>
        <div className="thumbs row">
          {[...new Set([...images, ...d.media])].map((url, i) => (
            <button
              key={url}
              type="button"
              className={images.includes(url) ? 'chosen' : ''}
              onClick={() => {
                if (images.includes(url)) {
                  if (confirm('Remove image from this product?'))
                    set({ ...p, images: images.filter((x) => x !== url) })
                } else set({ ...p, images: [...images, url] })
              }}
            >
              <img src={url} alt={'Product photo ' + (i + 1)} />
              {images.indexOf(url) + 1 || '+'}
            </button>
          ))}
        </div>
        <Upload done={(url) => set({ ...p, images: [...images, url] })} />
      </div>
      <h2>Variants ({variants.length})</h2>
      {variants.map(({ attributes, ...v }, i) => (
        <div key={i} className="panel">
          <div className="between">
            <h3>Variant {i + 1}</h3>
            {variants.length > 1 && (
              <button
                className="danger"
                type="button"
                onClick={() => {
                  if (confirm('Remove this variant?'))
                    set({ ...p, variants: variants.filter((_, j) => j !== i) })
                }}
              >
                Remove variant
              </button>
            )}
          </div>
          <Editor
            value={v}
            labels={{
              sku: 'SKU',
              mrp: 'MRP (₹)',
              threshold: 'Reorder threshold',
            }}
            apply={(change) => variant(i, { ...v, ...change, attributes })}
          />
          {attributes.map((a, j) => (
            <div className="attribute" key={j}>
              <Field
                label="Attribute"
                placeholder="Size, colour…"
                value={a.name}
                onChange={(e) =>
                  variant(i, {
                    ...v,
                    attributes: attributes.with(j, {
                      ...a,
                      name: e.target.value,
                    }),
                  })
                }
              />
              <Field
                label="Value"
                value={a.value}
                onChange={(e) =>
                  variant(i, {
                    ...v,
                    attributes: attributes.with(j, {
                      ...a,
                      value: e.target.value,
                    }),
                  })
                }
              />
              <button
                type="button"
                onClick={() =>
                  variant(i, {
                    ...v,
                    attributes: attributes.filter((_, k) => k !== j),
                  })
                }
              >
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            className="textlink"
            onClick={() =>
              variant(i, {
                ...v,
                attributes: [...attributes, { name: '', value: '' }],
              })
            }
          >
            + Add attribute
          </button>
        </div>
      ))}
      <div className="toolbar stickySave">
        <Save label="Save product" />
        <button
          type="button"
          className="btn line"
          onClick={() => set({ ...p, variants: [...variants, newVariant()] })}
        >
          + Add variant
        </button>
        <Link to="/admin/products">Cancel</Link>
      </div>
    </form>
  )
}
