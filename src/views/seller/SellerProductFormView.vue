<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { toast } from 'vue-sonner'
import { Star, Trash2, Upload } from 'lucide-vue-next'
import SellerLayout from '../../layouts/SellerLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import { catalogService } from '../../services/catalog.service'
import { sellerService } from '../../services/seller.service'
import { useAuthStore } from '../../stores/auth'
import { getCategoryGroupLabel, getCategoryLabel } from '../../utils/categories'
import { slugify } from '../../utils/slug'
import { normalizeSupabaseError } from '../../utils/errors'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const isEdit = computed(() => Boolean(route.params.id))
const loading = ref(true)
const saving = ref(false)
const uploading = ref(false)
const categories = ref([])
const existingImages = ref([])
const pendingFiles = ref([])

const form = reactive({
  name: '',
  slug: '',
  category_id: '',
  description: '',
  price: '',
  stock_on_hand: 10,
  low_stock_threshold: 5,
  weight_gram: '',
  status: 'active',
})

watch(
  () => form.name,
  (val) => {
    if (!isEdit.value) {
      form.slug = slugify(val)
    }
  },
)

onMounted(async () => {
  loading.value = true
  try {
    categories.value = await catalogService.listCategories()
    if (!isEdit.value && categories.value[0]) {
      form.category_id = categories.value[0].id
    }

    if (isEdit.value && auth.store?.id) {
      const prod = await sellerService.getSellerProduct(auth.store.id, String(route.params.id))
      if (!prod) {
        toast.error('Product not found.')
        router.replace('/seller/products')
        return
      }
      form.name = prod.name
      form.slug = prod.slug
      form.category_id = prod.category_id
      form.description = prod.description || ''
      form.price = prod.price
      form.stock_on_hand = prod.stock_on_hand
      form.low_stock_threshold = prod.low_stock_threshold
      form.weight_gram = prod.weight_gram ?? ''
      form.status = prod.status
      existingImages.value = prod.images || []
    }
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  } finally {
    loading.value = false
  }
})

async function handleSave() {
  if (!auth.store?.id) return
  if (!form.name.trim() || !form.slug.trim() || !form.category_id || form.price === '') {
    toast.error('Please fill in all required product fields.')
    return
  }

  saving.value = true
  try {
    let productId = isEdit.value ? String(route.params.id) : null
    if (isEdit.value) {
      await sellerService.updateSellerProduct(auth.store.id, productId, form)
    } else {
      const created = await sellerService.createSellerProduct(auth.store.id, form)
      productId = created.id
    }

    if (pendingFiles.value.length && productId) {
      for (let i = 0; i < pendingFiles.value.length; i++) {
        const shouldBePrimary = existingImages.value.length === 0 && i === 0
        await sellerService.uploadProductImage(auth.store.id, productId, pendingFiles.value[i], shouldBePrimary)
      }
    }

    toast.success(isEdit.value ? 'Product updated.' : 'Product created!')
    router.push('/seller/products')
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Failed to save product.'))
  } finally {
    saving.value = false
  }
}

async function handleImmediateUpload(e) {
  const files = Array.from(e.target.files || [])
  if (!files.length) return
  if (!isEdit.value) {
    pendingFiles.value = [...pendingFiles.value, ...files]
    toast.success(`${files.length} image(s) queued for upload on save.`)
    return
  }
  uploading.value = true
  try {
    for (let i = 0; i < files.length; i++) {
      const isPrimary = existingImages.value.length === 0 && i === 0
      const uploaded = await sellerService.uploadProductImage(
        auth.store.id,
        String(route.params.id),
        files[i],
        isPrimary,
      )
      existingImages.value.push(uploaded)
    }
    toast.success('Image(s) uploaded.')
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  } finally {
    uploading.value = false
  }
}

async function handleSetPrimary(img) {
  try {
    await sellerService.setPrimaryProductImage(String(route.params.id), img.id)
    existingImages.value = existingImages.value.map((i) => ({ ...i, is_primary: i.id === img.id }))
    toast.success('Primary image updated.')
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  }
}

async function handleDeleteImage(img) {
  try {
    await sellerService.deleteProductImage(img.id, img.image_path)
    existingImages.value = existingImages.value.filter((i) => i.id !== img.id)
    toast.success('Image removed.')
  } catch (err) {
    toast.error(normalizeSupabaseError(err))
  }
}
</script>

