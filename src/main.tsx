import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import '@fontsource-variable/manrope'
import '@fontsource-variable/cormorant-garamond'
import './index.css'
import App from './App.tsx'
import { AuthProvider } from './lib/auth.tsx'
import { PrefsProvider } from './lib/usePrefs.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <PrefsProvider>
          <App />
        </PrefsProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
