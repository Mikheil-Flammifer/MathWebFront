const preferenceKey = 'mathable-diagnostics-consent'

export function readDiagnosticsPreference() {
  try {
    return localStorage.getItem(preferenceKey)
  } catch {
    return null
  }
}

export function saveDiagnosticsPreference(preference) {
  try {
    localStorage.setItem(preferenceKey, preference)
  } catch {
    // The current page can still honor the choice if storage is unavailable.
  }
}
