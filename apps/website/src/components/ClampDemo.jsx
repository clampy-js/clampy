import React, { useLayoutEffect, useRef, useState } from 'react'
import { clamp } from '@clampy-js/clampy'

const sample = 'A good excerpt gives readers a reason to keep reading. Think of a trail guide on a small screen: the first few lines can tell you where the walk begins, how far it goes, and what to bring. The rest can wait until you open the full guide. When the same text appears on a wide screen, there is room for a few more details, like the steep climb after the river and the bench beside the old stone bridge. The words stay the same, but the point where the preview ends moves with the layout.'

const ClampDemo = () => {
  const [lines, setLines] = useState(3)
  const [didClamp, setDidClamp] = useState(false)
  const excerptRef = useRef(null)

  useLayoutEffect(() => {
    const excerpt = excerptRef.current
    const updateExcerpt = () => {
      // React owns the paragraph; Clampy owns its text node.
      excerpt.textContent = sample
      const result = clamp(excerpt, {
        clamp: String(lines),
        splitOnChars: [' '],
        search: 'binary',
        reportDidClamp: true,
      })
      setDidClamp(result.didClamp)
    }

    updateExcerpt()
    let width = excerpt.getBoundingClientRect().width
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width !== width) {
        width = entry.contentRect.width
        updateExcerpt()
      }
    })
    observer.observe(excerpt)
    document.fonts.addEventListener('loadingdone', updateExcerpt)
    return () => {
      observer.disconnect()
      document.fonts.removeEventListener('loadingdone', updateExcerpt)
    }
  }, [lines])

  return (
    <div className="demo-shell live-clamp" data-ui>
      <div className="demo-panel">
        <div className="demo-content">
          <p className="demo-copy" id="demo-excerpt" ref={excerptRef} />
        </div>
      </div>
      <div className="demo-controls">
        <label htmlFor="demo-range">Line limit <strong aria-hidden="true">{lines}</strong></label>
        <input id="demo-range" type="range" min="2" max="6" value={lines} aria-controls="demo-excerpt" onChange={event => setLines(Number(event.target.value))} />
        <p className="demo-report" role="status"><code>didClamp: {String(didClamp)}</code></p>
      </div>
    </div>
  )
}

export default ClampDemo
