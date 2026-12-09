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
      'inline-flex items-center gap-2 rounded-[10px] font-semibold leading-normal whitespace-nowrap cursor-pointer transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed',
      size === 'sm' ? 'px-3.5 py-2 text-[12px]' : 'px-5 py-3 text-[14px]',
      centered ? 'justify-center text-center' : 'justify-start text-left',
      variant === 'primary'
        ? 'bg-teal text-white hover:bg-deep-teal'
        : variant === 'secondary'
          ? 'bg-light-teal text-teal hover:bg-[#dcecef]'
          : variant === 'danger'
            ? 'bg-danger text-white hover:bg-[#b91c1c]'
            : 'bg-white border border-border-subtle text-charcoal hover:bg-bg-app',
      fullWidth ? 'w-full' : 'w-auto',
    ]"
  >
    <slot />
  </button>
</template>
