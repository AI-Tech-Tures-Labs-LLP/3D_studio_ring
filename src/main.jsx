// src/main.jsx
import React from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/marcellus/400.css'
import '@fontsource-variable/albert-sans/index.css'
import '@fontsource-variable/spline-sans-mono/index.css'
import './styles/global.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
