import React from 'react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import SalesTracker from './SalesTracker.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <SalesTracker />
  </StrictMode>,
)