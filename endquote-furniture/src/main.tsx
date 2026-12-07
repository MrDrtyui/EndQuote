import React from 'react'
import ReactDOM from 'react-dom/client'
import '@fontsource-variable/inter'
import App from './App'
import { LocaleProvider, loadVisitorLocale } from './i18n/LocaleContext'
import './styles.css'

const root = ReactDOM.createRoot(document.getElementById('root')!)
const app = <React.StrictMode><App /></React.StrictMode>
const path = window.location.pathname
const ownerWorkspace = path === '/owner' || (path.startsWith('/owner/') && path !== '/owner/preview')
if (ownerWorkspace || path === '/admin' || path === '/lab') {
  root.render(app)
} else {
  void loadVisitorLocale().then(locale => {
    document.documentElement.lang = locale.language
    root.render(<LocaleProvider locale={locale}>{app}</LocaleProvider>)
  })
}
