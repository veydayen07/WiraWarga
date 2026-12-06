# WiraWarga MVP 1.2 — Figma Implementation Map

**Figma File:** `P3SlKYJ5Ven0uzx0bcIdIQ` (Page 1 `0:1`)

## 1. Design Tokens (from `01 — Brand Identity & Design System` `3:2` & `3:113`)

- **Font Family:** `Plus Jakarta Sans` (400 Regular, 500 Medium, 600 SemiBold, 700 Bold)
- **Icons:** `lucide-vue-next` outline icons (`20px`/`22px`) + local Figma SVG/PNG assets
- **Colors (Option C — Modern Community):**
  - Charcoal: `#2E3539`
  - Teal (Primary): `#007B93`
  - Deep Teal (Hover/Emphasis): `#005B6B`
  - Light Teal (Soft Surfaces): `#EDF5F6`
  - Golden Orange (Highlights/Stars): `#DF8200`
  - Warm Gold (Promo/Warning Banner): `#FFF4DF`
  - Background: `#F8FAFA`
  - White: `#FFFFFF`
  - Border: `#E2E8EA`
  - Secondary Text: `#68767B`
  - Muted Text: `#98A5A9`
  - Success: `#16845B`
  - Warning: `#A85D00`
  - Danger: `#DC2626`
  - Info: `#2563EB`

## 2. Screen-to-Route Mapping

