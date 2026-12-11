<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import BaseButton from '../components/BaseButton.vue'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || ''
const hasAnonKey = Boolean(import.meta.env.VITE_SUPABASE_ANON_KEY)

const status = ref('idle') // 'idle' | 'loading' | 'connected' | 'error'
const latencyMs = ref(null)
const errorMessage = ref('')
const checks = ref({
  env: { ok: isSupabaseConfigured, detail: '' },
  rest: { ok: false, detail: '' },
  auth: { ok: false, detail: '' },
})
const lastCheckedAt = ref('')

async function testConnection() {
  status.value = 'loading'
  errorMessage.value = ''
  latencyMs.value = null

  checks.value = {
    env: {
      ok: isSupabaseConfigured,
      detail: isSupabaseConfigured
        ? `URL (${supabaseUrl}) & Anon Key terdeteksi`
        : 'VITE_SUPABASE_URL atau VITE_SUPABASE_ANON_KEY belum diatur di .env',
    },
    rest: { ok: false, detail: 'Menunggu pengecekan...' },
    auth: { ok: false, detail: 'Menunggu pengecekan...' },
  }

  if (!isSupabaseConfigured || !supabase) {
    status.value = 'error'
    errorMessage.value = 'Konfigurasi Supabase di file .env belum lengkap.'
    lastCheckedAt.value = new Date().toLocaleTimeString('id-ID')
    return
  }

  const start = performance.now()

  try {
    // 1. Cek endpoint Auth Settings Supabase (validasi URL & Publishable/Anon Key)
    const authSettingsResponse = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      method: 'GET',
      headers: {
        apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
      },
    })

    if (!authSettingsResponse.ok) {
      throw new Error(`API Supabase mengembalikan status HTTP ${authSettingsResponse.status}`)
    }

    checks.value.rest = {
      ok: true,
      detail: `API Gateway & Auth Settings merespons (HTTP ${authSettingsResponse.status})`,
    }

    // 2. Cek Supabase Auth client
    const { data, error: authError } = await supabase.auth.getSession()
    if (authError) {
      throw authError
    }

    checks.value.auth = {
      ok: true,
      detail: data.session
        ? `Auth API aktif (session login ditemukan: ${data.session.user?.email || 'user'})`
        : 'Auth API aktif (belum ada user yang login)',
    }

    latencyMs.value = Math.round(performance.now() - start)
    status.value = 'connected'
  } catch (err) {
    latencyMs.value = Math.round(performance.now() - start)
    status.value = 'error'
    errorMessage.value = err?.message || 'Gagal terhubung ke server Supabase.'

    if (!checks.value.rest.ok) {
      checks.value.rest = { ok: false, detail: errorMessage.value }
    }
    if (!checks.value.auth.ok) {
      checks.value.auth = { ok: false, detail: errorMessage.value }
    }
  } finally {
    lastCheckedAt.value = new Date().toLocaleTimeString('id-ID')
  }
}

onMounted(() => {
  testConnection()
})
</script>

