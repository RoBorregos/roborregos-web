// @flow
import React from 'react'
import {
  TextField, LocalizedField, ImageField, inputClass,
} from './fields'

export const BLOCK_TYPES = [
  { type: 'paragraph', name: 'Párrafo' },
  { type: 'heading', name: 'Subtítulo' },
  { type: 'image', name: 'Foto' },
  { type: 'video', name: 'Video' },
  { type: 'quote', name: 'Cita' },
  { type: 'podium', name: 'Podio' },
]

export const blockName = (type: string): string => (
  (BLOCK_TYPES.find((b) => b.type === type) || { name: type }).name
)

// Accepts the link people copy from YouTube and turns it into the embeddable one.
export const toEmbedUrl = (url: string): string => {
  const m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/)
  return m ? `https://www.youtube.com/embed/${m[1]}` : url
}

type Props = {
  block: Object,
  onChange: (Object) => void,
  folder: string,
};

const PodiumFields = ({ block, onChange }: Props) => {
  const results = block.results || []
  const setResult = (i, patch) => onChange({
    ...block,
    results: results.map((r, j) => (j === i ? { ...r, ...patch } : r)),
  })
  return (
    <div className="space-y-3">
      <LocalizedField label="Título del podio" value={block.title} onChange={(title) => onChange({ ...block, title })} />
      {results.map((result, i) => (
        // eslint-disable-next-line react/no-array-index-key
        <div key={i} className="flex items-center gap-2">
          <input
            type="number"
            min="1"
            value={result.place || ''}
            onChange={(e) => setResult(i, { place: Number(e.target.value) })}
            className={`${inputClass} w-16`}
            aria-label="Lugar"
          />
          <input
            value={result.team || ''}
            placeholder="Equipo"
            onChange={(e) => setResult(i, { team: e.target.value })}
            className={inputClass}
          />
          <input
            value={typeof result.school === 'string' ? result.school : (result.school && result.school.es) || ''}
            placeholder="Escuela (opcional)"
            onChange={(e) => setResult(i, { school: e.target.value || undefined })}
            className={inputClass}
          />
          <button
            type="button"
            className="px-2 text-gray-400 hover:text-red-400"
            onClick={() => onChange({ ...block, results: results.filter((_, j) => j !== i) })}
            aria-label="Quitar lugar"
          >
            ✕
          </button>
        </div>
      ))}
      <button
        type="button"
        className="text-sm text-bright hover:text-white"
        onClick={() => onChange({ ...block, results: [...results, { place: results.length + 1, team: '' }] })}
      >
        + Agregar lugar
      </button>
    </div>
  )
}

const BlockFields = ({ block, onChange, folder }: Props) => {
  const set = (key: string) => (value) => onChange({ ...block, [key]: value })
  switch (block.type) {
    case 'heading':
      return <LocalizedField label="Subtítulo" value={block.text} onChange={set('text')} />
    case 'image':
      return (
        <div className="space-y-3">
          <ImageField label="Foto" value={block.src} onChange={set('src')} folder={folder} />
          <LocalizedField label="Pie de foto" hint="opcional" value={block.caption} onChange={set('caption')} />
          <LocalizedField label="Descripción para lectores de pantalla" hint="qué se ve en la foto" value={block.alt} onChange={set('alt')} />
        </div>
      )
    case 'video':
      return (
        <TextField
          label="Link de YouTube"
          value={block.src}
          placeholder="https://www.youtube.com/watch?v=..."
          onChange={(value) => onChange({ ...block, src: toEmbedUrl(value.trim()) })}
        />
      )
    case 'quote':
      return (
        <div className="space-y-3">
          <LocalizedField label="Cita" hint="sin comillas" value={block.text} onChange={set('text')} multiline />
          <div className="grid gap-3 md:grid-cols-2">
            <TextField label="Quién lo dijo" value={block.author} onChange={set('author')} />
          </div>
          <LocalizedField label="Área o puesto" hint="opcional" value={block.role} onChange={set('role')} />
        </div>
      )
    case 'podium':
      return <PodiumFields block={block} onChange={onChange} folder={folder} />
    case 'paragraph':
    default:
      return (
        <LocalizedField
          label="Párrafo"
          hint="links: [texto](https://...)"
          value={block.text}
          onChange={set('text')}
          multiline
        />
      )
  }
}

export default BlockFields
