import { readDiagnosticsPreference } from '../utils/cookiePreferences'

const dsn = import.meta.env.VITE_SENTRY_DSN
export const diagnosticsAvailable = Boolean(dsn)
let sentry
let sentryReady
let enabled = readDiagnosticsPreference() === 'allow'

function loadSentry() {
  if (!dsn || !enabled) return Promise.resolve(null)
  if (sentryReady) return sentryReady

  sentryReady = import('@sentry/react').then((module) => {
    if (!enabled) return null
    sentry = module
    sentry.init({
      dsn,
      environment: import.meta.env.VITE_SENTRY_ENVIRONMENT || import.meta.env.MODE,
      sendDefaultPii: false,
      integrations: [sentry.browserTracingIntegration()],
      tracesSampleRate: 0.1,
    })
    return sentry
  })

  return sentryReady
}

export function initSentry() {
  void loadSentry().catch(() => {})
}

export function setDiagnosticsEnabled(allow) {
  enabled = allow
  if (allow) initSentry()
  else if (sentry) window.location.reload()
}

export function captureError(error, context = {}) {
  if (!dsn) return
  void loadSentry().then((client) => {
    if (enabled) client?.captureException(error, { extra: context })
  }).catch(() => {})
}
