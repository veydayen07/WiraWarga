<script setup>
defineProps({
  variant: {
    type: String,
    default: 'primary',
    validator: (value) => ['primary', 'outline'].includes(value),
  },
  type: {
    type: String,
    default: 'button',
  },
  fullWidth: {
    type: Boolean,
    default: false,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})
</script>

<template>
  <button
    :type="type"
    :disabled="disabled"
    :class="[
      'inline-flex items-center justify-start px-[20px] py-[12px] rounded-[10px] text-[14px] font-semibold leading-[1.5] whitespace-nowrap cursor-pointer transition-colors duration-150 disabled:opacity-60 disabled:cursor-not-allowed',
      variant === 'primary'
        ? 'bg-[#007b93] text-white hover:bg-[#00667a] active:bg-[#005566]'
        : 'bg-white border border-[#e2e8ea] text-[#2e3539] hover:bg-[#f8fafa] active:bg-[#edf5f6]',
      fullWidth ? 'w-full' : 'w-auto',
    ]"
  >
    <slot />
  </button>
</template>
