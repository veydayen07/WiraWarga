import { ref } from 'vue'

/**
 * Browser Geolocation wrapper triggered only by explicit user action.
 */
export function useGeolocation() {
  const latitude = ref(null)
  const longitude = ref(null)
  const accuracy = ref(null)
  const loading = ref(false)
  const error = ref('')

  function captureLocation() {
    error.value = ''
    if (!navigator.geolocation) {
      error.value = 'Geolocation is not supported by your browser.'
      return Promise.reject(new Error(error.value))
    }

    loading.value = true
    return new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          loading.value = false
          latitude.value = Number(pos.coords.latitude.toFixed(7))
          longitude.value = Number(pos.coords.longitude.toFixed(7))
          accuracy.value = Math.round(pos.coords.accuracy)
          resolve({
            latitude: latitude.value,
            longitude: longitude.value,
            accuracy: accuracy.value,
          })
        },
        (geoErr) => {
          loading.value = false
          if (geoErr.code === geoErr.PERMISSION_DENIED) {
            error.value = 'Location permission was denied. Please enable GPS access in your browser settings.'
          } else if (geoErr.code === geoErr.POSITION_UNAVAILABLE) {
            error.value = 'GPS signal is currently unavailable. Please try again.'
          } else {
            error.value = 'Location request timed out. Please try again.'
          }
          reject(new Error(error.value))
        },
        {
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 0,
        },
      )
    })
  }

  return {
    latitude,
    longitude,
    accuracy,
    loading,
    error,
    captureLocation,
  }
}