<template>
  <main class="min-h-screen w-full bg-bg-app flex items-center justify-center p-6 sm:p-10">
    <section class="w-full max-w-170 bg-white border border-border-subtle rounded-[20px] p-8 sm:p-10 flex flex-col gap-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p class="text-[11px] font-semibold uppercase tracking-wider text-teal">
            Diagnostics
          </p>
          <h1 class="text-[28px] font-bold leading-[1.3] text-charcoal mt-1">
            Testing API Supabase
          </h1>
        </div>

        <span
          :class="[
            'inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[13px] font-semibold',
            status === 'connected'
              ? 'bg-[#e6f6f0] text-[#0f7b53]'
              : status === 'error'
                ? 'bg-[#fdecec] text-[#b42318]'
                : 'bg-light-teal text-teal',
          ]"
        >
          <span
            :class="[
              'w-2.5 h-2.5 rounded-full',
              status === 'connected'
                ? 'bg-[#12b76a]'
                : status === 'error'
                  ? 'bg-[#f04438]'
                  : 'bg-teal animate-pulse',
            ]"
          />
          {{
            status === 'connected'
              ? 'Terkoneksi'
              : status === 'error'
                ? 'Gagal Terkoneksi'
                : 'Menguji Koneksi...'
          }}
        </span>
      </div>

      <p class="text-[14px] leading-normal text-text-secondary">
        Halaman ini memverifikasi apakah konfigurasi environment dan endpoint API Supabase pada project ini sudah terhubung dengan benar.
      </p>

      <!-- Detail hasil pengecekan -->
      <div class="flex flex-col gap-3">
        <div class="border border-border-subtle rounded-xl p-4 flex items-start justify-between gap-4">
          <div>
            <p class="text-[13px] font-semibold text-charcoal">1. Environment Variables (.env)</p>
            <p class="text-[13px] text-text-secondary mt-0.5">
              {{ checks.env.detail || (hasAnonKey ? 'Memeriksa...' : 'Tidak ditemukan') }}
            </p>
          </div>
          <span
            :class="[
              'text-[12px] font-semibold px-2.5 py-1 rounded-md shrink-0',
              checks.env.ok ? 'bg-[#e6f6f0] text-[#0f7b53]' : 'bg-[#fdecec] text-[#b42318]',
            ]"
          >
            {{ checks.env.ok ? 'OK' : 'Error' }}
          </span>
        </div>

        <div class="border border-border-subtle rounded-xl p-4 flex items-start justify-between gap-4">
          <div>
            <p class="text-[13px] font-semibold text-charcoal">2. Supabase API Gateway</p>
            <p class="text-[13px] text-text-secondary mt-0.5">{{ checks.rest.detail }}</p>
          </div>
          <span
            :class="[
              'text-[12px] font-semibold px-2.5 py-1 rounded-md shrink-0',
              status === 'loading'
                ? 'bg-light-teal text-teal'
                : checks.rest.ok
                  ? 'bg-[#e6f6f0] text-[#0f7b53]'
                  : 'bg-[#fdecec] text-[#b42318]',
            ]"
          >
            {{ status === 'loading' ? '...' : checks.rest.ok ? 'OK' : 'Gagal' }}
          </span>
        </div>

        <div class="border border-border-subtle rounded-xl p-4 flex items-start justify-between gap-4">
          <div>
            <p class="text-[13px] font-semibold text-charcoal">3. Supabase Auth Client</p>
            <p class="text-[13px] text-text-secondary mt-0.5">{{ checks.auth.detail }}</p>
          </div>
          <span
            :class="[
              'text-[12px] font-semibold px-2.5 py-1 rounded-md shrink-0',
              status === 'loading'
                ? 'bg-light-teal text-teal'
                : checks.auth.ok
                  ? 'bg-[#e6f6f0] text-[#0f7b53]'
                  : 'bg-[#fdecec] text-[#b42318]',
            ]"
          >
            {{ status === 'loading' ? '...' : checks.auth.ok ? 'OK' : 'Gagal' }}
          </span>
        </div>
      </div>

      <p
        v-if="errorMessage"
        role="alert"
        class="text-[13px] text-[#b42318] bg-[#fdecec] border border-[#fecdca] rounded-[10px] p-3.5"
      >
        {{ errorMessage }}
      </p>

      <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border-subtle">
        <div class="text-[12px] text-text-secondary">
          <span v-if="latencyMs !== null">Latensi: {{ latencyMs }} ms</span>
          <span v-if="latencyMs !== null && lastCheckedAt"> · </span>
          <span v-if="lastCheckedAt">Terakhir dicek: {{ lastCheckedAt }}</span>
        </div>

        <div class="flex items-center gap-3">
          <RouterLink
            to="/"
            class="text-[13px] font-semibold text-text-secondary hover:text-charcoal transition-colors"
          >
            Kembali ke Sign In
          </RouterLink>
          <BaseButton
            variant="primary"
            :disabled="status === 'loading'"
            @click="testConnection"
          >
            {{ status === 'loading' ? 'Menguji...' : 'Uji Koneksi Ulang' }}
          </BaseButton>
        </div>
      </div>
    </section>
  </main>
</template>
