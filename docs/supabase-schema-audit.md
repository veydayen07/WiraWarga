# WiraWarga MVP 1.2 — Supabase Schema Audit

**Live Project URL:** Configured via `VITE_SUPABASE_URL` in `.env`
**Schema Source:** `WiraWarga_Supabase_Schema_v1.2.sql` + live REST inspection

## 1. Live Database Verification Summary

- `public.platform_settings`: **Active (`200 OK`)** — 1 row (`id = true`), `pending_order_timeout_minutes = 40`, `delivery_fee_per_km = null`, `delivery_proof_tolerance_m = 100`.
- `public.categories`: **Active (`200 OK`)** — 19 seeded rows (`11` `groceries`, `8` `ready_to_eat`) with Indonesian `name` values and stable `slug` values (`kebutuhan-pokok` .. `other-ready-to-eat`).
  - Per PRD Part E, existing IDs and slugs are preserved; English UI labels (`Daily Essentials`, `Rice & Side Dishes`, etc.) are mapped at the presentation layer via `src/utils/categories.js`.
- `public.seller_stores`, `public.products`, `public.product_ranking`: **Active (`200 OK`)** — currently 0 rows.

## 2. Tables & Views Mapping

| Domain | Schema Object | Access / RLS Notes |
|---|---|---|
| Users & Roles | `public.users`, `public.roles`, `public.user_roles` | Auto-created via `on_auth_user_created` (`handle_new_user()`). Self or Admin read. |
| Platform Settings | `public.platform_settings` | Public read (`anon`, `authenticated`). Admin-only update (`is_admin()`). |
| Seller Stores | `public.seller_stores` | Public read for `active`, owner/Admin read all. Created via `register_store` RPC. |
| Addresses | `public.addresses` | Owner-only `ALL` (`user_id = auth.uid()`). Unique partial index for `is_default = TRUE`. |
| Categories | `public.categories` | Public read active categories; Admin full CRUD. |
| Products & Images | `public.products`, `public.product_images` | Public read active & non-deleted from active stores. `available_stock` is a generated column (`stock_on_hand - reserved_stock`). |
| Ranking View | `public.product_ranking` | `security_invoker = true`. Orders by `(rating_count > 0) DESC`, `average_rating DESC NULLS LAST`, `completed_units_sold DESC`. |
| Carts & Wishlists | `public.carts`, `public.cart_items`, `public.wishlists` | Owner-only. Partial unique index `idx_active_cart_user_store` enforces 1 active cart per `(user_id, store_id)`. |
| Orders & Related | `public.orders`, `public.order_items`, `public.payments`, `public.deliveries`, `public.order_status_histories` | Read-only to participants (`can_access_order(id)`). All mutations go through `SECURITY DEFINER` RPCs. |
| Inventory | `public.inventory_movements` | Read by product owner or Admin. Direct stock updates blocked by `protect_product_updates_trigger`. |
| Reviews | `public.reviews` | Public read; mutations via `submit_product_rating(p_order_item_id, p_rating)` RPC. |
| Moderation & Audit | `public.reports`, `public.moderation_actions`, `public.audit_logs`, `public.notifications` | Scoped by reporter/owner/Admin. `notifications` supports owner read & `is_read` update. |

## 3. RPC Functions Mapping

- `register_store(p_store_name, p_slug, p_description, p_whatsapp_number, p_business_type, p_address_detail, p_province, p_city, p_district, p_village, p_postal_code, p_latitude, p_longitude)`
- `seller_adjust_stock(p_product_id, p_new_stock, p_notes)`
- `checkout_cart(p_cart_id, p_address_id, p_notes)`
- `seller_confirm_order(p_order_id)`
- `seller_start_processing(p_order_id)`
- `consumer_cancel_order(p_order_id, p_reason)`
- `seller_reject_order(p_order_id, p_reason)`
- `seller_update_delivery_status(p_order_id, p_new_status, p_delivery_notes, p_courier_name, p_courier_phone)`
- `seller_mark_cod_paid(p_order_id)`
- `seller_confirm_delivery(p_order_id, p_proof_photo_path, p_seller_latitude, p_seller_longitude, p_delivery_notes)`
- `submit_product_rating(p_order_item_id, p_rating)`
- `distance_km(lat1, lon1, lat2, lon2)`
- `expire_pending_orders()` — restricted to `service_role` (intended for `pg_cron` or scheduled Edge Function).

## 4. Storage Buckets

- `product-images` (public read, seller folder `{store_id}/{product_id}/{filename}`)
- `store-assets` (public read, seller folder `{store_id}/{filename}`)
- `category-images` (public read)
- `delivery-proofs` (private bucket, seller insert `orders/{order_id}/{filename}`, participant & Admin signed URL read)

## 5. Identified Schema Gaps & Safe Additive Migration

1. **Admin Moderation Column Grants & `moderation_actions` Insert:**
   - In Section 59 (`TABLE PERMISSIONS`), `GRANT UPDATE` on `public.users` only includes `(full_name, phone, avatar_url)` (omits `status`), and `GRANT UPDATE` on `public.seller_stores` omits `status`. Additionally, `public.moderation_actions` only grants `SELECT` to `authenticated` (no `INSERT`).
   - **Resolution:** Added a safe, non-destructive additive migration `supabase/migrations/20261206_admin_moderation_rpcs.sql` defining `SECURITY DEFINER` RPCs:
     - `public.admin_moderate_user(p_user_id, p_action_type, p_reason)`
     - `public.admin_moderate_store(p_store_id, p_action_type, p_reason)`
     - `public.admin_moderate_product(p_product_id, p_action_type, p_reason)`
   - These RPCs enforce `public.is_admin()`, update status safely, record `moderation_actions`, and notify affected users.
2. **Product Status for Seller:**
   - `protect_product_updates()` permits sellers to transition between `draft` and `active` (`hidden`/`under_review`/`rejected` are Admin-restricted). Frontend Seller forms map Publish/Unpublish to `active` and `draft` cleanly.
3. **Store Operating Days:**
   - `seller_stores` has `opening_time` and `closing_time` (no `operating_days` column), so Store setup/settings manage `opening_time` and `closing_time` directly.