| Figma Section | Frame ID & Name | App Route | Vue Component / Page |
|---|---|---|---|
| `02 — Auth & Account` (`3:3`) | `3:4` A01 Sign in | `/sign-in` | `src/views/auth/SignInView.vue` |
| `02 — Auth & Account` (`3:3`) | `3:5` A02 Create account | `/register` | `src/views/auth/RegisterView.vue` |
| `02 — Auth & Account` (`3:3`) | `3:6` A03 Forgot password | `/forgot-password` | `src/views/auth/ForgotPasswordView.vue` |
| `02 — Auth & Account` (`3:3`) | `3:7` A04 Reset password | `/reset-password` | `src/views/auth/ResetPasswordView.vue` |
| `02 — Auth & Account` (`3:3`) | `3:8` A05 Account profile | `/profile` | `src/views/consumer/ProfileView.vue` |
| `02 — Auth & Account` (`3:3`) | `3:9` A06 Account settings | `/settings` | `src/views/consumer/AccountSettingsView.vue` |
| `02 — Auth & Account` (`3:3`) | `3:10`–`3:12` A07–A09 Addresses | `/addresses` | `src/views/consumer/AddressesView.vue` |
| `02 — Auth & Account` (`3:3`) | `3:13` A10 Admin sign in | `/admin/login` | `src/views/auth/AdminSignInView.vue` |
| `03 — Consumer App` (`3:14`) | `3:15` C01 Landing page / `3:16` C02 Home | `/` | `src/views/consumer/HomeView.vue` |
| `03 — Consumer App` (`3:14`) | `3:17` C03 Explore products | `/explore` | `src/views/consumer/ExploreView.vue` |
| `03 — Consumer App` (`3:14`) | `3:18` C04 Categories | `/categories` & `/categories/:group` | `src/views/consumer/CategoriesView.vue` |
| `03 — Consumer App` (`3:14`) | `3:19` C05 Product details | `/products/:slug` | `src/views/consumer/ProductDetailView.vue` |
| `03 — Consumer App` (`3:14`) | `3:20` C06 Store details | `/stores/:slug` | `src/views/consumer/StoreDetailView.vue` |
| `03 — Consumer App` (`3:14`) | `3:21` C07 Wishlist | `/wishlist` | `src/views/consumer/WishlistView.vue` |
| `03 — Consumer App` (`3:14`) | `3:22` C08 Shopping cart | `/cart` | `src/views/consumer/CartView.vue` |
| `03 — Consumer App` (`3:14`) | `3:23` C09 Checkout | `/checkout` | `src/views/consumer/CheckoutView.vue` |
| `03 — Consumer App` (`3:14`) | `3:24` C10 Order success | `/orders/:id/success` | `src/views/consumer/OrderSuccessView.vue` |
| `03 — Consumer App` (`3:14`) | `3:25` C11 My orders | `/orders` | `src/views/consumer/OrdersView.vue` |
| `03 — Consumer App` (`3:14`) | `3:26`–`3:28`, `3:10076` C12–C18 Order details & rating | `/orders/:id` | `src/views/consumer/OrderDetailView.vue` |
| `03 — Consumer App` (`3:14`) | `3:29` C15 Notifications | `/notifications` | `src/views/consumer/NotificationsView.vue` |
| `04 — Seller Dashboard` (`3:30`) | `3:31`–`3:36` S01–S06 Seller onboarding | `/seller/register` | `src/views/seller/SellerRegisterView.vue` |
| `04 — Seller Dashboard` (`3:30`) | `3:37` S07 Dashboard | `/seller/dashboard` | `src/views/seller/SellerDashboardView.vue` |
| `04 — Seller Dashboard` (`3:30`) | `3:38`–`3:41` S08–S11 Products & Form | `/seller/products`, `/seller/products/new`, `/seller/products/:id/edit` | `src/views/seller/SellerProductsView.vue`, `SellerProductFormView.vue` |
| `04 — Seller Dashboard` (`3:30`) | `3:42`–`3:43` S12–S13 Inventory | `/seller/inventory` | `src/views/seller/SellerInventoryView.vue` |
| `04 — Seller Dashboard` (`3:30`) | `3:44`–`3:49`, `3:10269` S14–S19, S29 Orders | `/seller/orders`, `/seller/orders/:id` | `src/views/seller/SellerOrdersView.vue`, `SellerOrderDetailView.vue` |
| `04 — Seller Dashboard` (`3:30`) | `3:50`–`3:53`, `3:10395` S20–S23, S30 Delivery & COD | `/seller/delivery` | `src/views/seller/SellerDeliveryView.vue` |
| `04 — Seller Dashboard` (`3:30`) | `3:54` S24 Sales report | `/seller/reports` | `src/views/seller/SellerReportsView.vue` |
| `04 — Seller Dashboard` (`3:30`) | `3:55` S25 Product ratings | `/seller/ratings` | `src/views/seller/SellerRatingsView.vue` |
| `04 — Seller Dashboard` (`3:30`) | `3:56`, `3:58` S26 My store & S28 Settings | `/seller/store` | `src/views/seller/SellerStoreView.vue` |
| `04 — Seller Dashboard` (`3:30`) | `3:57` S27 Notifications | `/seller/notifications` | `src/views/seller/SellerNotificationsView.vue` |
| `05 — Admin Dashboard` (`3:59`) | `3:60` D01 Overview | `/admin/dashboard` | `src/views/admin/AdminDashboardView.vue` |
| `05 — Admin Dashboard` (`3:59`) | `3:61`–`3:62` D02–D03 User management | `/admin/users` | `src/views/admin/AdminUsersView.vue` |
| `05 — Admin Dashboard` (`3:59`) | `3:63`–`3:64` D04–D05 Store management | `/admin/stores` | `src/views/admin/AdminStoresView.vue` |
| `05 — Admin Dashboard` (`3:59`) | `3:65`–`3:66` D06–D07 Product monitoring | `/admin/products` | `src/views/admin/AdminProductsView.vue` |
| `05 — Admin Dashboard` (`3:59`) | `3:67` D08 Category management | `/admin/categories` | `src/views/admin/AdminCategoriesView.vue` |
| `05 — Admin Dashboard` (`3:59`) | `3:68`–`3:69` D09–D10 Order monitoring | `/admin/orders` | `src/views/admin/AdminOrdersView.vue` |
| `05 — Admin Dashboard` (`3:59`) | `3:70`–`3:71` D11–D12 Delivery monitoring | `/admin/deliveries` | `src/views/admin/AdminDeliveriesView.vue` |
| `05 — Admin Dashboard` (`3:59`) | `3:72`–`3:73` D13–D14 Reports & complaints | `/admin/reports` | `src/views/admin/AdminReportsView.vue` |
| `05 — Admin Dashboard` (`3:59`) | `3:74` D15 Moderation history | `/admin/moderation` | `src/views/admin/AdminModerationView.vue` |
| `05 — Admin Dashboard` (`3:59`) | `3:75` D16 Audit logs | `/admin/audit-logs` | `src/views/admin/AdminAuditLogsView.vue` |
| `05 — Admin Dashboard` (`3:59`) | `3:76`–`3:78` D17–D19 Platform settings | `/admin/settings` | `src/views/admin/AdminSettingsView.vue` |
| `05 — Admin Dashboard` (`3:59`) | `3:8360` D20 Notifications | `/admin/notifications` | `src/views/admin/AdminNotificationsView.vue` |
| `06 — Responsive` (`3:79`) | `3:80`–`3:93`, `3:9503` R01–R15 | All layouts | Mobile bottom nav (`ConsumerLayout`, `SellerLayout`) & slide drawer (`AdminLayout`) |
| `08 — UI States` (`3:95`) | `3:96`–`3:104`, `3:9803`–`3:11508` E01–E09, M01–M30 | All views | `ConfirmDialog.vue`, `StatusBadge.vue`, `EmptyState.vue`, `LoadingSkeleton.vue`, `vue-sonner` |

## 3. Assets

- `src/assets/official-logo.png` (`4:2` Official WiraWarga logo)
- `src/assets/neighborhood-essentials.png` (Hero banner image)
- `src/assets/icon-eye.svg` (Password visibility toggle)
- Dynamic product/store/delivery proof images loaded from Supabase Storage (`product-images`, `store-assets`, `category-images`, `delivery-proofs` signed URLs).

## 4. Business-Rule States Added Beyond Static Frames

- **Access Restricted / Suspended screen (`/suspended`)**: displayed when `users.status === 'suspended'`.
- **Missing Admin Tariff Blocking State**: disables checkout with explicit message when `platform_settings.delivery_fee_per_km IS NULL`.
- **Missing Coordinates Blocking State**: disables checkout when either Store or selected Address lacks `latitude`/`longitude`.
- **Supabase Diagnostics Route (`/testing-api-supabase`)**: retained from initial setup for quick diagnostics.
