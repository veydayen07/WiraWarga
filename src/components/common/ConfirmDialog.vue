<script setup>
import { ref, watch } from 'vue'
import BaseButton from '../BaseButton.vue'

const props = defineProps({
  open: {
    type: Boolean,
    default: false,
  },
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    default: '',
  },
  confirmLabel: {
    type: String,
    default: 'Confirm',
  },
  cancelLabel: {
    type: String,
    default: 'Cancel',
  },
  confirmVariant: {
    type: String,
    default: 'primary',
  },
  requireReason: {
    type: Boolean,
    default: false,
  },
  reasonLabel: {
    type: String,
    default: 'Reason',
  },
  reasonPlaceholder: {
    type: String,
    default: 'Enter a clear reason...',
  },
  loading: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['close', 'confirm'])

const reason = ref('')
const validationError = ref('')

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      reason.value = ''
      validationError.value = ''
    }
  },
)

function submit() {
  if (props.requireReason && !reason.value.trim()) {
    validationError.value = 'Please provide a reason before continuing.'
    return
  }
  validationError.value = ''
  emit('confirm', reason.value.trim())
}
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal/40"
      role="dialog"
      aria-modal="true"
      @click.self="!loading && emit('close')"
    >
      <div class="w-full max-w-100 bg-white border border-border-subtle rounded-2xl p-6 flex flex-col gap-4 shadow-lg">
        <h3 class="text-[18px] font-bold text-charcoal">{{ title }}</h3>
        <p v-if="description" class="text-[13px] leading-normal text-text-secondary">
          {{ description }}
        </p>

        <div v-if="requireReason" class="flex flex-col gap-1.5">
          <label class="text-[13px] font-semibold text-charcoal">
            {{ reasonLabel }}
          </label>
          <textarea
            v-model="reason"
            rows="3"
            :placeholder="reasonPlaceholder"
            class="w-full bg-white border border-border-subtle rounded-[10px] p-3 text-[13px] text-charcoal placeholder:text-text-muted focus:outline-none focus:border-teal"
          />
          <p v-if="validationError" class="text-[12px] text-danger">
            {{ validationError }}
          </p>
        </div>

        <slot />

        <div class="flex items-center justify-end gap-3 pt-2">
          <BaseButton variant="outline" size="sm" :disabled="loading" @click="emit('close')">
            {{ cancelLabel }}
          </BaseButton>
          <BaseButton :variant="confirmVariant" size="sm" :disabled="loading" @click="submit">
            {{ loading ? 'Processing...' : confirmLabel }}
          </BaseButton>
        </div>
      </div>
    </div>
  </Teleport>
</template>
