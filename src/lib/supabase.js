// @flow
import { createClient } from '@supabase/supabase-js'

// La anon key es pública por diseño: lo que puede hacer cada quien lo deciden
// las reglas (RLS) en supabase/schema.sql, no esta llave.
const url = process.env.REACT_APP_SUPABASE_URL
const anonKey = process.env.REACT_APP_SUPABASE_ANON_KEY

// Sin variables de entorno (ej. en Jest o en un clon recién hecho) no hay cliente
// y el blog solo muestra los posts locales de src/data/blog.
const supabase: any = url && anonKey ? createClient(url, anonKey) : null

export const BLOG_IMAGES_BUCKET = 'blog-images'

export default supabase
