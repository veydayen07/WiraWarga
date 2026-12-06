<script setup>
import { computed } from 'vue'
import { Line } from 'vue-chartjs'
import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Title,
  Tooltip,
} from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler)

const props = defineProps({
  labels: {
    type: Array,
    default: () => [],
  },
  values: {
    type: Array,
    default: () => [],
  },
  datasetLabel: {
    type: String,
    default: 'Value',
  },
  isCurrency: {
    type: Boolean,
    default: false,
  },
})

const chartData = computed(() => ({
  labels: props.labels,
  datasets: [
    {
      label: props.datasetLabel,
      data: props.values,
      borderColor: '#007b93',
      backgroundColor: 'rgba(0, 123, 147, 0.10)',
      borderWidth: 2.5,
      fill: true,
      tension: 0.25,
      pointRadius: 3,
      pointBackgroundColor: '#007b93',
    },
  ],
}))

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (ctx) => {
          const val = Number(ctx.parsed.y || 0)
          return props.isCurrency
            ? `${props.datasetLabel}: Rp${Math.round(val).toLocaleString('id-ID')}`
            : `${props.datasetLabel}: ${val}`
        },
      },
    },
  },
  scales: {
    x: {
      grid: { display: false },
      ticks: { color: '#68767b', font: { size: 11 } },
    },
    y: {
      beginAtZero: true,
      grid: { color: '#e2e8ea' },
      ticks: {
        color: '#68767b',
        font: { size: 11 },
        callback: (value) =>
          props.isCurrency ? `Rp${Number(value).toLocaleString('id-ID')}` : value,
      },
    },
  },
}))
</script>

<template>
  <div class="w-full h-[220px]">
    <Line v-if="labels.length" :data="chartData" :options="chartOptions" />
    <div
      v-else
      class="h-full flex items-center justify-center text-[13px] text-[#98a5a9] border border-dashed border-[#e2e8ea] rounded-[12px]"
    >
      No chart data available for this period yet.
    </div>
  </div>
</template>
