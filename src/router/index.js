import { createRouter, createWebHistory } from 'vue-router'
import SignInView from '../views/SignInView.vue'
import TestingApiSupabaseView from '../views/TestingApiSupabaseView.vue'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      name: 'sign-in',
      component: SignInView,
    },
    {
      path: '/testing-api-supabase',
      name: 'testing-api-supabase',
      component: TestingApiSupabaseView,
    },
  ],
})

export default router
