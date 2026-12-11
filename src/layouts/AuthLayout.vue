<script setup>
import { RouterLink } from 'vue-router'
import officialLogo from '../assets/official-logo.png'
import neighborhoodEssentials from '../assets/neighborhood-essentials.png'

defineProps({
  headlineLine1: {
    type: String,
    default: 'Good neighbors.',
  },
  headlineLine2: {
    type: String,
    default: 'Great everyday finds.',
  },
  subheadline: {
    type: String,
    default:
      'Shop from local favorites and support the small businesses that make your neighborhood home.',
  },
  tagline: {
    type: String,
    default: 'LOCAL STORES  /  EVERYDAY ESSENTIALS  /  COD',
  },
})
</script>

<template>
  <main class="min-h-screen w-full bg-bg-app flex flex-col lg:flex-row">
    <!-- Brand story panel -->
    <section
      class="bg-light-teal flex flex-col gap-6.5 items-start justify-center p-8 sm:p-12 lg:p-16 lg:w-162.5 lg:min-h-screen shrink-0"
    >
      <RouterLink to="/" class="inline-block">
        <img
          :src="officialLogo"
          alt="WiraWarga"
          class="w-35 lg:w-41.5 h-auto object-contain"
        />
      </RouterLink>

      <h1 class="text-[32px] sm:text-[40px] lg:text-[46px] font-bold leading-[1.45] text-charcoal">
        <span class="block">{{ headlineLine1 }}</span>
        <span class="block">{{ headlineLine2 }}</span>
      </h1>

      <p class="text-[15px] lg:text-[18px] font-normal leading-normal text-text-secondary max-w-130.5">
        {{ subheadline }}
      </p>

      <div class="w-full max-w-130.5 h-55 sm:h-75 rounded-[20px] overflow-hidden shrink-0 hidden sm:block">
        <img
          :src="neighborhoodEssentials"
          alt="Fresh local groceries and neighborhood essentials"
          class="w-full h-full object-cover"
        />
      </div>

      <p class="text-[11px] font-semibold leading-normal text-teal whitespace-pre-wrap">
        {{ tagline }}
      </p>
    </section>

    <!-- Form panel -->
    <section
      class="bg-white flex-1 flex flex-col items-start justify-center p-6 sm:p-12 lg:p-20 lg:min-h-screen"
    >
      <div class="w-full max-w-157.5">
        <slot />
      </div>
    </section>
  </main>
</template>
