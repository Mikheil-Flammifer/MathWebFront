import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import App from './App.jsx'
import './index.css'
import ErrorBoundary from './components/common/ErrorBoundary.jsx'
import { checkSecureContext } from './utils/secureContext'
import { initSentry } from './observability/sentry'
import CookiePreferences from './components/common/CookiePreferences'

checkSecureContext()
initSentry()

// The previous service worker cached every API request, including requests
// made with an authenticated cookie. Retire it rather than risk serving one
// account another account's cached data. A future PWA implementation must use
// a generated, static-asset-only precache and must never cache /api requests.
function retireLegacyServiceWorker() {
  if (!('serviceWorker' in navigator)) return

  window.addEventListener('load', () => {
    navigator.serviceWorker
      .getRegistrations()
      .then((registrations) => Promise.all(registrations.map((registration) => registration.unregister())))
      .catch(() => {})

    if ('caches' in window) {
      caches
        .keys()
        .then((keys) => Promise.all(
          keys
            .filter((key) => key.startsWith('mathweb-'))
            .map((key) => caches.delete(key))
        ))
        .catch(() => {})
    }
  })
}

retireLegacyServiceWorker()

window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault()
  if (!sessionStorage.getItem('chunk_reloaded')) {
    sessionStorage.setItem('chunk_reloaded', '1')
    window.location.reload()
  }
})

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
      staleTime: 1000 * 60 * 5, // 5 minutes
    },
  },
})


ReactDOM.createRoot(document.getElementById('root')).render(
  <ErrorBoundary fullScreen>
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <App />
        <CookiePreferences />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 3000,
            style: {
              background: '#1f2937',
              color: '#f9fafb',
              borderRadius: '10px',
            },
            success: {
              iconTheme: { primary: '#10b981', secondary: '#f9fafb' },
            },
            error: {
              iconTheme: { primary: '#ef4444', secondary: '#f9fafb' },
            },
          }}
        />
      </QueryClientProvider>
    </BrowserRouter>
  </ErrorBoundary>
)
