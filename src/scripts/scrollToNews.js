// @flow
const DURATION = 900

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - ((-2 * t + 2) ** 3) / 2)

// Scrolls to the Home news section; returns false if the section isn't on the page.
const scrollToNews = (animate: boolean) => {
  const section = document.getElementById('news')
  if (!section) return false
  const nav = document.querySelector('nav > div')
  const start = window.pageYOffset
  // offsetTop ignores the reveal-on-scroll transform, unlike getBoundingClientRect.
  const distance = section.offsetTop - (nav ? nav.offsetHeight : 0) - start
  // 'instant' overrides the global `scroll-behavior: smooth`.
  const jump = (top: number) => window.scrollTo({ top, behavior: 'instant' })
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!animate || reduced) {
    jump(start + distance)
    return true
  }

  let startTime = null
  const step = (now: number) => {
    if (startTime === null) startTime = now
    const progress = Math.min((now - startTime) / DURATION, 1)
    jump(start + distance * easeInOutCubic(progress))
    if (progress < 1) window.requestAnimationFrame(step)
  }
  window.requestAnimationFrame(step)
  return true
}

export default scrollToNews
