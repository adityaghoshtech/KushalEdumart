import type { Database, Category, Product, Inquiry } from '../shared/schema.js'
import { variantText } from '../shared/schema.js'
const picture = (key: string) => '/images/' + key + '.webp'
const names = [
  'Canvas & Boards',
  'Brushes',
  'Paints & Colours',
  'Art & Craft',
  'Writing Instruments',
  'Books & Notebooks',
  'School Essentials',
  'Office Supplies',
  'Food & Pantry',
]
const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-$/, '')
const categories: Category[] = names.map((name, i) => ({
  name,
  id: 'c' + i,
  slug: slugify(name),
  active: true,
  parent: '',
  description: '',
  order: i,
  image: picture('cat' + i),
  highlight: true,
}))
const brands = [
  'Kokuyo Camlin',
  'Doms',
  'Faber-Castell',
  'Fevicryl',
  'Parker',
  'Classmate',
  'Kangaro',
  'Britannia',
].map((name, i) => ({
  name,
  id: 'b' + i,
  description: '',
  active: true,
  website: '',
  logo: '',
}))
const sizes =
  '4 × 4 in|6 × 6 in|8 × 8 in|10 × 12 in|12 × 16 in|16 × 20 in|18 × 24 in'
const rows: [
  number,
  number,
  string,
  string,
  string,
  string,
  string,
  number,
  string,
][] = [
  [
    0,
    0,
    'Primed Canvas Board',
    'Primed Boards',
    'Cotton',
    'Size',
    sizes,
    60,
    'Triple-primed, fine-grain surface bonded to a rigid board for acrylic and oil painting.',
  ],
  [
    0,
    2,
    'Stretched Artist Canvas',
    'Stretched Canvas',
    'Cotton',
    'Size',
    sizes,
    115,
    'Primed cotton stretched over a sturdy wooden frame. Ready for studio or classroom use.',
  ],
  [
    0,
    0,
    'Round Canvas Board',
    'Round Boards',
    'Cotton',
    'Diameter',
    '6 in|8 in|12 in',
    95,
    'A circular surface for mandala designs and small decorative paintings.',
  ],
  [
    0,
    2,
    'Black Canvas Board',
    'Black Boards',
    'Cotton',
    'Size',
    sizes,
    90,
    'Dark primed surface for metallic pigments and bold, high-contrast artwork.',
  ],
  [
    1,
    0,
    'Artist Round Brushes',
    'Round Brushes',
    'Synthetic fibre',
    'Brush size',
    'No. 0|No. 2|No. 4|No. 6|No. 8|No. 10|No. 12',
    35,
    'Fine tapered tips provide control for outlines, small details and washes.',
  ],
  [
    1,
    1,
    'Flat Paint Brushes',
    'Flat Brushes',
    'Natural bristle',
    'Brush size',
    '½ in|1 in|1½ in|2 in',
    65,
    'Broad flat heads with wooden handles for coverage, washes and base coats.',
  ],
  [
    2,
    3,
    'Artist Acrylic Colours',
    'Acrylic Colours',
    'Acrylic',
    'Colour',
    'Crimson|Yellow|Cobalt Blue|Emerald|White|Black',
    110,
    'Fast-drying, richly pigmented acrylic paint for canvas, wood and craft surfaces.',
  ],
  [
    2,
    0,
    'Watercolour Cake Set',
    'Watercolours',
    'Watercolour',
    'Pack size',
    '12 shades|18 shades|24 shades',
    165,
    'A portable watercolour palette with a mixing lid and brush for field sketches.',
  ],
  [
    3,
    1,
    'Rainbow Craft Paper',
    'Craft Paper',
    'Paper',
    'Size',
    'A5|A4|A3',
    55,
    'Assorted paper for origami, collage and classroom displays.',
  ],
  [
    3,
    2,
    'Craft Scissors',
    'Craft Tools',
    'Stainless steel',
    'Size',
    '5 in|7 in',
    75,
    'A comfortable grip and polished steel blades for cutting paper and card.',
  ],
  [
    4,
    4,
    'Classic Ballpoint Pen',
    'Pens',
    'Metal',
    'Colour',
    'Blue|Black|Red',
    250,
    'Retractable ballpoint with smooth ink flow and a metal pocket clip.',
  ],
  [
    4,
    1,
    'Colour Pencils',
    'Pencils',
    'Wood',
    'Pack size',
    '12 shades|24 shades|36 shades',
    95,
    'Smooth, blendable cores for sketching, colouring and shading.',
  ],
  [
    5,
    5,
    'Spiral Notebook',
    'Notebooks',
    'Paper',
    'Size',
    'A5|B5|A4',
    85,
    'Ruled sheets with a durable spiral binding that opens flat for note taking.',
  ],
  [
    6,
    1,
    'Geometry Box',
    'Geometry Sets',
    'Steel',
    'Edition',
    'Student|Precision',
    155,
    'Compass, divider, protractor, ruler and set squares in a protective tin.',
  ],
  [
    7,
    6,
    'Desk Stapler',
    'Staplers',
    'Metal',
    'Capacity',
    '10 sheets|20 sheets|30 sheets',
    125,
    'A compact desk stapler for everyday filing and classroom paperwork.',
  ],
  [
    8,
    7,
    'Butter Biscuits',
    'Biscuits',
    'Wheat',
    'Pack size',
    '50 g|100 g|200 g',
    15,
    'Individually sealed packs for school canteens and office pantries. Contains wheat and milk.',
  ],
]
const products: Product[] = rows.map(
  ([c, b, name, sub, material, attr, options, price, description], i) => {
    const parent = categories[c],
      category = 's-' + slugify(sub)
    if (!categories.some((x) => x.id === category))
      categories.push({
        ...parent,
        id: category,
        slug: slugify(sub),
        parent: parent.id,
        name: sub,
        highlight: false,
        image: picture('item' + i),
      })
    return {
      id: 'p' + i,
      name,
      slug: slugify(name),
      description,
      brand: 'b' + b,
      category,
      material,
      images: [
        picture('item' + i),
        parent.image,
        ...(i === 12
          ? ['/images/books.webp']
          : i === 6
            ? ['/images/paint.webp']
            : c === 1
              ? ['/images/brush.webp']
              : []),
      ],
      featured: [0, 4, 6, 12].includes(i),
      archived: false,
      active: true,
      grade: c < 3 ? 'Artist' : 'Standard',
      usage: sub,
      pack: ['Individual sleeve', 'Protective wrap', 'Retail pack'][
        Math.min(c, 2)
      ],
      specs: i === 6 ? '60 ml tube' : c === 0 ? '280 gsm, primed' : '',
      seo: '',
      tags: sub,
      unit: 'piece',
      moq: 1,
      related: [],
      variants: options
        .split('|')
        .map((value, j) => ({
          sku: 'KEM-' + (100 + i) + '-' + (j + 1),
          attributes: [
            { name: attr, value },
            ...(i === 10 ? [{ name: 'Pack size', value: '1 pen' }] : []),
          ],
          stock: i === 3 ? 0 : i === 5 || i === 9 ? 6 : 120 + j * 30,
          threshold: 12,
          available: true,
          mrp: Math.round(price * (attr === 'Colour' ? 1 : 1 + j * 0.65)),
        })),
    }
  },
)
const date = (i: number) => new Date(Date.now() - i * 86400000).toISOString()
export function seed(): Database {
  const customers = [
    'Sample Stationers',
    'Demo Art School',
    'Sample Book Depot',
  ].map((business, i) => ({
    id: 'u' + i,
    name: 'Sample buyer ' + (i + 1),
    business,
    phone: '',
    email: 'buyer' + i + '@example.invalid',
    city: ['Pune', 'Delhi', 'Surat'][i],
    state: ['Maharashtra', 'Delhi', 'Gujarat'][i],
    pin: '',
    address: '',
    whatsapp: '',
    gstin: '',
  }))
  const inquiries: Inquiry[] = [0, 0, 1, 2, 2, 2, 3, 5, 6].map((d, i) => ({
    id: 'KEM-00' + (20 - i),
    date: date(d),
    customer: customers[i % 3],
    items: products
      .slice(i, i + 2)
      .map((p) => ({
        sku: p.variants[0].sku,
        qty: 100,
        name: p.name,
        mrp: p.variants[0].mrp,
        image: p.images[0],
        variant: variantText(p.variants[0]),
      })),
    status: io(i),
    notes: '',
    quote: '',
    assigned: '',
    message: 'Please confirm stock and lead time.',
    history: [date(d).slice(0, 10) + ' · ' + io(i)],
  }))
  return {
    products,
    categories,
    brands,
    customers,
    inquiries,
    version: 1,
    media: [
      ...new Set(['/images/hero.webp', ...products.flatMap((p) => p.images)]),
    ],
    logs: [],
    testimonials: [],
    offers: [],
    content: {
      name: 'Kushal Edu Mart',
      line1: 'Stock Creativity.',
      line2: 'Grow Your Business.',
      subtitle:
        'Quality art, stationery and educational supplies for retailers, schools and institutions.',
      hero: '/images/hero.webp',
      logo: '',
      why: 'From canvas sizes to ink colours, compare options and request a single quote for your whole list.',
      statement:
        'Supplying every dream, from the first line to the last stroke.',
      about:
        'Kushal Edu Mart distributes stationery, art materials and educational supplies to retailers, wholesalers and institutions.',
      history: '',
      owner: '',
      vision:
        'Make creative and learning materials accessible in every classroom and store.',
      mission:
        'Help buyers source the right supplies in the quantities they need.',
      footer:
        'Wholesale stationery, art materials and educational supplies for retailers, schools and institutions.',
      seo: 'Wholesale art supplies and stationery',
      address: '',
      hours: '',
      email: '',
      phone: '',
      whatsapp: '',
      instagram: '',
      facebook: '',
      linkedin: '',
      emailAlerts: false,
      whatsappAlerts: false,
    },
  }
}
function io(i: number): Inquiry['status'] {
  return (
    [
      'New',
      'Contacted',
      'Under Discussion',
      'Quotation Sent',
      'Confirmed',
      'Completed',
      'Closed',
    ] as const
  )[Math.min(6, Math.max(0, i - 2))]
}
