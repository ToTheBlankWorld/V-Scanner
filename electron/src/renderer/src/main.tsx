import React from 'react'
import ReactDOM from 'react-dom/client'

import App from './App'
import './styles.css'

// Apply the saved theme before first paint so there is no dark flash
// for light-theme users (the store re-applies the same value on mount).
try {
  const saved = window.localStorage.getItem('vscanner-theme')
  if (saved === 'light') {
    document.documentElement.classList.remove('dark')
    document.documentElement.dataset.theme = 'light'
  }
} catch {
  // Storage unavailable — the dark default stands.
}

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
