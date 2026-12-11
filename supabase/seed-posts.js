#!/usr/bin/env node
// Genera supabase/seed-posts.sql con los posts que ya existen en src/data/blog/*.json,
// para pegarlo en Supabase > SQL Editor después de schema.sql.
//
//   node supabase/seed-posts.js
//
// Las fotos de esos posts se quedan en src/images/blog y se siguen viendo igual:
// el sitio resuelve las rutas relativas ("larc-2026/foto.jpg") contra esa carpeta.
// Si un post ya existe en la base de datos no se toca (on conflict do nothing).

const fs = require('fs')
const path = require('path')

const BLOG_DIR = path.join(__dirname, '..', 'src', 'data', 'blog')
const OUT = path.join(__dirname, 'seed-posts.sql')

const text = (value) => (value == null ? 'null' : `'${String(value).replace(/'/g, "''")}'`)
const json = (value) => (value == null ? 'null' : `$json$${JSON.stringify(value)}$json$::jsonb`)

const rows = fs.readdirSync(BLOG_DIR)
  .filter((file) => file.endsWith('.json') && !file.startsWith('_'))
  .sort()
  .map((file) => {
    const post = JSON.parse(fs.readFileSync(path.join(BLOG_DIR, file), 'utf8'))
    const slug = file.replace(/\.json$/, '')
    const values = [
      text(slug),
      json(post.title),
      text(post.date),
      text(post.author),
      json(post.category),
      text(post.cover),
      json(post.coverAlt),
      json(post.summary),
      json(post.content || []),
      post.draft ? 'true' : 'false',
    ]
    return `  (${values.join(',\n   ')})`
  })

const sql = `-- Generado por supabase/seed-posts.js, no editar a mano.
insert into public.posts
  (slug, title, date, author, category, cover, cover_alt, summary, content, draft)
values
${rows.join(',\n')}
on conflict (slug) do nothing;
`

fs.writeFileSync(OUT, sql)
console.log(`${rows.length} posts -> ${path.relative(process.cwd(), OUT)}`)
