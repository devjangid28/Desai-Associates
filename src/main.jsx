import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import './mobile.css'

const root = createRoot(document.getElementById('root'))
root.render(<App />)

document.getElementById('boot')?.remove()
