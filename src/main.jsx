import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import PopupHost from './components/Popup.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
    <PopupHost />
  </StrictMode>,
)
