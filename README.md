# WiraWarga MVP 1.2

Local multi-vendor marketplace web application (**Dekat, Hemat, Bersahabat.**) built with **Vue 3 + Vite + Tailwind CSS 4 + Pinia + Vue Router + Supabase + Chart.js**.

## Prerequisites

- Node.js 20+
- `pnpm`

## Environment Setup

Copy `.env.example` to `.env` and fill in your Supabase project credentials:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-publishable-or-anon-key
```

> Never commit `.env` or expose a Supabase `service_role` / secret key in frontend `VITE_*` variables.

## Local Commands

```bash
pnpm install
pnpm dev
pnpm test
pnpm build
```

## Supabase Notes

1. **Base Schema:** Project aligns with `WiraWarga_Supabase_Schema_v1.2.sql` (users, roles, `seller_stores`, `addresses`, 19 `categories`, `products`, `product_ranking` view, `carts`, `orders`, `payments`, `deliveries`, `inventory_movements`, `reviews`, `reports`, `moderation_actions`, `notifications`, `audit_logs`, `platform_settings`, and Storage buckets `product-images`, `store-assets`, `category-images`, `delivery-proofs`).
2. **Additive Admin Moderation Migration:** Run [supabase/migrations/20261206_admin_moderation_rpcs.sql](supabase/migrations/20261206_admin_moderation_rpcs.sql) in the Supabase SQL Editor to enable `admin_moderate_user`, `admin_moderate_store`, and `admin_moderate_product` RPCs.
3. **Admin Delivery Tariff:** In `/admin/settings` (or `public.platform_settings`), configure `delivery_fee_per_km` before Consumers can place COD orders (intentionally `NULL` at bootstrap).
4. **Pending Order Expiry Scheduler:** Enable `pg_cron` or a scheduled Edge Function to invoke `public.expire_pending_orders()` every minute.
5. **Diagnostics Route:** Visit `/testing-api-supabase` to verify live Supabase connectivity.

## Documentation

- [Implementation Plan](docs/implementation-plan.md)
- [Figma Implementation Map](docs/figma-implementation-map.md)
- [Supabase Schema Audit](docs/supabase-schema-audit.md)
