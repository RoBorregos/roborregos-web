import scrollToNews from './scrollToNews'

test('jumps to the news section, and reports when it is missing', () => {
  window.scrollTo = jest.fn()
  window.matchMedia = () => ({ matches: false })
  expect(scrollToNews(false)).toBe(false)

  document.body.innerHTML = '<nav><div></div></nav><section id="news"></section>'
  Object.defineProperty(document.getElementById('news'), 'offsetTop', { value: 500 })
  expect(scrollToNews(false)).toBe(true)
  expect(window.scrollTo).toHaveBeenCalledWith({ top: 500, behavior: 'instant' })
})
