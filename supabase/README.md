# Blog con Supabase

Los posts del blog viven en una base de datos de Supabase y las fotos en Supabase Storage.
Se escriben desde **roborregos.com/admin**; al publicar aparecen al instante, sin PR ni redeploy.

Los posts viejos de `src/data/blog/*.json` se siguen mostrando. Si un post existe en los dos
lados, gana el de Supabase.

## Archivos

| Archivo | Qué es |
|---|---|
| `schema.sql` | Tablas `posts` y `admins`, reglas de seguridad (RLS) y el bucket `blog-images`. |
| `seed-posts.js` | Genera `seed-posts.sql` con los posts de `src/data/blog`, para pasarlos a la base de datos. |
| `seed-posts.sql` | Generado. Se pega en el SQL Editor una vez. |

## Configurar desde cero

1. Crear un proyecto en [supabase.com](https://supabase.com) (plan gratis).
2. **SQL Editor** → pegar y correr `schema.sql`. Luego pegar y correr `seed-posts.sql`.
3. **Authentication → URL Configuration**
   - Site URL: `https://roborregos.com`
   - Redirect URLs: `https://roborregos.com/admin`, `http://localhost:3000/admin`
     (y la URL de preview de Vercel si se usa).
4. **Authentication → Email Templates → Magic Link**: agregar el código al correo para poder
   entrar escribiéndolo en vez de abrir el link (útil si el correo se abre en el celular):
   ```html
   <p>Tu código: <strong>{{ .Token }}</strong></p>
   ```
5. **Project Settings → API**: copiar *Project URL* y la *anon public key* a las variables de
   entorno del hosting (Vercel) y a tu `.env` local:
   ```
   REACT_APP_SUPABASE_URL=https://xxxx.supabase.co
   REACT_APP_SUPABASE_ANON_KEY=eyJ...
   ```
   La anon key es pública por diseño; lo que cada quien puede hacer lo deciden las reglas de
   `schema.sql`. **Nunca** pongas la `service_role` key en el frontend.

## Admins

Solo pueden entrar correos `@tec.mx` que estén en la tabla `admins`. Para agregar o quitar uno,
en el SQL Editor:

```sql
insert into public.admins (email) values ('a00000000@tec.mx');
delete from public.admins where email = 'a00000000@tec.mx';
```

Si alguien que no está en la lista pide el link, Supabase no le crea cuenta.

## Límites del plan gratis

- 500 MB de base de datos y 1 GB de fotos. El panel comprime cada foto (máx. 1600 px, WebP/JPEG),
  así que quedan de ~200–400 KB.
- **El proyecto se pausa si pasa una semana sin actividad.** Las visitas al blog cuentan como
  actividad; si aun así se pausa, se reactiva desde el dashboard y el sitio vuelve a mostrar
  los posts locales mientras tanto.

## Mover el proyecto a la cuenta del equipo

Se puede hacer sin perder nada: **Project Settings → General → Transfer project** a otra
organización (hay que ser Owner de la organización de origen y miembro de la de destino). La URL,
las llaves, los posts, los usuarios y las fotos se quedan igual, así que no hay que cambiar nada
en el sitio. También se puede invitar a alguien como Owner de la organización y luego salirse.
