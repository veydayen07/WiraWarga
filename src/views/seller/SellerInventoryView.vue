<script setup>
import { onMounted, ref } from 'vue'
import { toast } from 'vue-sonner'
import { AlertTriangle, Box, Sliders } from 'lucide-vue-next'
import SellerLayout from '../../layouts/SellerLayout.vue'
import BaseButton from '../../components/BaseButton.vue'
import LoadingSkeleton from '../../components/common/LoadingSkeleton.vue'
import EmptyState from '../../components/common/EmptyState.vue'
import { sellerService } from '../../services/seller.service'
import { useAuthStore } from '../../stores/auth'
import { formatDate } from '../../utils/currency'
import { normalizeSupabaseError } from '../../utils/errors'

const auth = useAuthStore()
const loading = ref(true)
const products = ref([])
const movements = ref([])

const adjustTarget = ref(null)
const newStock = ref(0)
const adjustNotes = ref('')
const saving = ref(false)

async function loadInventory() {
  if (!auth.store?.id) return
  loading.value = true
  try {
    const prods = await sellerService.listSellerProducts(auth.store.id)
    products.value = prods
    movements.value = await sellerService.listInventoryMovements(prods.map((p) => p.id))
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Failed to load inventory.'))
  } finally {
    loading.value = false
  }
}

function openAdjust(product) {
  adjustTarget.value = product
  newStock.value = product.stock_on_hand
  adjustNotes.value = ''
}

async function submitAdjust() {
  if (!adjustTarget.value) return
  if (Number(newStock.value) < Number(adjustTarget.value.reserved_stock)) {
    toast.error('New physical stock cannot be lower than reserved stock.')
    return
  }
  saving.value = true
  try {
    await sellerService.adjustStock(adjustTarget.value.id, newStock.value, adjustNotes.value.trim())
    adjustTarget.value = null
    toast.success('Stock updated securely via inventory RPC.')
    await loadInventory()
  } catch (err) {
    toast.error(normalizeSupabaseError(err, 'Unable to adjust stock.'))
  } finally {
    saving.value = false
  }
}

onMounted(loadInventory)
</script>

