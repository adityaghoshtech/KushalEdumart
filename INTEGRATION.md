# Handoff and deployment notes

The uploaded UNITY SUPPLY handoff describes an existing API. No controller source, live credentials, verified payload schemas or approved company records were supplied. The application uses the requested Kushal Edu Mart identity, React/Vite conventions from the handoff, and the seven inquiry statuses in the customer brief. The code runs against a development service. No calls to a separate Unity Supply service are enabled.

## Browser boundary

Browser requests go to documented same-origin Express handlers under /gateway. Those paths are visible in browser tools. The browser cannot connect directly to MongoDB or any private upstream. The gateway is an allowlist of handlers with no user-controlled proxy destination. Static files are public. Admin code splitting reduces download size but contributes no authorization. Express checks the session before returning admin records or accepting changes.

| Route | Access and purpose |
| --- | --- |
| GET /gateway/catalogue | Session status and published catalogue. Excludes customer details, leads, logs, actual stock counts and reorder thresholds. |
| POST /gateway/inquiry and /gateway/contact | Validated guest submissions. The service reconstructs line items from product SKUs. Receipts contain a reference and product summary. |
| POST /gateway/login and /gateway/logout | Change the one-hour admin grant. Sign-in rotates the opaque session identifier. |
| GET /gateway/admin | Authenticated development workspace. |
| POST /gateway/admin/save | Authenticated, validated changes with a version check. Rejects duplicate SKUs, invalid category references and category cycles. |
| POST /gateway/admin/media | Authenticated multipart raster upload, up to 5 MB and 20 megapixels. Re-encoded to WebP. |

Use a TLS reverse proxy with PUBLIC_ORIGIN set to the exact HTTPS storefront origin without a trailing slash. This enables secure cookies and origin checks. The service uses HttpOnly SameSite cookies, non-simple write requests, cross-site checks, Helmet and rate limits. No CORS allowlist is needed for this topology. Do not place secrets in VITE variables or the public directory. The browser stores only inquiry SKUs and quantities between visits, plus a tab-scoped receipt without customer contact data.

## Connecting the existing service

Replace the local data operations inside the server boundary. Set the private upstream base URL on the server only after the real API is available. Never accept an arbitrary URL from a browser request. Confirm the documented paths and entity schemas against the actual server route files before mapping fields.

| Area | Handoff mapping and remaining work |
| --- | --- |
| Session | Delegate login, refresh, session verification and logout to adminAuth routes. Keep upstream cookies in a server session and enforce real role permissions on every operation. No super-admin creation is implemented. |
| Catalogue | Map products, featured products, categories, brands and variant attributes. Verify the category, brand and statistics mounts. Move filtering, search and pagination to the backend for a large catalogue. The mock uses a complete published list. |
| Images | Map the product image endpoints to multipart uploads and validated Cloudinary URLs. Restrict image hosts in the schema and CSP, or serve through an approved media handler. |
| Inquiries | Connect the public enquiries submission plus protected list, detail, status, notes and assignment operations. Confirm exact field names, identity matching, quotation information, permissions and consent retention. |
| Status | The API guide lists new, reviewing, quoted, converted and closed. Agree how Contacted and Under Discussion map to reviewing, and how Confirmed and Completed map to converted. Preserve the detailed frontend state in an explicit field if necessary. |
| Administration | Connect dashboard statistics, analytics, offers, activity logs, homepage and website settings after verifying the mounts. Confirm inventory history, customer, testimonial, media and notification contracts with the backend team. |

The preview uses a single process, an in-memory session map and an optional single MongoDB document. For production, use the existing backend's indexed collections, durable session and file storage, pagination, per-role access, audit retention, proxy-aware rate limiting, backup and restore procedures, a secret manager and monitored notification workers. Test concurrency, database limits, cookie expiry, retries and actual provider delivery in staging.

## Content before launch

The Figma file could not be inspected. Compare against approved design exports before sign-off. Replace the sample logo, images, prices, manufacturer associations, product specifications, stock and dashboard records. Confirm company history and owner information. In Settings, enter a business phone, WhatsApp number with country code, email, hours, social URLs and a verified address for Maps. Empty contact values appear as pending. Publish testimonials only with approval. Review privacy and terms, configure real password recovery, and add structured data only for verified company and product details.
