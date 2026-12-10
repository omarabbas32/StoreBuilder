# Storely Fix Plan

Restore product editing and image uploads first. Then fix storefront price visibility and currency formatting, remove the duplicate navigation entry, and verify the earlier template fixes.

| Issue | Reported status | Priority |
| --- | --- | --- |
| Saving product edits returns HTTP 500 | Open | P0 |
| Image uploads hang and the deployed image library fails | Open | P0 |
| Prices are missing from storefront product cards | Open | P1 |
| Dollar references remain in product descriptions | Hero copy fixed. Product descriptions are blocked by the save issue. | P1 |
| All Products appears twice in the sidebar | Open | P2 |
| Luxury Knitwear and NEW ARRIVAL template content | Reported fixed. Verify before release. | Regression check |

## 1. Restore product editing

1. Reproduce the HTTP 500 by saving changes to an existing product. Inspect the update payload and Prisma error with sensitive data redacted.
2. Keep `categoryId` in the API contract because the form and validator already use it. In `ProductService.updateProduct`, map the permitted fields explicitly before calling Prisma. Map `categoryId` to `category_id` or a `category.connect` relation update, according to the model's Prisma input type. Product creation already maps the field to `category_id`.
3. Preserve the current category when the request omits `categoryId`. Validate that a replacement category belongs to the same store. If the UI supports clearing a category, handle that as an explicit operation. Return a clear 4xx response for invalid input.
4. Verify that changes to the name, price, and description survive a reload. Test changing the category, leaving it unchanged, and rejecting a category from another store.

Start with `Frontend/src/pages/ProductManager.jsx`, `Backend/src/validators/product.validator.js`, `Backend/src/services/product.service.js`, and `Backend/src/models/product.model.js`.

## 2. Restore image uploads and the image library

1. Upload a small JPEG through `POST /api/media/upload-multiple` and trace the request through the proxy, Express, Multer, and Cloudinary. Check the multipart field name, upload limits, and timeouts. Use request logs to confirm whether credentials, quota, or another issue is responsible. Inspect configuration without exposing secrets.
2. Ensure failures return a JSON response within a defined timeout. Distinguish unsupported or oversized files from storage provider errors. In the form, end the loading state, retain the product edits, and let the user retry.
3. The local router declares `GET/POST /api/stores/:storeId/uploads`. Check the deployed router, the frontend API base URL, and the upload database migration. Verify store ownership before listing, uploading, or deleting files. If product uploads should appear in the library, make both upload paths record the same store-scoped metadata.
4. Test single and multiple uploads, selecting a library image, and creating and editing a product with an image visible on the storefront. Cover unsupported files, size limits, provider failures, and denied access to another store's library.

Start with `Backend/src/routes/index.js`, `Backend/src/middleware/upload.js`, `Backend/src/controllers/media.controller.js`, and `Frontend/src/services/uploadService.js`.

## 3. Show storefront prices and use EGP consistently

1. Pick a product whose price appears in the dashboard and is missing on the storefront. Compare the public API response with the card data, then inspect the rendered markup and CSS on the home, products, and category pages. The current templates already contain price elements. Confirm where the affected storefront loses the value or hides it.
2. Fix the data or display issue identified above. Use a shared `Intl.NumberFormat` formatter with the store's configured currency for product cards, details, cart, and checkout. Check order confirmation and the dashboard for consistency. Confirm `EGP` for the affected store before changing the labels. Treat any conversion of stored amounts as a separate decision.
3. Once product editing works, correct dollar references in the affected descriptions. Verify that a price such as `1250.50` keeps its value and displays in EGP on the card, product page, and cart on mobile and desktop.

Start with `Frontend/src/pages/Storefront.jsx`, `Frontend/src/pages/ProductsPage.jsx`, and `Frontend/src/pages/CategoryProductsPage.jsx`.

## 4. Remove the duplicate All Products entry

1. Check whether the duplicate comes from the sidebar's fixed `All Products` link and a default category with the same name created by the backend.
2. Keep a single link to the full product list. Exclude the system default category from this menu using a stable identifier where available. For legacy records, verify the category's identity before using a name or slug match so merchant-created categories remain visible.
3. Check the sidebar on existing and new stores on mobile and desktop. Verify that `Luxury Knitwear` and `NEW ARRIVAL` no longer appear as customer-facing placeholder content in the published store or preview.

Start with `Frontend/src/components/storefront/StorefrontSidebar.jsx` and `Backend/src/services/store.service.js`.

## Execution and release checks

1. Start product editing and image uploads as independent workstreams. Correct product descriptions once editing is restored.
2. Fix price visibility and currency formatting, then finish the sidebar and template checks.
3. On staging, use a merchant account to edit an existing product, create a product with an image, open the image library, and verify the price, currency, and navigation on desktop and mobile.
4. Repeat those checks on the affected storefront after deployment. Record the outcome and any differences between staging and production before closing each issue.
