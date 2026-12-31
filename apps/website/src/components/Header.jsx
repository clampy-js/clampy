import React, { useEffect, useState } from 'react'

import logo from '../assets/images/logo.svg'
import { donationUrl } from '../donation'

const ThemeToggle = () => {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light')
  const isDark = theme === 'dark'

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      window.localStorage.setItem('clampy-theme', theme)
    } catch {
      // The visual switch still works when storage is unavailable.
    }
  }, [theme])

  return (
    <button
      className="theme-toggle"
      type="button"
      aria-pressed={isDark}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
    >
      <span className="theme-toggle-mark" aria-hidden="true" />
      {isDark ? 'Light' : 'Dark'}
    </button>
  )
}

const Header = () => (
  <header id="header" className="site-header">
    <a className="wordmark" href="/" aria-label="Clampy-js home">
      <img src={logo} alt="" />
      <span>clampy<span className="wordmark-dots">...</span></span>
    </a>
    <div className="header-tools">
      <span className="header-note">multiline truncation, made simple</span>
      <div className="header-actions">
        <a className="header-donate" href={donationUrl}>Donate</a>
        <ThemeToggle />
      </div>
    </div>
  </header>
)

export default Header