<template>
  <SellerLayout>
    <div class="flex flex-col gap-6">
      <div>
        <h1 class="text-[28px] lg:text-[32px] font-bold text-charcoal">Inventory</h1>
        <p class="text-[14px] text-text-secondary">
          Available Stock = Stock on Hand − Reserved Stock. All stock adjustments are recorded atomically.
        </p>
      </div>

      <LoadingSkeleton v-if="loading" variant="list" :rows="4" />

      <template v-else>
        <section v-if="products.length" class="bg-white border border-border-subtle rounded-2xl p-5 sm:p-6">
          <h2 class="text-[18px] font-bold text-charcoal mb-4">Stock Levels</h2>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-[13px] border-collapse">
              <thead>
                <tr class="bg-light-teal text-text-secondary text-[12px]">
                  <th class="p-3 rounded-l-lg">Product</th>
                  <th class="p-3">On Hand</th>
                  <th class="p-3">Reserved</th>
                  <th class="p-3">Available</th>
                  <th class="p-3">Threshold</th>
                  <th class="p-3 rounded-r-lg text-right">Action</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border-subtle">
                <tr v-for="p in products" :key="p.id">
                  <td class="p-3 font-semibold text-charcoal">
                    <div class="flex items-center gap-2">
                      <span>{{ p.name }}</span>
                      <span
                        v-if="Number(p.available_stock) <= Number(p.low_stock_threshold)"
                        class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-warm-gold text-warning text-[10px] font-bold"
                      >
                        <AlertTriangle class="w-3 h-3" /> Low
                      </span>
                    </div>
                  </td>
                  <td class="p-3">{{ p.stock_on_hand }}</td>
                  <td class="p-3 text-warning">{{ p.reserved_stock }}</td>
                  <td class="p-3 font-bold text-teal">{{ p.available_stock }}</td>
                  <td class="p-3 text-text-secondary">{{ p.low_stock_threshold }}</td>
                  <td class="p-3 text-right">
                    <BaseButton variant="secondary" size="sm" @click="openAdjust(p)">
                      <Sliders class="w-3.5 h-3.5" />
                      Restock / Adjust
                    </BaseButton>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <EmptyState
          v-else
          :icon="Box"
          title="No inventory items yet"
          description="Create products first to track stock levels and movement history."
        />

        <!-- Inventory Movement History -->
        <section class="bg-white border border-border-subtle rounded-2xl p-5 sm:p-6">
          <h2 class="text-[18px] font-bold text-charcoal mb-4">Inventory Movement History</h2>
          <div v-if="movements.length" class="overflow-x-auto">
            <table class="w-full text-left text-[12px] border-collapse">
              <thead>
                <tr class="bg-light-teal text-text-secondary">
                  <th class="p-3 rounded-l-lg">Time</th>
                  <th class="p-3">Product</th>
                  <th class="p-3">Type</th>
                  <th class="p-3">Stock</th>
                  <th class="p-3">Reserved</th>
                  <th class="p-3 rounded-r-lg">Notes</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-border-subtle">
                <tr v-for="m in movements" :key="m.id">
                  <td class="p-3 text-text-secondary">{{ formatDate(m.created_at, true) }}</td>
                  <td class="p-3 font-semibold text-charcoal">{{ m.products?.name || 'Product' }}</td>
                  <td class="p-3 capitalize font-semibold text-teal">{{ m.movement_type }}</td>
                  <td class="p-3">{{ m.stock_before }} → {{ m.stock_after }}</td>
                  <td class="p-3">{{ m.reserved_before }} → {{ m.reserved_after }}</td>
                  <td class="p-3 text-text-secondary">{{ m.notes || '—' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p v-else class="text-[13px] text-text-secondary">No inventory movements recorded yet.</p>
        </section>
      </template>

      <!-- Adjust Stock Modal -->
      <Teleport to="body">
        <div
          v-if="adjustTarget"
          class="fixed inset-0 z-50 bg-charcoal/40 flex items-center justify-center p-4"
          @click.self="!saving && (adjustTarget = null)"
        >
          <form
            class="w-full max-w-105 bg-white border border-border-subtle rounded-2xl p-6 flex flex-col gap-4"
            @submit.prevent="submitAdjust"
          >
            <h3 class="text-[18px] font-bold text-charcoal">Adjust Stock: {{ adjustTarget.name }}</h3>
            <p class="text-[12px] text-text-secondary">
              Current on hand: {{ adjustTarget.stock_on_hand }} · Reserved: {{ adjustTarget.reserved_stock }}
            </p>
            <div class="flex flex-col gap-1.5">
              <label class="text-[13px] font-semibold text-charcoal">New Stock on Hand *</label>
              <input
                v-model="newStock"
                type="number"
                :min="adjustTarget.reserved_stock"
                required
                class="border border-border-subtle rounded-[9px] p-3 text-[14px]"
              />
            </div>
            <div class="flex flex-col gap-1.5">
              <label class="text-[13px] font-semibold text-charcoal">Reason / Notes</label>
              <input
                v-model="adjustNotes"
                type="text"
                placeholder="Morning restock or physical count correction"
                class="border border-border-subtle rounded-[9px] p-3 text-[14px]"
              />
            </div>
            <div class="flex justify-end gap-2 pt-2">
              <BaseButton variant="outline" size="sm" :disabled="saving" @click="adjustTarget = null">
                Cancel
              </BaseButton>
              <BaseButton type="submit" variant="primary" size="sm" :disabled="saving">
                {{ saving ? 'Updating...' : 'Save Stock' }}
              </BaseButton>
            </div>
          </form>
        </div>
      </Teleport>
    </div>
  </SellerLayout>
</template>
