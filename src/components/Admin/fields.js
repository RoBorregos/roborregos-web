// @flow
import React, { useState } from 'react'
import { resolveImage, onImageError } from '../Blog/blogPosts'
import uploadImage from './uploadImage'

type Localized = string | { es?: string, en?: string };

export const inputClass = 'w-full rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-white placeholder-gray-500 focus:border-bright focus:outline-none'

export const Label = ({ children, hint }: { children: React$Node, hint?: string }) => (
  <span className="mb-1 block text-sm font-semibold text-gray-300">
    {children}
    {hint ? <span className="ml-2 font-normal text-gray-500">{hint}</span> : null}
  </span>
)

export const TextField = ({
  label, value, onChange, hint, type = 'text', placeholder, disabled,
}: {
  label: string, value: ?string, onChange: (string) => void, hint?: string,
  type?: string, placeholder?: string, disabled?: boolean,
}) => (
  <label className="block">
    <Label hint={hint}>{label}</Label>
    <input
      type={type}
      value={value || ''}
      placeholder={placeholder}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className={`${inputClass} ${disabled ? 'opacity-60' : ''}`}
    />
  </label>
)

// Old posts may store a plain string; treat it as the Spanish text.
const split = (value: ?Localized) => {
  if (value == null) return { es: '', en: '' }
  if (typeof value === 'string') return { es: value, en: '' }
  return { es: value.es || '', en: value.en || '' }
}

// Spanish is required for the post to make sense; English is optional and falls back to Spanish.
export const LocalizedField = ({
  label, value, onChange, multiline, hint,
}: {
  label: string, value: ?Localized, onChange: (?Localized) => void, multiline?: boolean, hint?: string,
}) => {
  const current = split(value)
  const update = (lang: 'es' | 'en', text: string) => {
    const next = { ...current, [lang]: text }
    if (!next.es && !next.en) onChange(undefined)
    else onChange(next.en ? next : { es: next.es })
  }
  const Input = multiline ? 'textarea' : 'input'
  return (
    <div>
      <Label hint={hint}>{label}</Label>
      <div className="grid gap-2 md:grid-cols-2">
        {[['es', 'Español'], ['en', 'English (opcional)']].map(([lang, name]) => (
          <Input
            key={lang}
            value={current[lang]}
            placeholder={name}
            rows={multiline ? 5 : undefined}
            onChange={(e) => update(lang, e.target.value)}
            className={inputClass}
          />
        ))}
      </div>
    </div>
  )
}

export const ImageField = ({
  label, value, onChange, folder,
}: {
  label: string, value: ?string, onChange: (?string) => void, folder: string,
}) => {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState(null)

  const onFile = async (e: SyntheticInputEvent<HTMLInputElement>) => {
    const file = e.target.files && e.target.files[0]
    e.target.value = ''
    if (!file) return
    setUploading(true)
    setError(null)
    try {
      onChange(await uploadImage(file, folder))
    } catch (err) {
      setError(err.message || 'No se pudo subir la imagen')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div>
      <Label>{label}</Label>
      <div className="flex items-start gap-4">
        {value ? (
          <img src={resolveImage(value)} onError={onImageError} alt="" className="h-20 w-32 shrink-0 rounded-lg object-cover" />
        ) : (
          <div className="flex h-20 w-32 shrink-0 items-center justify-center rounded-lg border border-dashed border-white/20 text-xs text-gray-500">
            Sin imagen
          </div>
        )}
        <div className="flex flex-col gap-2">
          <label className="rb-btn-outline cursor-pointer px-4 py-1 text-sm">
            {uploading ? 'Subiendo…' : 'Subir foto'}
            <input type="file" accept="image/*" className="hidden" disabled={uploading} onChange={onFile} />
          </label>
          {value ? (
            <button type="button" className="text-left text-sm text-gray-400 hover:text-red-400" onClick={() => onChange(undefined)}>
              Quitar
            </button>
          ) : null}
          {error ? <span className="text-sm text-red-400">{error}</span> : null}
        </div>
      </div>
    </div>
  )
}
