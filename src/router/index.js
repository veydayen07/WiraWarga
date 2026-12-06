import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const router = createRouter({
  history: createWebHistory(),
  scrollBehavior() {
    return { top: 0 }
  },
  routes: [
    // Public & Auth
    {
      path: '/',
      name: 'home',
      component: () => import('../views/consumer/HomeView.vue'),
    },
    {
      path: '/sign-in',
      name: 'sign-in',
      component: () => import('../views/auth/SignInView.vue'),
      meta: { guestOnly: true },
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('../views/auth/RegisterView.vue'),
      meta: { guestOnly: true },
    },
    {
      path: '/forgot-password',
      name: 'forgot-password',
      component: () => import('../views/auth/ForgotPasswordView.vue'),
      meta: { guestOnly: true },
    },
    {
      path: '/reset-password',
      name: 'reset-password',
      component: () => import('../views/auth/ResetPasswordView.vue'),
    },
    {
      path: '/admin/login',
      name: 'admin-login',
      component: () => import('../views/auth/AdminSignInView.vue'),
      meta: { guestOnly: true },
    },
    {
      path: '/suspended',
      name: 'suspended',
      component: () => import('../views/auth/SuspendedView.vue'),
    },
    {
      path: '/testing-api-supabase',
      name: 'testing-api-supabase',
      component: () => import('../views/TestingApiSupabaseView.vue'),
    },

    // Consumer Marketplace
    {
      path: '/explore',
      name: 'explore',
      component: () => import('../views/consumer/ExploreView.vue'),
    },
    {
      path: '/categories/:group?',
      name: 'categories',
      component: () => import('../views/consumer/CategoriesView.vue'),
    },
    {
      path: '/products/:slug',
      name: 'product-detail',
      component: () => import('../views/consumer/ProductDetailView.vue'),
    },
    {
      path: '/stores/:slug',
      name: 'store-detail',
      component: () => import('../views/consumer/StoreDetailView.vue'),
    },
    {
      path: '/wishlist',
      name: 'wishlist',
      component: () => import('../views/consumer/WishlistView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/cart',
      name: 'cart',
      component: () => import('../views/consumer/CartView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/checkout',
      name: 'checkout',
      component: () => import('../views/consumer/CheckoutView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/orders',
      name: 'orders',
      component: () => import('../views/consumer/OrdersView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/orders/:id/success',
      name: 'order-success',
      component: () => import('../views/consumer/OrderSuccessView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/orders/:id',
      name: 'order-detail',
      component: () => import('../views/consumer/OrderDetailView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/profile',
      name: 'profile',
      component: () => import('../views/consumer/ProfileView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/settings',
      name: 'account-settings',
      component: () => import('../views/consumer/AccountSettingsView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/addresses',
      name: 'addresses',
      component: () => import('../views/consumer/AddressesView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/notifications',
      name: 'notifications',
      component: () => import('../views/consumer/NotificationsView.vue'),
      meta: { requiresAuth: true },
    },

    // Seller Workspace
    {
      path: '/seller/register',
      name: 'seller-register',
      component: () => import('../views/seller/SellerRegisterView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/seller/dashboard',
      name: 'seller-dashboard',
      component: () => import('../views/seller/SellerDashboardView.vue'),
      meta: { requiresAuth: true, requiresSeller: true },
    },
    {
      path: '/seller/products',
      name: 'seller-products',
      component: () => import('../views/seller/SellerProductsView.vue'),
      meta: { requiresAuth: true, requiresSeller: true },
    },
    {
      path: '/seller/products/new',
      name: 'seller-product-new',
      component: () => import('../views/seller/SellerProductFormView.vue'),
      meta: { requiresAuth: true, requiresSeller: true },
    },
    {
      path: '/seller/products/:id/edit',
      name: 'seller-product-edit',
      component: () => import('../views/seller/SellerProductFormView.vue'),
      meta: { requiresAuth: true, requiresSeller: true },
    },
    {
      path: '/seller/inventory',
      name: 'seller-inventory',
      component: () => import('../views/seller/SellerInventoryView.vue'),
      meta: { requiresAuth: true, requiresSeller: true },
    },
    {
      path: '/seller/orders',
      name: 'seller-orders',
      component: () => import('../views/seller/SellerOrdersView.vue'),
      meta: { requiresAuth: true, requiresSeller: true },
    },
    {
      path: '/seller/orders/:id',
      name: 'seller-order-detail',
      component: () => import('../views/seller/SellerOrderDetailView.vue'),
      meta: { requiresAuth: true, requiresSeller: true },
    },
    {
      path: '/seller/delivery',
      name: 'seller-delivery',
      component: () => import('../views/seller/SellerDeliveryView.vue'),
      meta: { requiresAuth: true, requiresSeller: true },
    },
    {
      path: '/seller/reports',
      name: 'seller-reports',
      component: () => import('../views/seller/SellerReportsView.vue'),
      meta: { requiresAuth: true, requiresSeller: true },
    },
    {
      path: '/seller/ratings',
      name: 'seller-ratings',
      component: () => import('../views/seller/SellerRatingsView.vue'),
      meta: { requiresAuth: true, requiresSeller: true },
    },
    {
      path: '/seller/store',
      name: 'seller-store',
      component: () => import('../views/seller/SellerStoreView.vue'),
      meta: { requiresAuth: true, requiresSeller: true },
    },
    {
      path: '/seller/notifications',
      name: 'seller-notifications',
      component: () => import('../views/seller/SellerNotificationsView.vue'),
      meta: { requiresAuth: true, requiresSeller: true },
    },

    // Admin Workspace
    {
      path: '/admin/dashboard',
      name: 'admin-dashboard',
      component: () => import('../views/admin/AdminDashboardView.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: '/admin/users',
      name: 'admin-users',
      component: () => import('../views/admin/AdminUsersView.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: '/admin/stores',
      name: 'admin-stores',
      component: () => import('../views/admin/AdminStoresView.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: '/admin/products',
      name: 'admin-products',
      component: () => import('../views/admin/AdminProductsView.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: '/admin/categories',
      name: 'admin-categories',
      component: () => import('../views/admin/AdminCategoriesView.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: '/admin/orders',
      name: 'admin-orders',
      component: () => import('../views/admin/AdminOrdersView.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: '/admin/deliveries',
      name: 'admin-deliveries',
      component: () => import('../views/admin/AdminDeliveriesView.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: '/admin/reports',
      name: 'admin-reports',
      component: () => import('../views/admin/AdminReportsView.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: '/admin/moderation',
      name: 'admin-moderation',
      component: () => import('../views/admin/AdminModerationView.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: '/admin/audit-logs',
      name: 'admin-audit-logs',
      component: () => import('../views/admin/AdminAuditLogsView.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: '/admin/settings',
      name: 'admin-settings',
      component: () => import('../views/admin/AdminSettingsView.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
    },
    {
      path: '/admin/notifications',
      name: 'admin-notifications',
      component: () => import('../views/admin/AdminNotificationsView.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
    },

    // Fallback
    {
      path: '/:pathMatch(.*)*',
      redirect: '/',
    },
  ],
})

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (!auth.initialized) {
    await auth.init()
  }

  if (auth.isAuthenticated && auth.isSuspended && to.name !== 'suspended') {
    return { name: 'suspended' }
  }

  if (to.meta.guestOnly && auth.isAuthenticated) {
    if (auth.isAdmin && to.name === 'admin-login') {
      return { name: 'admin-dashboard' }
    }
    return { name: 'home' }
  }

  if (to.meta.requiresAuth && !auth.isAuthenticated) {
    return {
      name: to.meta.requiresAdmin ? 'admin-login' : 'sign-in',
      query: { redirect: to.fullPath },
    }
  }

  if (to.meta.requiresSeller && !auth.isSeller) {
    return { name: 'seller-register' }
  }

  if (to.meta.requiresAdmin && !auth.isAdmin) {
    return { name: 'home' }
  }

  return true
})

export default router
