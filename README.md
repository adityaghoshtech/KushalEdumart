# Kushal Edu Mart

Responsive B2B catalogue and quotation frontend with a Node and Express service for development. React, TypeScript, Vite, React Router, React Hook Form, Zod, Zustand, Recharts, Lucide, local Inter and Manrope, and shared CSS tokens. The optional persistence layer uses the MongoDB driver.

## Start locally

Use Node 24 LTS and npm. Run these commands from the extracted project directory.

```sh
npm ci
npm run build
npm start
```

Open http://localhost:3000. For source development use `npm run dev` instead of the build and start commands. Start with a clean environment or copy `.env.example` to `.env` and keep the credential fields blank for a demo.

### Try a quote

1. Open Products, select Canvas & Boards and filter by size. Click View Product.
2. Choose a size and quantity and add it to your list. Select a second size and repeat. The clipboard icon shows the number of distinct variants. Reload to check persistence.
3. Proceed to Inquiry. Use fictional contact details. Submitting generates a reference and stores a sample inquiry. There are no payment or customer account steps.
4. Open /admin/login in the same browser and choose **Open demo workspace**. Find the reference in Inquiries, then change the status. Inventory adjustments are tracked at the SKU level. Check Website content, Settings, Categories and Products for storefront controls.

### Operating modes

| Configuration | Behaviour |
| --- | --- |
| No administrator credentials or database URI | Isolated in-memory workspace per session. Demo sign-in is open to the browser's own workspace. It expires after 24 hours or a restart. |
| ADMIN_USER and ADMIN_PASSWORD | Shared in-memory data and password sign-in. The server rejects the demo button. Use a strong, unique server-side password at least 16 characters long. |
| Both credentials plus MONGODB_URI | Shared preview data in the named MongoDB database, in a single versioned document in the preview collection. Start with an empty development database. The connection requires a running MongoDB service. |

Only use sample data until the production services and retention policy are connected. Every mode initially seeds sample catalogue and dashboard records. A configured shared workspace receives inquiries in its admin panel. There is no automated delivery or password reset. Demo images remain in session memory. Configured-mode uploads use the uploads directory, which must be writable and persistent. Removing media removes the library reference. File retention and garbage collection require a deployment policy.

### Verification

```sh
npm run check
npm run build
node tests/gateway.mjs
# With a separate demo server running
npm test
```

Browser tests use /usr/bin/chromium, an executable specified by CHROME, or Playwright's Chromium installation (`npx playwright install chromium`). TEST_ORIGIN selects a different demo URL. The gateway test launches a short-lived local service on port 3110 with generated test credentials. It does not use a real database. The browser suite captures desktop and mobile screenshots and checks page width at 320, 375, 390, 768, 1024, 1440 and 1920 pixels. The reports directory is excluded from version control.

### Project guide

- src/shop contains customer routes, navigation and filters.
- src/admin contains protected screens, product and variant editors, forms, reporting and charts.
- src/services.ts owns the same-origin browser transport, application state, search helpers and inquiry-list storage.
- src/ui.tsx and src/style.css contain common components, tokens, interactions and responsive rules.
- shared/schema.ts defines contracts and server validation.
- server/index.ts handles sessions, HTTP routes, uploads and the optional MongoDB store.
- server/operations.ts defines the public projection, write validation and reference checks.
- server/seed.ts supplies the mock data. The sample catalogue includes 16 products and 66 variants.
- public/images contains original generated WebP illustrations of merchandise for mock use. Replace them with approved supplier photography. Product names, brands, MRPs and inventory are illustrative.

### Product CSV

Export selected or filtered products first. Each row has ID, name and record columns. The record column is the canonical JSON representation, including all variants and image paths. Edit that column when importing. Keep an existing ID to update it or use a new unique ID and SKU to add a product. Imports are validated as one batch of up to 200 records under 1 MB. Image references must already exist in Media.

See [INTEGRATION.md](INTEGRATION.md) for the API boundary and launch checklist.

### Vercel deployment

Set the project root to the folder containing package.json, api, server and vercel.json. Use the Vite preset. The checked-in vercel.json runs npm run build and publishes only dist/client. Disable any conflicting dashboard overrides. There is no separate start command on Vercel.

The local server entry starts Express and Vite on your computer. The Vercel entry at api/store.js imports the compiled Express gateway without starting a listener. Rewrites route /gateway and /uploads to this function before falling back to index.html for React Router. Keep dist/server and dist/shared out of the public directory.

After pushing the fix, open the deployment for the correct branch in Vercel. Verify / and a direct refresh on /products. Check that /gateway/catalogue returns JSON, and /gateway/admin returns 401 in a signed-out browser. A feature branch typically produces a Preview deployment. The Production domain changes only when a production deployment for the desired commit is active. No merge to main is necessary to inspect a preview.

On Vercel, leave credentials and database settings empty for sample data. Demo state, uploaded demo photos and sessions live in function memory and may reset across instances. Configured-mode file uploads are disabled on Vercel until durable object storage is connected. The local server retains its existing upload behaviour. Before collecting real inquiries, connect shared session storage and persistent customer data, and complete INTEGRATION.md.