<template>
  <SellerLayout>
    <div class="max-w-220 flex flex-col gap-6">
      <div>
        <RouterLink to="/seller/products" class="text-[12px] font-semibold text-teal hover:underline">
          ← Back to Products
        </RouterLink>
        <h1 class="text-[28px] lg:text-[32px] font-bold text-charcoal mt-1">
          {{ isEdit ? 'Edit Product' : 'Add Product' }}
        </h1>
      </div>

      <LoadingSkeleton v-if="loading" variant="list" :rows="3" />

      <form
        v-else
        class="bg-white border border-border-subtle rounded-2xl p-6 sm:p-8 flex flex-col gap-5"
        @submit.prevent="handleSave"
      >
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div class="flex flex-col gap-1.5">
            <label class="text-[13px] font-semibold text-charcoal">Product Name *</label>
            <input
              v-model="form.name"
              type="text"
              required
              placeholder="Beras Pandan Wangi 5 kg"
              class="border border-border-subtle rounded-[9px] p-3 text-[14px]"
            />
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-[13px] font-semibold text-charcoal">URL Slug *</label>
            <input
              v-model="form.slug"
              type="text"
              required
              class="border border-border-subtle rounded-[9px] p-3 text-[14px] bg-bg-app"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div class="flex flex-col gap-1.5">
            <label class="text-[13px] font-semibold text-charcoal">Category *</label>
            <select
              v-model="form.category_id"
              required
              class="border border-border-subtle rounded-[9px] p-3 text-[14px] bg-white"
            >
              <option v-for="cat in categories" :key="cat.id" :value="cat.id">
                {{ getCategoryGroupLabel(cat.category_group) }} — {{ getCategoryLabel(cat) }}
              </option>
            </select>
          </div>
          <div class="flex flex-col gap-1.5">
            <label class="text-[13px] font-semibold text-charcoal">Status</label>
            <select
              v-model="form.status"
              :disabled="['under_review', 'rejected', 'hidden'].includes(form.status)"
              class="border border-border-subtle rounded-[9px] p-3 text-[14px] bg-white"
            >
              <option value="active">Active (Published)</option>
              <option value="draft">Draft (Hidden from catalog)</option>
              <option v-if="['under_review', 'rejected', 'hidden'].includes(form.status)" :value="form.status">
                {{ form.status }} (Moderated by Admin)
              </option>
            </select>
          </div>
        </div>

        <div class="flex flex-col gap-1.5">
          <label class="text-[13px] font-semibold text-charcoal">Description</label>
          <textarea
            v-model="form.description"
            rows="3"
            placeholder="Describe ingredients, portion size, or freshness details..."
            class="border border-border-subtle rounded-[9px] p-3 text-[14px]"
          />
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div class="flex flex-col gap-1.5">
            <label class="text-[13px] font-semibold text-charcoal">Price (IDR) *</label>
            <input
              v-model="form.price"
              type="number"
              min="0"
              required
              class="border border-border-subtle rounded-[9px] p-3 text-[14px]"
            />
          </div>

          <div class="flex flex-col gap-1.5">
            <label class="text-[13px] font-semibold text-charcoal">
              {{ isEdit ? 'Stock on Hand (via Inventory)' : 'Initial Stock *' }}
            </label>
            <input
              v-model="form.stock_on_hand"
              type="number"
              min="0"
              :disabled="isEdit"
              required
              class="border border-border-subtle rounded-[9px] p-3 text-[14px] disabled:bg-bg-app"
            />
          </div>

          <div class="flex flex-col gap-1.5">
            <label class="text-[13px] font-semibold text-charcoal">Low Stock Threshold</label>
            <input
              v-model="form.low_stock_threshold"
              type="number"
              min="0"
              required
              class="border border-border-subtle rounded-[9px] p-3 text-[14px]"
            />
          </div>

          <div class="flex flex-col gap-1.5">
            <label class="text-[13px] font-semibold text-charcoal">Weight (gram, optional)</label>
            <input
              v-model="form.weight_gram"
              type="number"
              min="0"
              class="border border-border-subtle rounded-[9px] p-3 text-[14px]"
            />
          </div>
        </div>

        <!-- Product Images -->
        <div class="border border-border-subtle rounded-xl p-4 flex flex-col gap-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p class="text-[13px] font-bold text-charcoal">Product Images</p>
              <p class="text-[12px] text-text-secondary">JPG, PNG, or WEBP up to 5 MB each.</p>
            </div>
            <label class="inline-flex items-center gap-2 px-3.5 py-2 rounded-[10px] bg-light-teal text-teal text-[12px] font-semibold cursor-pointer">
              <Upload class="w-4 h-4" />
              {{ uploading ? 'Uploading...' : 'Attach Images' }}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                class="hidden"
                @change="handleImmediateUpload"
              />
            </label>
          </div>

          <div v-if="existingImages.length" class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div
              v-for="img in existingImages"
              :key="img.id"
              class="border border-border-subtle rounded-[10px] overflow-hidden bg-bg-app"
            >
              <img :src="img.publicUrl" alt="" class="w-full h-24 object-cover" />
              <div class="p-2 flex items-center justify-between gap-1 text-[11px]">
                <button
                  type="button"
                  :class="[
                    'inline-flex items-center gap-1 border-0 bg-transparent cursor-pointer font-semibold',
                    img.is_primary ? 'text-golden-orange' : 'text-text-secondary',
                  ]"
                  @click="handleSetPrimary(img)"
                >
                  <Star class="w-3 h-3" />
                  {{ img.is_primary ? 'Primary' : 'Set primary' }}
                </button>
                <button
                  type="button"
                  class="text-danger border-0 bg-transparent cursor-pointer"
                  @click="handleDeleteImage(img)"
                >
                  <Trash2 class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <p v-if="!isEdit && pendingFiles.length" class="text-[12px] text-teal">
            {{ pendingFiles.length }} file(s) selected: {{ pendingFiles.map((f) => f.name).join(', ') }}
          </p>
        </div>

        <div class="flex justify-end gap-3">
          <RouterLink to="/seller/products">
            <BaseButton variant="outline">Cancel</BaseButton>
          </RouterLink>
          <BaseButton type="submit" variant="primary" :disabled="saving">
            {{ saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Product' }}
          </BaseButton>
        </div>
      </form>
    </div>
  </SellerLayout>
</template>
