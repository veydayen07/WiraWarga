# WiraWarga MVP 1.2 — Implementation Plan

## 1. Repository Findings
- **Framework:** Vue 3 (`^3.5.46`) + Vite (`^8.4.0`), JavaScript (`type: "module"`).
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite` `^4.3.5`).
- **State & Routing:** `pinia` (`^4.1.0`), `vue-router` (`^5.6.1`), `@supabase/supabase-js` (`^2.120.0`).
- **Installed UI/Chart Utilities:** `chart.js`, `vue-chartjs`, `lucide-vue-next`, `vue-sonner`.
- **Existing Files:** `src/lib/supabase.js`, `src/components/BaseButton.vue`, `src/views/SignInView.vue`, `src/views/TestingApiSupabaseView.vue`, `src/router/index.js`.

## 2. Figma & Supabase Summary
- Full Figma reference across 8 sections (`01`–`08`): Consumer (`C01`–`C24`), Auth (`A01`–`A10`), Seller (`S01`–`S30`), Admin (`D01`–`D20`), Responsive (`R01`–`R15`), States/Dialogs (`E01`–`E09`, `M01`–`M30`).
- Live Supabase schema matches `WiraWarga_Supabase_Schema_v1.2.sql` with 19 seeded categories and `platform_settings` (`delivery_fee_per_km` initially `null` until Admin configures it).
- Additive migration prepared in `supabase/migrations/20261206_admin_moderation_rpcs.sql` for Admin user/store/product moderation RPCs.

## 3. Implementation Phases

- [x] **Phase 0 — Audit & Planning:** Repository, Figma MCP, and live Supabase inspection; audit documents & additive migration created.
- [x] **Phase 1 — Foundation:** Design tokens, `Plus Jakarta Sans`, `vite-plugin-vue-devtools` (dev only), `vue-sonner`, shared UI components (`BaseButton`, `StatusBadge`, `ConfirmDialog`, `EmptyState`, `LoadingSkeleton`, `ProductCard`, `StarRating`), utils (`currency`, `distance`, `phone`, `categories`, `errors`), Pinia stores (`auth`, `cart`, `notifications`).
- [x] **Phase 2 — Auth & Layouts:** Sign In, Register, Forgot Password, Reset Password, Admin Sign In, Suspended state, Profile, Account Settings, Addresses (with coordinates), `AuthLayout`, `ConsumerLayout`, `SellerLayout`, `AdminLayout`, and role-based route guards.
- [x] **Phase 3 — Consumer Marketplace:** Home/Landing, Explore (search, group/category/price/store filters, all-time ranking & sorting), Categories, Product Detail (WhatsApp link, wishlist, add to cart, report), Store Detail, Wishlist, Single-Store Carts, Checkout (authoritative fee breakdown & blocking states), Order Success, My Orders, Order Detail (timeline, countdown, cancel, delivery proof signed URL, star-only rating submit/edit), Notifications.
- [x] **Phase 4 — Seller Onboarding & Catalog:** Multi-step/tab Store Registration (`register_store` RPC), Store Settings & Delivery Radius (`free_delivery_radius_km`, `max_delivery_radius_km`, read-only Admin tariff), Product List/Add/Edit + `product-images` upload, Inventory & Stock Adjustment (`seller_adjust_stock` RPC) + Movement History.
- [x] **Phase 5 & 6 — Seller Orders, Delivery & COD:** Incoming Orders, Pending Countdown, Confirm/Reject/Start Processing/Ready/On Delivery RPCs, Record COD Paid RPC, Delivery Proof Photo (`delivery-proofs` private bucket) + Geolocation GPS capture & `seller_confirm_delivery` RPC.
- [x] **Phase 7 — Ratings & Seller Analytics:** Seller Dashboard (realized revenue = `completed` + `paid`, Chart.js revenue trend), Sales Report (daily/weekly/monthly), Product Ratings summary, Seller Notifications.
- [x] **Phase 8 — Admin Dashboard:** Admin Overview + Chart.js trends, User Management, Store Management, Product Monitoring, Category Management, Order Monitoring, Delivery Monitoring (+ signed delivery proof viewer), Reports & Complaints, Moderation History, Audit Logs, Platform Settings (`delivery_fee_per_km`, `pending_order_timeout_minutes` max 40, `delivery_proof_tolerance_m`).
- [x] **Phase 9 — Tests, Verification & Docs:** Automated unit tests for critical business rules (Part M), responsive layout check, `pnpm.cmd build` verification, README update.

## 4. Dependencies or Blockers
- Applying `supabase/migrations/20261206_admin_moderation_rpcs.sql` requires executing it in the Supabase SQL Editor (no service-role/DB password in repo by design).
- `platform_settings.delivery_fee_per_km` is `NULL` on the live project until an Admin user signs in and configures it in `/admin/settings`.
- `expire_pending_orders()` scheduling (`pg_cron` or Edge Function) runs server-side as documented in the SQL schema.
