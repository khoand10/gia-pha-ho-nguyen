import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { FamilyDataProvider } from './data/FamilyDataProvider'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <FamilyDataProvider>
        <App />
      </FamilyDataProvider>
    </HashRouter>
  </StrictMode>,
)
