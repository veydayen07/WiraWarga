<script setup>
defineProps({
  variant: {
    type: String,
    default: 'primary',
    validator: (value) => ['primary', 'secondary', 'outline', 'danger'].includes(value),
  },
  type: {
    type: String,
    default: 'button',
  },
  size: {
    type: String,
    default: 'md',
    validator: (value) => ['sm', 'md'].includes(value),
  },
  fullWidth: {
    type: Boolean,
    default: false,
  },
  centered: {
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
      'inline-flex items-center gap-2 rounded-[10px] font-semibold leading-[1.5] whitespace-nowrap cursor-pointer transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed',
      size === 'sm' ? 'px-[14px] py-[8px] text-[12px]' : 'px-[20px] py-[12px] text-[14px]',
      centered ? 'justify-center text-center' : 'justify-start text-left',
      variant === 'primary'
        ? 'bg-[#007b93] text-white hover:bg-[#005b6b]'
        : variant === 'secondary'
          ? 'bg-[#edf5f6] text-[#007b93] hover:bg-[#dcecef]'
          : variant === 'danger'
            ? 'bg-[#dc2626] text-white hover:bg-[#b91c1c]'
            : 'bg-white border border-[#e2e8ea] text-[#2e3539] hover:bg-[#f8fafa]',
      fullWidth ? 'w-full' : 'w-auto',
    ]"
  >
    <slot />
  </button>
</template>
