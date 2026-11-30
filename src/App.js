// @flow
import React, { useEffect, useState } from 'react'
import { loadCSS } from 'fg-loadcss/src/loadCSS'
import {
  BrowserRouter as Router, Route, Switch, useLocation,
} from 'react-router-dom'
import Home from './components/Home/Home'
import SupportUs from './components/SupportUs/SupportUs'
import Candidates from './components/Candidates/Candidates'
import NavBar from './components/NavBar/NavBar'
import About from './components/About/About'
import routesData from './data/routes.json'
import Project from './components/Projects/Projects'
import projectsData from './data/projects.json'
import Footer from './components/Footer/Footer'
import LanguageToggle from './components/Shared/LanguageToggle/LanguageToggle'
import Blog from './components/Blog/Blog'
import BlogPost from './components/Blog/BlogPost'
import scrollToNews from './scripts/scrollToNews'

const ScrollToTop = () => {
  const { pathname, state } = useLocation()
  useEffect(() => {
    // The navbar's Blogs link sets `state.news` to land on Home's news section.
    if (state && state.news && scrollToNews(false)) return
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

const RevealOnScroll = () => {
  const { pathname } = useLocation()
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return undefined
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('reveal-visible')
          observer.unobserve(entry.target)
        }
      })
    }, { threshold: 0, rootMargin: '0px 0px -8% 0px' })
    const targets = document.querySelectorAll('main section, footer')
    targets.forEach((el) => {
      el.classList.add('reveal')
      observer.observe(el)
    })
    return () => observer.disconnect()
  }, [pathname])
  return null
}

const App = () => {
  const [language, setLanguage] = useState(1)

  useEffect(() => {
    loadCSS(
      'https://use.fontawesome.com/releases/v5.1.0/css/all.css',
      document.querySelector('#insertion-point-jss'),
    )
  }, [])

  return (
    <Router>
      <ScrollToTop />
      <RevealOnScroll />
      <div className="flex min-h-[calc(100vh-4rem)] flex-col">
        <NavBar routes={routesData.routes} language={language} />
        <LanguageToggle onToggle={() => setLanguage(!language ? 1 : 0)} />
        <main className="flex-1">
          <Switch>
            <Route exact path="/" component={() => <Home language={language} />} />
            <Route path="/about" component={() => <About language={language} />} />
            <Route path="/projects" component={() => <Project projectsData={projectsData} language={language} />} />
            <Route path="/candidates" component={() => <Candidates language={language} />} />
            <Route path="/support-us" component={() => <SupportUs language={language} />} />
            <Route path="/blog/:slug" render={({ match }) => <BlogPost slug={match.params.slug} language={language} />} />
            <Route path="/blog" component={() => <Blog language={language} />} />
            <Route component={Home} />
          </Switch>
        </main>
        <Footer language={language} />
      </div>
    </Router>
  )
}

export default App
