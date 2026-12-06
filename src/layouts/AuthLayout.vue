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
  <main class="min-h-screen w-full bg-[#f8fafa] flex flex-col lg:flex-row">
    <!-- Brand story panel -->
    <section
      class="bg-[#edf5f6] flex flex-col gap-[26px] items-start justify-center p-8 sm:p-12 lg:p-[64px] lg:w-[650px] lg:min-h-screen shrink-0"
    >
      <RouterLink to="/" class="inline-block">
        <img
          :src="officialLogo"
          alt="WiraWarga"
          class="w-[140px] lg:w-[166px] h-auto object-contain"
        />
      </RouterLink>

      <h1 class="text-[32px] sm:text-[40px] lg:text-[46px] font-bold leading-[1.45] text-[#2e3539]">
        <span class="block">{{ headlineLine1 }}</span>
        <span class="block">{{ headlineLine2 }}</span>
      </h1>

      <p class="text-[15px] lg:text-[18px] font-normal leading-[1.5] text-[#68767b] max-w-[522px]">
        {{ subheadline }}
      </p>

      <div class="w-full max-w-[522px] h-[220px] sm:h-[300px] rounded-[20px] overflow-hidden shrink-0 hidden sm:block">
        <img
          :src="neighborhoodEssentials"
          alt="Fresh local groceries and neighborhood essentials"
          class="w-full h-full object-cover"
        />
      </div>

      <p class="text-[11px] font-semibold leading-[1.5] text-[#007b93] whitespace-pre-wrap">
        {{ tagline }}
      </p>
    </section>

    <!-- Form panel -->
    <section
      class="bg-white flex-1 flex flex-col items-start justify-center p-6 sm:p-12 lg:p-[80px] lg:min-h-screen"
    >
      <div class="w-full max-w-[630px]">
        <slot />
      </div>
    </section>
  </main>
</template>
