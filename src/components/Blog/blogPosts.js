// @flow
import { useEffect, useState } from 'react'
import placeholder from '../../images/placeholder-rectangle.png'
import supabase from '../../lib/supabase'

// Posts come from two places:
// - Supabase (table `posts`), written from the /admin panel. This is the normal way now.
// - src/data/blog/<slug>.json with images in src/images/blog/, collected at build time.
//   These are the posts from before the admin panel; if a slug exists in both, Supabase wins.
// require.context is webpack-only; under Jest it doesn't exist, so we fall back to empty.

type Localized = string | { es?: string, en?: string };

export type PodiumResult = {
  place: number,
  team: string,
  school?: Localized,
};

export type Block = {
  type: 'paragraph' | 'heading' | 'image' | 'video' | 'quote' | 'podium',
  text?: Localized,
  src?: string,
  alt?: Localized,
  caption?: Localized,
  author?: string,
  role?: Localized,
  title?: Localized,
  results?: Array<PodiumResult>,
};

export type Post = {
  slug: string,
  title: Localized,
  date: string,
  author?: string,
  category?: Localized,
  cover?: string,
  coverAlt?: Localized,
  summary?: Localized,
  draft?: boolean,
  content: Array<Block>,
};

let postFiles = null
let imageFiles = null
try {
  postFiles = require.context('../../data/blog', false, /\.json$/)
  imageFiles = require.context('../../images/blog', true, /\.(jpe?g|png|webp|gif)$/i)
} catch (err) {
  // Not running under webpack (e.g. Jest): no posts.
}

const byDateDesc = (a: Post, b: Post) => (a.date < b.date ? 1 : -1)

const loadLocalPosts = (): Array<Post> => {
  if (!postFiles) return []
  return postFiles
    .keys()
    .map((key) => ({ file: key.replace(/^\.\//, ''), data: postFiles(key) }))
    .filter(({ file, data }) => !file.startsWith('_') && !data.draft)
    .map(({ file, data }) => ({ ...data, slug: file.replace(/\.json$/, '') }))
    .sort(byDateDesc)
}

const localPosts: Array<Post> = loadLocalPosts()

// Database rows use snake_case and may carry nulls; posts use the JSON field names.
export const fromRow = (row: Object): Post => ({
  slug: row.slug,
  title: row.title,
  date: row.date,
  author: row.author || undefined,
  category: row.category || undefined,
  cover: row.cover || undefined,
  coverAlt: row.cover_alt || undefined,
  summary: row.summary || undefined,
  draft: row.draft,
  content: row.content || [],
})

export const toRow = (post: Post): Object => ({
  slug: post.slug,
  title: post.title,
  date: post.date,
  author: post.author || null,
  category: post.category || null,
  cover: post.cover || null,
  cover_alt: post.coverAlt || null,
  summary: post.summary || null,
  draft: !!post.draft,
  content: post.content || [],
})

// One request per page load, shared by every component that lists posts.
let request: ?Promise<Array<Post>> = null
let loaded: ?Array<Post> = supabase ? null : localPosts

export const fetchPosts = (): Promise<Array<Post>> => {
  if (!supabase) return Promise.resolve(localPosts)
  if (!request) {
    request = supabase
      .from('posts')
      .select('*')
      // An admin with a session can read drafts too; the public site never shows them.
      .eq('draft', false)
      .then(({ data, error }) => {
        if (error) throw error
        const remote = (data || []).map(fromRow)
        const slugs = new Set(remote.map((p) => p.slug))
        loaded = [...remote, ...localPosts.filter((p) => !slugs.has(p.slug))].sort(byDateDesc)
        return loaded
      })
      .catch((err) => {
        // eslint-disable-next-line no-console
        console.error('Could not load blog posts from Supabase', err)
        request = null
        loaded = localPosts
        return localPosts
      })
  }
  return request
}

// Call after the admin panel saves, so the public pages show the change without a reload.
export const refreshPosts = () => {
  request = null
  if (supabase) loaded = null
}

export const usePosts = (): { posts: Array<Post>, loading: boolean } => {
  const [posts, setPosts] = useState(loaded)
  useEffect(() => {
    let active = true
    if (!posts) fetchPosts().then((result) => { if (active) setPosts(result) })
    return () => { active = false }
  }, [posts])
  return { posts: posts || [], loading: !posts }
}

export const localize = (value: ?Localized, language: number): string => {
  if (value == null) return ''
  if (typeof value === 'string') return value
  const preferred = language === 0 ? value.es : value.en
  return preferred || value.es || value.en || ''
}

export const resolveImage = (src: ?string): string => {
  if (!src) return placeholder
  if (/^https?:\/\//.test(src)) return src
  if (!imageFiles) return placeholder
  try {
    const mod = imageFiles(`./${src.replace(/^\.?\//, '')}`)
    return mod.default || mod
  } catch (err) {
    return placeholder
  }
}

// For <img onError>: swap a broken external URL for the placeholder (once).
export const onImageError = (e: SyntheticEvent<HTMLImageElement>) => {
  const img = e.currentTarget
  if (img.src !== placeholder) img.src = placeholder
}

export const formatDate = (date: string, language: number): string => {
  // Parse as a local date so "2026-11-09" doesn't shift a day in UTC-negative timezones.
  const [y, m, d] = date.split('-').map(Number)
  const parsed = new Date(y, (m || 1) - 1, d || 1)
  if (Number.isNaN(parsed.getTime())) return date
  return parsed.toLocaleDateString(language === 0 ? 'es-MX' : 'en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  })
}
