<script setup>
import { Star } from 'lucide-vue-next'

const props = defineProps({
  modelValue: {
    type: Number,
    default: 0,
  },
  readonly: {
    type: Boolean,
    default: false,
  },
  size: {
    type: String,
    default: 'md', // 'sm' | 'md' | 'lg'
  },
})

const emit = defineEmits(['update:modelValue'])

const sizeClass = {
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-7 h-7',
}

function selectStar(star) {
  if (props.readonly) return
  emit('update:modelValue', star)
}
</script>

<template>
  <div class="inline-flex items-center gap-1" role="group" aria-label="Star rating">
    <button
      v-for="star in 5"
      :key="star"
      type="button"
      :disabled="readonly"
      :aria-label="`Rate ${star} out of 5`"
      :class="[
        'p-0.5 bg-transparent border-0 transition-transform',
        readonly ? 'cursor-default' : 'cursor-pointer hover:scale-110',
      ]"
      @click="selectStar(star)"
    >
      <Star
        :class="[
          sizeClass[size] || sizeClass.md,
          star <= modelValue ? 'fill-golden-orange text-golden-orange' : 'text-border-subtle',
        ]"
      />
    </button>
  </div>
</template>
