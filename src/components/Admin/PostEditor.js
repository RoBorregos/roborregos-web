// @flow
import React, { useEffect, useState } from 'react'
import supabase from '../../lib/supabase'
import { PostArticle } from '../Blog/BlogPost'
import {
  fromRow, toRow, localize, refreshPosts, type Post,
} from '../Blog/blogPosts'
import BlockFields, { BLOCK_TYPES, blockName } from './BlockFields'
import { TextField, LocalizedField, ImageField } from './fields'

// "¡Ganamos LARC 2026!" -> "ganamos-larc-2026"
export const slugify = (text: string): string => text
  .normalize('NFD')
  .replace(/[̀-ͯ]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '')
  .slice(0, 80)
  .replace(/-+$/, '')

// While typing, only drop invalid characters; trimming dashes here would make "-" impossible to type.
const cleanSlugInput = (text: string): string => text
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9-]+/g, '-')
  .replace(/-{2,}/g, '-')
  .slice(0, 80)

const today = () => {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// Blocks have no id of their own; give each one a key so moving them keeps React state in place.
let nextKey = 0
const withKey = (block: Object) => {
  nextKey += 1
  return { ...block, _key: nextKey }
}
const stripKeys = (content: Array<Object>) => content.map(({ _key, ...block }) => block)

const emptyPost = (): Post => ({
  slug: '',
  title: { es: '' },
  date: today(),
  author: '',
  draft: true,
  content: [withKey({ type: 'paragraph' })],
})

type Props = {
  slug: ?string, // null = new post
  onDone: () => void,
};

const PostEditor = ({ slug, onDone }: Props) => {
  const isNew = !slug
  const [post, setPost] = useState(isNew ? emptyPost() : null)
  const [slugEdited, setSlugEdited] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null)
  const [previewLanguage, setPreviewLanguage] = useState(0)

  useEffect(() => {
    if (isNew) return
    supabase.from('posts').select('*').eq('slug', slug).single().then(({ data, error }) => {
      if (error) setMessage({ type: 'error', text: `No se pudo abrir el post: ${error.message}` })
      else {
        const loaded = fromRow(data)
        setPost({ ...loaded, content: loaded.content.map(withKey) })
      }
    })
  }, [isNew, slug])

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    if (!dirty) return undefined
    const warn = (e) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  if (!post) {
    return <p className="text-gray-400">{message ? message.text : 'Cargando…'}</p>
  }

  const update = (patch: Object) => {
    setPost({ ...post, ...patch })
    setDirty(true)
    setMessage(null)
  }

  const setTitle = (title) => {
    const patch: Object = { title }
    if (isNew && !slugEdited) patch.slug = slugify(localize(title, 0))
    update(patch)
  }

  const blocks = post.content
  const setBlocks = (content) => update({ content })
  const moveBlock = (i, delta) => {
    const j = i + delta
    if (j < 0 || j >= blocks.length) return
    const next = [...blocks]
    ;[next[i], next[j]] = [next[j], next[i]]
    setBlocks(next)
  }

  const validate = (): ?string => {
    if (!localize(post.title, 0).trim()) return 'Falta el título en español.'
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(post.slug)) return 'El link solo puede tener minúsculas, números y guiones.'
    if (!post.date) return 'Falta la fecha.'
    return null
  }

  const save = async (draft: boolean) => {
    const problem = validate()
    if (problem) {
      setMessage({ type: 'error', text: problem })
      return
    }
    setSaving(true)
    const row = toRow({ ...post, draft, content: stripKeys(blocks) })
    const { error } = isNew
      ? await supabase.from('posts').insert(row)
      : await supabase.from('posts').update(row).eq('slug', post.slug)
    setSaving(false)
    if (error) {
      const text = error.code === '23505'
        ? 'Ya existe un post con ese link. Cámbialo.'
        : `No se pudo guardar: ${error.message}`
      setMessage({ type: 'error', text })
      return
    }
    refreshPosts()
    setDirty(false)
    if (isNew) {
      onDone()
      return
    }
    setPost({ ...post, draft })
    setMessage({ type: 'ok', text: draft ? 'Guardado como borrador.' : 'Publicado.' })
  }

  const back = () => {
    // eslint-disable-next-line no-alert
    if (!dirty || window.confirm('Tienes cambios sin guardar. ¿Salir de todos modos?')) onDone()
  }

  const folder = post.slug || 'sin-slug'
  const previewPost = { ...post, content: stripKeys(blocks) }

  return (
    <div className="grid gap-10 xl:grid-cols-2">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <button type="button" onClick={back} className="text-sm text-gray-400 hover:text-bright">
            ← Volver a la lista
          </button>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${post.draft ? 'bg-yellow-500/20 text-yellow-300' : 'bg-green-500/20 text-green-300'}`}>
            {post.draft ? 'Borrador' : 'Publicado'}
          </span>
        </div>

        <section className="space-y-4 rounded-xl bg-card p-5">
          <LocalizedField label="Título" value={post.title} onChange={setTitle} />
          <TextField
            label="Link del post"
            hint={isNew ? 'se llena solo con el título' : 'no se puede cambiar'}
            value={post.slug}
            disabled={!isNew}
            onChange={(value) => { setSlugEdited(true); update({ slug: cleanSlugInput(value) }) }}
          />
          <p className="-mt-2 text-xs text-gray-500">{`roborregos.com/blog/${post.slug || '...'}`}</p>
          <div className="grid gap-4 md:grid-cols-2">
            <TextField label="Fecha" type="date" value={post.date} onChange={(date) => update({ date })} />
            <TextField label="Autor(es)" value={post.author} onChange={(author) => update({ author })} />
          </div>
          <LocalizedField label="Categoría" hint="opcional, ej. LARC Open - Colombia" value={post.category} onChange={(category) => update({ category })} />
          <LocalizedField label="Resumen" hint="sale en la tarjeta del inicio" value={post.summary} onChange={(summary) => update({ summary })} multiline />
          <ImageField label="Portada" value={post.cover} onChange={(cover) => update({ cover })} folder={folder} />
          {post.cover ? (
            <LocalizedField label="Descripción de la portada" hint="qué se ve en la foto" value={post.coverAlt} onChange={(coverAlt) => update({ coverAlt })} />
          ) : null}
        </section>

        <section className="space-y-4">
          <h2 className="font-anton text-xl uppercase tracking-wide text-white">Contenido</h2>
          {blocks.map((block, i) => (
            <div key={block._key} className="rounded-xl bg-card p-5">
              <div className="mb-3 flex items-center justify-between">
                <span className="font-anton text-sm uppercase tracking-widest text-bright">
                  {`${i + 1}. ${blockName(block.type)}`}
                </span>
                <div className="flex gap-1 text-gray-400">
                  <button type="button" className="px-2 hover:text-white disabled:opacity-30" disabled={i === 0} onClick={() => moveBlock(i, -1)} aria-label="Subir bloque">↑</button>
                  <button type="button" className="px-2 hover:text-white disabled:opacity-30" disabled={i === blocks.length - 1} onClick={() => moveBlock(i, 1)} aria-label="Bajar bloque">↓</button>
                  <button
                    type="button"
                    className="px-2 hover:text-red-400"
                    onClick={() => setBlocks(blocks.filter((_, j) => j !== i))}
                    aria-label="Borrar bloque"
                  >
                    ✕
                  </button>
                </div>
              </div>
              <BlockFields
                block={block}
                folder={folder}
                onChange={(next) => setBlocks(blocks.map((b, j) => (j === i ? next : b)))}
              />
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            {BLOCK_TYPES.map(({ type, name }) => (
              <button
                key={type}
                type="button"
                className="rb-btn-outline px-4 py-1 text-sm"
                onClick={() => setBlocks([...blocks, withKey({ type })])}
              >
                {`+ ${name}`}
              </button>
            ))}
          </div>
        </section>

        <div className="sticky bottom-0 -mx-2 flex flex-wrap items-center gap-3 bg-neutral-950/95 px-2 py-4">
          <button type="button" className="rb-btn" disabled={saving} onClick={() => save(false)}>
            {saving ? 'Guardando…' : (post.draft ? 'Publicar' : 'Guardar cambios')}
          </button>
          <button type="button" className="rb-btn-outline" disabled={saving} onClick={() => save(true)}>
            {post.draft ? 'Guardar borrador' : 'Despublicar'}
          </button>
          {message ? (
            <span className={message.type === 'error' ? 'text-red-400' : 'text-green-400'}>{message.text}</span>
          ) : null}
        </div>
      </div>

      <div>
        <div className="sticky top-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-semibold text-gray-300">Vista previa</span>
            <div className="flex gap-1 text-sm">
              {['ES', 'EN'].map((name, lang) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setPreviewLanguage(lang)}
                  className={`rounded px-2 py-0.5 ${previewLanguage === lang ? 'bg-roboblue text-white' : 'text-gray-400 hover:text-white'}`}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
          <div className="max-h-[85vh] overflow-y-auto rounded-xl border border-white/10 bg-black">
            <PostArticle post={previewPost} language={previewLanguage} />
          </div>
        </div>
      </div>
    </div>
  )
}

export default PostEditor
