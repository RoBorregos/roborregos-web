// @flow
import React, { Fragment, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import logo from '../../images/white_logo.png'
import sponsorLogo from '../../images/sponsors/LogoTec.png'
import scrollToNews from '../../scripts/scrollToNews'

type RouteType = {
  path: string,
  legend: string,
  component: string,
};

type Props = {
  routes: Array<RouteType>,
  language: number,
};

const translations = {
  Home: ['Inicio', 'Home'],
  About: ['Nosotros', 'About'],
  Projects: ['Proyectos', 'Projects'],
  Candidates: ['Candidatos', 'Candidates'],
  'Support Us': ['Apóyanos', 'Support Us'],
}

const NavBar = ({ routes, language }: Props) => {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const isActive = (path: string) => (path === '/' ? pathname === '/' : pathname.startsWith(path))
  const newsTo = { pathname: '/', state: { news: true } }
  // On Home, animate in place; elsewhere let the link navigate and ScrollToTop jump there.
  const onNewsClick = (event) => {
    setOpen(false)
    if (pathname === '/' && scrollToNews(true)) event.preventDefault()
  }
  const desktopClass = (active: boolean) => `border-b-2 pb-1 font-anton text-base uppercase tracking-wider transition duration-300 ${
    active ? 'border-roboblue text-white' : 'border-transparent text-gray-300 hover:text-white'
  }`
  const mobileClass = (active: boolean) => `block py-3 font-anton text-lg uppercase tracking-wider ${
    active ? 'text-bright' : 'text-gray-300'
  }`

  return (
    <nav className="fixed top-0 z-50 w-screen bg-black/95 font-archivo backdrop-blur">
      <div className="flex h-16 items-center justify-between px-6 lg:px-12">
        <Link to="/" onClick={() => setOpen(false)}>
          <img src={logo} alt="RoBorregos" className="h-9" />
        </Link>

        <ul className="hidden items-center gap-x-10 lg:flex">
          {routes.map((route) => (
            <Fragment key={route.path}>
              <li>
                <Link
                  to={route.path}
                  className={desktopClass(isActive(route.path))}
                >
                  {translations[route.legend][language]}
                </Link>
              </li>
              {route.path === '/about' && (
              <li>
                <Link to={newsTo} onClick={onNewsClick} className={desktopClass(isActive('/blog'))}>
                  Blogs
                </Link>
              </li>
              )}
            </Fragment>
          ))}
        </ul>

        <a
          href="http://www.noahsuzhou.com/"
          target="_blank"
          rel="noreferrer"
          className="hidden items-center gap-2 text-xs text-gray-400 lg:flex"
        >
          Powered by
          <img src={sponsorLogo} alt="Tec de Monterrey" className="h-6" />
        </a>

        <button
          type="button"
          aria-label="Toggle menu"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="flex h-10 w-10 flex-col items-center justify-center gap-1.5 lg:hidden"
        >
          <span className={`h-0.5 w-6 bg-white transition ${open ? 'translate-y-2 rotate-45' : ''}`} />
          <span className={`h-0.5 w-6 bg-white transition ${open ? 'opacity-0' : ''}`} />
          <span className={`h-0.5 w-6 bg-white transition ${open ? '-translate-y-2 -rotate-45' : ''}`} />
        </button>
      </div>

      {open && (
        <ul className="flex flex-col border-t border-gray-800 bg-black px-6 pb-4 lg:hidden">
          {routes.map((route) => (
            <Fragment key={route.path}>
              <li>
                <Link
                  to={route.path}
                  onClick={() => setOpen(false)}
                  className={mobileClass(isActive(route.path))}
                >
                  {translations[route.legend][language]}
                </Link>
              </li>
              {route.path === '/about' && (
              <li>
                <Link to={newsTo} onClick={onNewsClick} className={mobileClass(isActive('/blog'))}>
                  Blogs
                </Link>
              </li>
              )}
            </Fragment>
          ))}
        </ul>
      )}
    </nav>
  )
}

export default NavBar
