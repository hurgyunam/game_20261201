import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { PHONE_MAX_WIDTH_PX } from './game/layout'
import './index.css'

document.documentElement.style.setProperty('--phone-max-width', `${PHONE_MAX_WIDTH_PX}px`)

const root = document.getElementById('root')
if (!root) {
  throw new Error('root 요소를 찾지 못했습니다.')
}

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
