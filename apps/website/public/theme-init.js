(() => {
  let savedTheme = null

  try {
    savedTheme = window.localStorage.getItem('clampy-theme')
  } catch {
    // Fall back to the operating system preference.
  }

  const theme = savedTheme === 'light' || savedTheme === 'dark'
    ? savedTheme
    : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')

  document.documentElement.dataset.theme = theme
})()
