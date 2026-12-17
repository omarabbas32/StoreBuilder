# Storely

**A multi-tenant e-commerce builder with an AI assistant and a visual storefront editor.**

Merchants can manage several stores from one account, draft products in conversation, and arrange homepage sections in a live preview. Shoppers browse each store at its own URL, add items to a cart, and place orders.

[Product tour](#product-tour) · [Engineering decisions](#engineering-decisions) · [Run locally](#run-locally) · [Tests](#tests) · [Deployment](DEPLOYMENT.md)

![Storely visual editor with branding controls beside the storefront preview](assets/branding/store_customizer_branding.png)

## Product tour

| Merchant dashboard | Homepage editor |
| --- | --- |
| ![Store overview and dashboard navigation](assets/branding/dashboard_overview.png) | ![Homepage sections and storefront preview](assets/branding/store_customizer_sections.png) |
| Manage products, categories, media, and orders for the selected store. | Change typography and colors, then add, remove, or reorder sections. |

| Storefront | Product catalog |
| --- | --- |
| ![Storefront hero and navigation](assets/branding/storefront_hero.png) | ![Product grid and category navigation](assets/branding/storefront_products.png) |
| Visit the public store at `/s/:slug`. | Browse categories, inspect products, and add items to the cart. |

### Try a merchant workflow

Choose **Build with AI** on the landing page or open [the local builder](http://localhost:5173/create-store). Try the four sample stores without an API key. Compare the editorial perfume shop with the playful toy shop, then switch to the mobile preview.

With Groq configured, the builder first generates a name, palette, design direction, artwork choice and section order. The second response supplies the homepage copy and proposed catalog. Change the direction or move the brand story before saving. The [design settings](Frontend/src/utils/design.js) and [hero component](Frontend/src/components/storefront/DesignHero.jsx) are shared by the preview and the saved homepage.

The builder requests the cover and catalog in parallel after the brand is ready. Each validated section appears as it arrives over a server-sent event stream. A complete generation uses three provider calls. **Skip animations** keeps generation running. **Replay reveal** reuses the draft without calling the AI again. The preview respects reduced motion and stops following sections when you scroll manually.

Choose **Customize & save**, then **Review products** to edit names, descriptions, categories, prices, quantities and photos. The sample quantity of 10 is for demonstration. Confirm actual stock and replace illustrative Unsplash photos with accurate product images before selling. Changing the currency code does not convert prices.

Only approved items enter the catalog when the signed-in owner creates the store. The [store service](Backend/src/services/store.service.js) writes the store, categories and approved products in one PostgreSQL transaction. Skip approval to save the design alone. The original [manual setup](http://localhost:5173/create-store/manual) is available after sign-in.

1. Create a store and select it in the dashboard.
2. With Groq configured, ask the assistant to *create a product called Linen Overshirt, priced at 1250, with a short description for summer evenings.*
3. Review the proposed product and confirm it. Open the catalog to check the saved details.
4. Open the customizer, move a product section above another section, and save. Visit the public store in a separate tab to see the result.

## Engineering decisions

### Which store gets an AI-generated product?

An owner can manage two stores. A product request like *add a linen shirt* doesn't identify either one. The [onboarding service](Backend/src/services/onboarding.service.js) checks the selected store against the owner's stores and rejects a proposed product that targets a different store. If there is only one owned store and no target was supplied, the service can infer it.

The [assistant UI](Frontend/src/components/dashboard/AIAssistant.jsx) also checks the target before executing the action. [Regression tests](Backend/src/services/assistant-product-store.test.js) exercise this behavior with simulated model responses.

### What happens when a merchant reorders page two?

The browser sends the IDs being reordered. The [product service](Backend/src/services/product.service.js) checks ownership and updates the affected positions in a Prisma transaction. Products outside the reordered group keep their positions. The [service tests](Backend/src/services/product-reorder.test.js) simulate a failed write and check that a later page can be reordered without moving the first page.

## Architecture

```mermaid
flowchart LR
    Owner[Merchant dashboard] --> API[Express REST API]
    Shop[Public storefront] --> API
    API --> Services[Application services]
    Services --> DB[(PostgreSQL)]
    Services --> AI[Groq]
    Services --> Media[Cloudinary]
```

The dashboard and storefront share a React 18 application built with Vite. Express routes dispatch requests to controllers and services. Prisma maps stores, products, carts, and orders to PostgreSQL. The [Compose deployment](docker-compose.yml) runs migrations before starting the API and serves the frontend through Nginx.

| Explore the code | Start here |
| --- | --- |
| Dashboard and storefront routing | [React routes](Frontend/src/App.jsx) |
| Editing and previewing a store | [Store customizer](Frontend/src/pages/StoreCustomizer.jsx) |
| API endpoints and middleware | [Express router](Backend/src/routes/index.js) |
| Store ownership and catalog relationships | [Prisma schema](Backend/prisma/schema.prisma) |

## Run locally

Use Node.js 22.17 or later in the 22.x series, npm, and an empty PostgreSQL database. The deployment uses PostgreSQL 17. Run the commands below in PowerShell from the repository root.

### 1. Configure the environment

```powershell
if (!(Test-Path Backend/.env)) { Copy-Item Backend/.env.example Backend/.env }
if (!(Test-Path Frontend/.env)) { Copy-Item Frontend/.env.example Frontend/.env }
```

In `Backend/.env`, **add `DATABASE_URL`** for Prisma and set the individual database variables to the same database. Replace the example credentials with your local values.

```dotenv
DATABASE_URL=postgresql://storely:local_password@localhost:5432/storely
DB_HOST=localhost
DB_PORT=5432
DB_USER=storely
DB_PASSWORD=local_password
DB_NAME=storely
DB_SSL=false
```

Set unique local values for `JWT_SECRET`, `SESSION_SECRET`, and `REFRESH_TOKEN_SECRET`. Keep credentials out of Git. The [frontend defaults](Frontend/.env.example) expect the API at `http://localhost:3000/api` and the [backend defaults](Backend/.env.example) expect Vite at `http://localhost:5173`.

| Integration | Backend configuration |
| --- | --- |
| AI assistant | `AI_PROVIDER=groq` and `GROQ_API_KEY` |
| Cloudinary uploads | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| Email delivery | SMTP settings in the backend example |
| Google sign-in | Google client ID, secret, and registered callback URL |

### 2. Start the API

```powershell
Set-Location Backend
npm ci
npx prisma migrate deploy
npm run dev
```

Installation generates the Prisma client. Check [API health](http://localhost:3000/api/health) after startup.

### 3. Start the frontend in a second terminal

```powershell
Set-Location Frontend
npm ci
npm run dev
```

Open [Storely](http://localhost:5173) or the [guided demo scenarios](http://localhost:5173/demo).

## Tests

After installing both packages, run the Node.js test runner from the repository root.

```powershell
node --test "Backend/src/**/*.test.js" "Frontend/src/**/*.test.js" "Frontend/tests/*.test.mjs"
```

To focus on store selection and catalog ordering, run the two service suites directly.

```powershell
node --test Backend/src/services/assistant-product-store.test.js Backend/src/services/product-reorder.test.js
```

For Docker, HTTPS, and production routing, see the [Dokploy deployment guide](DEPLOYMENT.md).

Built by [Omar Abbas](https://github.com/omarabbas32).
