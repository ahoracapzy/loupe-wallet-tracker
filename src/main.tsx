import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { installExternalLinkHandler } from './lib/links'

installExternalLinkHandler()

// Dev-only demo data (for manual testing + screenshots).
// Stripped out of production builds by the bundler.
if (import.meta.env.DEV) {
  import('./lib/demoData')
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
