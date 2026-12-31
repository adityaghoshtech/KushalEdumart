import { Link } from 'react-router-dom'
import { categoryPath, useCatalogue } from '../services'
import { CategoryCard, Crumbs, Empty } from '../ui'
import { ContactCTA } from './Layout'
import { Why } from './Home'
export default function Page({ title }: { title: string }) {
  const d = useCatalogue(),
    c = d.content
  return (
    <>
      <div className="wrap page">
        <Crumbs last={title} />
        <h1 className="heading">{title}</h1>
        {title === 'Categories' ? (
          <div className="grid">
            {d.categories
              .filter((x) => !x.parent)
              .map((x) => (
                <div key={x.id}>
                  <CategoryCard c={x} />
                  <div className="catlinks">
                    {d.categories
                      .filter((y) => y.parent === x.id)
                      .map((y) => (
                        <Link key={y.id} to={categoryPath(d, y)}>
                          {y.name} →
                        </Link>
                      ))}
                  </div>
                </div>
              ))}
          </div>
        ) : title === 'Manufacturers' ? (
          <div className="grid">
            {d.brands.map((b) => (
              <div key={b.id} className="panel">
                {b.logo && <img width={80} src={b.logo} alt="" />}
                <h3>{b.name}</h3>
                <p>{b.description}</p>
                <Link
                  className="textlink"
                  to={'/products?Manufacturer=' + encodeURIComponent(b.name)}
                >
                  View products →
                </Link>
                {b.website && (
                  <p>
                    <a href={b.website}>Website ↗</a>
                  </p>
                )}
              </div>
            ))}
          </div>
        ) : title === 'Offers' ? (
          d.offers.length ? (
            d.offers.map((o) => {
              const p = d.products.find((p) => p.id === o.target),
                cat = d.categories.find((x) => x.id === o.target)
              return (
                <div className="panel" key={o.id}>
                  {o.banner && <img src={o.banner} alt="" />}
                  <h2>{o.name}</h2>
                  <p>{o.description}</p>
                  <p>Valid through {o.to}</p>
                  <Link
                    className="btn"
                    to={
                      p
                        ? '/product/' + p.slug
                        : cat
                          ? categoryPath(d, cat)
                          : '/products'
                    }
                  >
                    Browse products
                  </Link>
                </div>
              )
            })
          ) : (
            <Empty title="No active offers" />
          )
        ) : title === 'About Us' ? (
          <>
            <div className="split why">
              <div>
                <h2>{c.name}</h2>
                <p>{c.about}</p>
                <h3>Our story</h3>
                <p>
                  {c.history ||
                    'Company history and establishment date pending confirmation.'}
                </p>
                <h3>Owner</h3>
                <p>{c.owner || 'Owner profile pending confirmation.'}</p>
              </div>
              <img src={c.hero} alt="Art supplies" />
            </div>
            <div className="split section">
              <div>
                <h3>Vision</h3>
                <p>{c.vision}</p>
              </div>
              <div>
                <h3>Mission</h3>
                <p>{c.mission}</p>
              </div>
            </div>
            <h3>Our values and distribution</h3>
            <p>
              We value clear specifications, consistent quality and responsive
              support. Retailers, wholesalers and institutions can combine
              sizes, styles and pack quantities across the catalogue.
            </p>
            <ol className="process">
              {[
                'Manufacturer sourcing',
                'Quality selection',
                'Product catalogue',
                'Bulk inquiry',
                'Quotation',
                'Order fulfilment',
              ].map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ol>
          </>
        ) : title === 'Privacy Policy' ? (
          <article className="copy">
            <h3>Catalogue and inquiries</h3>
            <p>
              This website uses a session cookie. Your browser retains your
              inquiry list until you remove items or submit it. A confirmation
              reference and product summary are kept for the current tab.
            </p>
            <p>
              The inquiry and contact forms collect the information you provide
              to respond to your request. Authorised staff can review your
              contact details and inquiry history. In demo mode, use fictional
              details only. Demo records expire with the temporary server
              session.
            </p>
            <h3>External services</h3>
            <p>
              WhatsApp, social and map links open third-party services. Their
              own privacy policies apply. <Link to="/contact">Contact us</Link>{' '}
              to request access, correction or deletion.
            </p>
          </article>
        ) : (
          <article className="copy">
            <h3>Wholesale inquiries</h3>
            <p>
              This catalogue is for quotation requests. Submitting a request
              does not create a purchase, payment or supply agreement. Pricing,
              stock, minimum quantities and delivery terms require confirmation
              from {c.name}.
            </p>
            <h3>Catalogue information</h3>
            <p>
              MRP is shown for reference. Sample items, images, specifications
              and prices in the demo are illustrative. Confirm current product
              details before committing to an order.
            </p>
            <h3>Use of the site</h3>
            <p>
              Submit accurate information you have permission to share. Do not
              interfere with the service or access restricted areas without
              authorisation.
            </p>
          </article>
        )}
      </div>
      {title === 'About Us' && (
        <>
          <Why />
          <ContactCTA />
        </>
      )}
    </>
  )
}
