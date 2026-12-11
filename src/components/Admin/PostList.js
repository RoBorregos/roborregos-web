// @flow
import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import supabase from '../../lib/supabase'
import {
  fromRow, localize, formatDate, refreshPosts, type Post,
} from '../Blog/blogPosts'

type Props = {
  onEdit: (slug: ?string) => void,
};

const PostList = ({ onEdit }: Props) => {
  const [posts, setPosts] = useState(null)
  const [error, setError] = useState(null)

  const load = () => {
    // Admins can read drafts too (see the RLS policy in supabase/schema.sql).
    supabase.from('posts').select('*').order('date', { ascending: false }).then((res) => {
      if (res.error) setError(res.error.message)
      else setPosts(res.data.map(fromRow))
    })
  }

  useEffect(load, [])

  const remove = async (post: Post) => {
    // eslint-disable-next-line no-alert
    if (!window.confirm(`¿Borrar "${localize(post.title, 0)}"? No se puede deshacer.`)) return
    const res = await supabase.from('posts').delete().eq('slug', post.slug)
    if (res.error) setError(res.error.message)
    else {
      refreshPosts()
      load()
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h2 className="font-anton text-2xl uppercase tracking-wide text-white">Publicaciones</h2>
        <button type="button" className="rb-btn" onClick={() => onEdit(null)}>+ Nuevo post</button>
      </div>
      {error ? <p className="mb-4 text-red-400">{error}</p> : null}
      {!posts ? <p className="text-gray-400">Cargando…</p> : null}
      {posts && posts.length === 0 ? <p className="text-gray-400">Todavía no hay posts. Crea el primero.</p> : null}
      <ul className="divide-y divide-white/10 rounded-xl bg-card">
        {(posts || []).map((post) => (
          <li key={post.slug} className="flex flex-wrap items-center gap-4 px-5 py-4">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-white">{localize(post.title, 0)}</p>
              <p className="text-sm text-gray-400">
                {formatDate(post.date, 0)}
                {post.author ? ` · ${post.author}` : ''}
              </p>
            </div>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${post.draft ? 'bg-yellow-500/20 text-yellow-300' : 'bg-green-500/20 text-green-300'}`}>
              {post.draft ? 'Borrador' : 'Publicado'}
            </span>
            <div className="flex gap-3 text-sm">
              <button type="button" className="text-bright hover:text-white" onClick={() => onEdit(post.slug)}>Editar</button>
              {!post.draft ? <Link to={`/blog/${post.slug}`} className="text-gray-400 hover:text-white">Ver</Link> : null}
              <button type="button" className="text-gray-400 hover:text-red-400" onClick={() => remove(post)}>Borrar</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default PostList
