<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { toast } from 'vue-sonner'
import { Pencil, Plus } from 'lucide-vue-next'
import AdminLayout from '../../layouts/AdminLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import StatusBadge from '../../components/common/StatusBadge.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { adminService } from '../../services/admin.service'
import { catalogService } from '../../services/catalog.service'
import { getCategoryLabel } from '../../utils/categories'
import { slugify } from '../../utils/slug'
import { normalizeSupabaseError } from '../../utils/errors'

const loading = ref(true)
const categories = ref([])
const modalOpen = ref(false)
const editingId = ref(null)
const saving = ref(false)

const form = reactive({
  name: '',
  slug: '',
  category_group: 'groceries',
  description: '',
  sort_order: 1,
  is_active: true,
})

const groceries = computed(() => categories.value.filter((c) => c.category_group === 'groceries'))
const readyToEat = computed(() => categories.value.filter((c) => c.category_group === 'ready_to_eat'))

async function loadCategories() {
  loading.value = true
  try {
    categories.value = await catalogService.listCategories(true)
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingId.value = null
  form.name = ''
  form.slug = ''
  form.category_group = 'groceries'
  form.description = ''
  form.sort_order = 12
  form.is_active = true
  modalOpen.value = true
}

function openEdit(cat) {
  editingId.value = cat.id
  form.name = cat.name
  form.slug = cat.slug
  form.category_group = cat.category_group
  form.description = cat.description || ''
  form.sort_order = cat.sort_order
  form.is_active = Boolean(cat.is_active)
  modalOpen.value = true
}

async function handleSave() {
  if (!form.name.trim()) return
  const payload = {
    ...form,
    slug: form.slug.trim() || slugify(form.name),
  }
  saving.value = true
  try {
    if (editingId.value) {
      await adminService.updateCategory(editingId.value, payload)
      toast.success('Category updated.')
    } else {
      await adminService.createCategory(payload)
      toast.success('Category created.')
    }
    modalOpen.value = false
    await loadCategories()
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  } finally {
    saving.value = false
  }
}

async function toggleActive(cat) {
  try {
    await adminService.updateCategory(cat.id, {
      ...cat,
      is_active: !cat.is_active,
    })
    toast.success(`Category ${cat.is_active ? 'deactivated' : 'activated'}.`)
    await loadCategories()
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  }
}

onMounted(loadCategories)
</script>

<template>
  <AdminLayout>
    <div class="flex flex-col gap-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="text-[28px] lg:text-[32px] font-bold text-charcoal">Category Management</h1>
          <p class="text-[14px] text-text-secondary">
            Manage activation and display order for Groceries (11) and Ready to Eat (8) categories.
          </p>
        </div>
        <BaseButton variant="primary" size="sm" @click="openCreate">
          <Plus class="w-4 h-4" />
          Add Category
        </BaseButton>
      </div>

      <LoadingSkeleton v-if="loading" variant="list" :rows="4" />

      <div v-else class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section class="bg-white border border-border-subtle rounded-2xl p-6 flex flex-col gap-4">
          <h2 class="text-[18px] font-bold text-charcoal">Groceries ({{ groceries.length }})</h2>
          <div class="divide-y divide-border-subtle">
            <div v-for="cat in groceries" :key="cat.id" class="py-3 flex items-center justify-between gap-3">
              <div>
                <p class="text-[14px] font-semibold text-charcoal">
                  {{ cat.sort_order }}. {{ getCategoryLabel(cat) }}
                </p>
                <p class="text-[11px] text-text-secondary">DB: {{ cat.name }} ({{ cat.slug }})</p>
              </div>
              <div class="flex items-center gap-2">
                <StatusBadge :status="cat.is_active ? 'active' : 'inactive'" />
                <BaseButton variant="outline" size="sm" @click="toggleActive(cat)">
                  {{ cat.is_active ? 'Disable' : 'Enable' }}
                </BaseButton>
                <BaseButton variant="outline" size="sm" @click="openEdit(cat)">
                  <Pencil class="w-3.5 h-3.5" />
                </BaseButton>
              </div>
            </div>
          </div>
        </section>

        <section class="bg-white border border-border-subtle rounded-2xl p-6 flex flex-col gap-4">
          <h2 class="text-[18px] font-bold text-charcoal">Ready to Eat ({{ readyToEat.length }})</h2>
          <div class="divide-y divide-border-subtle">
            <div v-for="cat in readyToEat" :key="cat.id" class="py-3 flex items-center justify-between gap-3">
              <div>
                <p class="text-[14px] font-semibold text-charcoal">
                  {{ cat.sort_order }}. {{ getCategoryLabel(cat) }}
                </p>
                <p class="text-[11px] text-text-secondary">DB: {{ cat.name }} ({{ cat.slug }})</p>
              </div>
              <div class="flex items-center gap-2">
                <StatusBadge :status="cat.is_active ? 'active' : 'inactive'" />
                <BaseButton variant="outline" size="sm" @click="toggleActive(cat)">
                  {{ cat.is_active ? 'Disable' : 'Enable' }}
                </BaseButton>
                <BaseButton variant="outline" size="sm" @click="openEdit(cat)">
                  <Pencil class="w-3.5 h-3.5" />
                </BaseButton>
              </div>
            </div>
          </div>
        </section>
      </div>

      <Teleport to="body">
        <div
          v-if="modalOpen"
          class="fixed inset-0 z-50 bg-charcoal/40 flex items-center justify-center p-4"
          @click.self="!saving && (modalOpen = false)"
        >
          <form
            class="w-full max-w-100 bg-white border border-border-subtle rounded-2xl p-6 flex flex-col gap-4"
            @submit.prevent="handleSave"
          >
            <h3 class="text-[18px] font-bold text-charcoal">
              {{ editingId ? 'Edit Category' : 'Add Category' }}
            </h3>
            <div class="flex flex-col gap-1">
              <label class="text-[12px] font-semibold">Category Group</label>
              <select v-model="form.category_group" class="border border-border-subtle rounded-[9px] p-2.5 text-[13px]">
                <option value="groceries">Groceries</option>
                <option value="ready_to_eat">Ready to Eat</option>
              </select>
            </div>
            <div class="flex flex-col gap-1">
              <label class="text-[12px] font-semibold">Name *</label>
              <input v-model="form.name" type="text" required class="border border-border-subtle rounded-[9px] p-2.5 text-[13px]" />
            </div>
            <div class="flex flex-col gap-1">
              <label class="text-[12px] font-semibold">Slug</label>
              <input v-model="form.slug" type="text" class="border border-border-subtle rounded-[9px] p-2.5 text-[13px]" />
            </div>
            <div class="flex flex-col gap-1">
              <label class="text-[12px] font-semibold">Sort Order</label>
              <input v-model="form.sort_order" type="number" class="border border-border-subtle rounded-[9px] p-2.5 text-[13px]" />
            </div>
            <label class="inline-flex items-center gap-2 text-[13px]">
              <input v-model="form.is_active" type="checkbox" class="accent-teal" />
              Active in marketplace
            </label>
            <div class="flex justify-end gap-2 pt-2">
              <BaseButton variant="outline" size="sm" @click="modalOpen = false">Cancel</BaseButton>
              <BaseButton type="submit" variant="primary" size="sm" :disabled="saving">Save</BaseButton>
            </div>
          </form>
        </div>
      </Teleport>
    </div>
  </AdminLayout>
</template>
