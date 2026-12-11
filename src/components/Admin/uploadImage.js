// @flow
import supabase, { BLOG_IMAGES_BUCKET } from '../../lib/supabase'

const MAX_SIDE = 1600

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number): Promise<?Blob> => (
  new Promise((resolve) => canvas.toBlob(resolve, type, quality))
)

// Resize to at most 1600px and re-encode, so phone photos (5-10 MB) end up around 200-400 KB.
// The free Supabase plan has 1 GB of storage; this keeps it lasting years.
const compress = (file: File): Promise<Blob> => new Promise((resolve, reject) => {
  if (file.type === 'image/gif') {
    resolve(file) // a canvas would drop the animation
    return
  }
  const url = URL.createObjectURL(file)
  const img = new Image()
  img.onload = async () => {
    URL.revokeObjectURL(url)
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.naturalWidth * scale)
    canvas.height = Math.round(img.naturalHeight * scale)
    const ctx = canvas.getContext('2d')
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    // Safari can't encode WebP and silently returns a PNG instead; use JPEG there.
    let blob = await toBlob(canvas, 'image/webp', 0.82)
    if (!blob || blob.type !== 'image/webp') blob = await toBlob(canvas, 'image/jpeg', 0.85)
    if (blob) resolve(blob)
    else reject(new Error('No se pudo procesar la imagen'))
  }
  img.onerror = () => {
    URL.revokeObjectURL(url)
    reject(new Error('Ese archivo no es una imagen válida'))
  }
  img.src = url
})

const EXTENSIONS = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/gif': 'gif' }

// Uploads to blog-images/<folder>/... and returns the public URL to store in the post.
const uploadImage = async (file: File, folder: string): Promise<string> => {
  const blob = await compress(file)
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${EXTENSIONS[blob.type] || 'jpg'}`
  const path = `${folder || 'sin-slug'}/${name}`
  const bucket = supabase.storage.from(BLOG_IMAGES_BUCKET)
  const { error } = await bucket.upload(path, blob, {
    contentType: blob.type,
    cacheControl: '31536000',
  })
  if (error) throw error
  return bucket.getPublicUrl(path).data.publicUrl
}

export default uploadImage
