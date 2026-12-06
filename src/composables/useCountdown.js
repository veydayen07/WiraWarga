import { computed, onUnmounted, ref, watch } from 'vue'

/**
 * Informational UI countdown driven by database pending_expires_at timestamp.
 * Server timestamp remains authoritative.
 */
export function useCountdown(targetIsoRef) {
  const nowMs = ref(Date.now())
  let timer = null

  function start() {
    if (timer) clearInterval(timer)
    timer = setInterval(() => {
      nowMs.value = Date.now()
    }, 1000)
  }

  watch(
    targetIsoRef,
    (val) => {
      if (val) {
        nowMs.value = Date.now()
        start()
      } else if (timer) {
        clearInterval(timer)
        timer = null
      }
    },
    { immediate: true },
  )

  onUnmounted(() => {
    if (timer) clearInterval(timer)
  })

  const remainingMs = computed(() => {
    if (!targetIsoRef.value) return 0
    const end = new Date(targetIsoRef.value).getTime()
    if (Number.isNaN(end)) return 0
    return Math.max(0, end - nowMs.value)
  })

  const isExpired = computed(() => Boolean(targetIsoRef.value) && remainingMs.value <= 0)
  const isUrgent = computed(() => !isExpired.value && remainingMs.value > 0 && remainingMs.value <= 5 * 60 * 1000)

  const formatted = computed(() => {
    const totalSeconds = Math.floor(remainingMs.value / 1000)
    const mins = Math.floor(totalSeconds / 60)
    const secs = totalSeconds % 60
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  })

  return {
    remainingMs,
    isExpired,
    isUrgent,
    formatted,
  }
}
