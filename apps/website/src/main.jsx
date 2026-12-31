import React from 'react'
import { createRoot } from 'react-dom/client'

import Index from './pages/index'
import Generic from './pages/generic'
import NotFoundPage from './pages/404'

const page = document.documentElement.dataset.page ||
  (window.location.pathname.startsWith('/generic') ? 'generic' : 'index')

const Page = page === 'generic' ? Generic : page === '404' ? NotFoundPage : Index

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Page />
  </React.StrictMode>,
)
