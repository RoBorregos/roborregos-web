// @flow
import React, { useEffect, useState } from 'react'
import supabase from '../../lib/supabase'
import PostList from './PostList'
import PostEditor from './PostEditor'
import { TextField } from './fields'

const Shell = ({ children, email, onSignOut }: {
  children: React$Node, email?: string, onSignOut?: () => void,
}) => (
  <section className="px-6 py-16">
    <div className="mx-auto max-w-7xl">
      <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <h1 className="section-title">Admin del blog</h1>
        {email ? (
          <div className="text-sm text-gray-400">
            {email}
            <button type="button" className="ml-4 text-bright hover:text-white" onClick={onSignOut}>Cerrar sesión</button>
          </div>
        ) : null}
      </div>
      {children}
    </div>
  </section>
)

// Sign-in by email: Supabase sends a magic link (and a 6-digit code, if the email
// template includes {{ .Token }}). Only emails in the `admins` table can get an account.
const Login = () => {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  const send = async (e: SyntheticEvent<>) => {
    e.preventDefault()
    const clean = email.trim().toLowerCase()
    if (!clean.endsWith('@tec.mx')) {
      setError('Usa tu correo del Tec (@tec.mx).')
      return
    }
    setBusy(true)
    setError(null)
    const { error: err } = await supabase.auth.signInWithOtp({
      email: clean,
      options: { emailRedirectTo: `${window.location.origin}/admin` },
    })
    setBusy(false)
    // The sign-up trigger rejects emails that aren't admins; Supabase reports it as a database error.
    if (err) setError(/database error/i.test(err.message) ? 'Ese correo no está en la lista de admins.' : err.message)
    else setSent(true)
  }

  const verify = async (e: SyntheticEvent<>) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error: err } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(), token: code.trim(), type: 'email',
    })
    setBusy(false)
    if (err) setError('Código incorrecto o vencido.')
  }

  return (
    <div className="mx-auto max-w-md rounded-xl bg-card p-6">
      {!sent ? (
        <form onSubmit={send} className="space-y-4">
          <p className="text-gray-300">Entra con tu correo del Tec. Solo los admins del blog tienen acceso.</p>
          <TextField label="Correo" type="email" placeholder="a00000000@tec.mx" value={email} onChange={setEmail} />
          <button type="submit" className="rb-btn w-full" disabled={busy}>{busy ? 'Enviando…' : 'Mandarme el link'}</button>
        </form>
      ) : (
        <form onSubmit={verify} className="space-y-4">
          <p className="text-gray-300">
            {`Te mandamos un correo a ${email}. Abre el link desde este navegador o escribe el código que viene ahí.`}
          </p>
          <TextField label="Código" value={code} onChange={setCode} placeholder="123456" />
          <button type="submit" className="rb-btn w-full" disabled={busy || !code}>{busy ? 'Verificando…' : 'Entrar'}</button>
          <button type="button" className="w-full text-sm text-gray-400 hover:text-white" onClick={() => setSent(false)}>
            Usar otro correo
          </button>
        </form>
      )}
      {error ? <p className="mt-4 text-red-400">{error}</p> : null}
    </div>
  )
}

const Admin = () => {
  // undefined = still checking, null = signed out
  const [session, setSession] = useState(undefined)
  const [isAdmin, setIsAdmin] = useState(null)
  const [editing, setEditing] = useState(undefined) // undefined = list, null = new post, string = slug

  useEffect(() => {
    document.title = 'RoBorregos | Admin'
    if (!supabase) return undefined
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  const userId = session && session.user.id
  useEffect(() => {
    if (!userId) {
      setIsAdmin(null)
      return
    }
    supabase.rpc('is_admin').then(({ data }) => setIsAdmin(!!data))
  }, [userId])

  if (!supabase) {
    return (
      <Shell>
        <p className="text-gray-300">
          Falta configurar Supabase: agrega REACT_APP_SUPABASE_URL y REACT_APP_SUPABASE_ANON_KEY al .env
          (ver supabase/README.md).
        </p>
      </Shell>
    )
  }

  const signOut = () => supabase.auth.signOut()

  if (session === undefined) return <Shell><p className="text-gray-400">Cargando…</p></Shell>
  if (!session) return <Shell><Login /></Shell>

  const { email } = session.user
  if (isAdmin === null) return <Shell email={email} onSignOut={signOut}><p className="text-gray-400">Cargando…</p></Shell>
  if (!isAdmin) {
    return (
      <Shell email={email} onSignOut={signOut}>
        <p className="text-gray-300">Tu cuenta no tiene permiso de admin. Pide que agreguen tu correo.</p>
      </Shell>
    )
  }

  return (
    <Shell email={email} onSignOut={signOut}>
      {editing === undefined
        ? <PostList onEdit={setEditing} />
        : <PostEditor key={editing || 'new'} slug={editing} onDone={() => setEditing(undefined)} />}
    </Shell>
  )
}

export default Admin
