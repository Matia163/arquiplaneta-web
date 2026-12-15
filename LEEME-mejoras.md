# Arquiplaneta — notas internas del sitio (actualizado 13/12/2026)

Notas de trabajo. No se publican: Netlify devuelve 404 para este archivo y para `/tools/`.

## Estructura
- Sitio estático (HTML/CSS/JS, sin build). Netlify publica la carpeta raíz (`netlify.toml`).
- Repositorio: GitHub `Matia163/arquiplaneta-web` (privado).
- **Español**: `index.html` (home), `documentacion-ejecutiva.html`, `modelado-bim.html`, `coordinacion-bim.html`, `banco-de-horas.html`, guías `que-es-la-coordinacion-bim.html` y `que-incluye-la-documentacion-ejecutiva.html`, `privacidad.html`, `gracias.html`, `404.html`.
- **Inglés** (`en/`): `index.html` (home), `construction-documents.html`, `bim-modeling.html`, `bim-coordination.html`, `hour-bank.html`, `what-is-bim-coordination.html`, `what-construction-documents-include.html`, `privacy.html`.
- Textos de la home en ambos idiomas: `js/i18n-strings.js` (mismas claves en `es` y `en`).
- `en/index.html` **se genera**, no se edita a mano: después de tocar `index.html` o `js/i18n-strings.js`, correr `cd tools` → `npm run build-en`.
- Las subpáginas en inglés son estáticas: si cambia una subpágina en español, actualizar también su par en `en/`.
- Vista previa local con las URLs reales (`/en/`, etc.): `cd tools` → `npm run preview` → http://localhost:8080. Abriendo `index.html` como archivo, el idioma se cambia en la misma página.
- Caché: al cambiar un CSS/JS, subir el `?v=` en todas las páginas que lo cargan.

## SEO / GEO
- `hreflang` es/en/x-default recíprocos en todos los pares de páginas; selector de idioma con enlaces reales (`/` y `/en/`).
- `sitemap.xml`: 16 URLs con alternativas de idioma. `robots.txt` apunta al sitemap.
- JSON-LD: Organization/ProfessionalService (con fundadora), WebSite y FAQPage en la home; Service, Article y BreadcrumbList en las subpáginas.
- `llms.txt` con resumen del negocio y enlaces a todas las páginas: actualizarlo si se agregan páginas.

## Formulario `consulta` (Netlify Forms)
Columnas para la planilla, en el orden en que llegan:
nombre | empresa | email | necesidad | modalidad | descripcion | idioma | acepta_novedades | utm_source | utm_medium | utm_campaign | pagina_origen | created_at

Las subpáginas enlazan a `/?modalidad=…&necesidad=…#consulta`, que preselecciona esos campos.

## Pendiente
1. (Hecho 15/12/2026) Netlify vinculado al repositorio, que es público porque el plan gratis solo publica repos privados de un único colaborador. Cada push a `main` se publica solo.
2. Confirmar que el formulario aparece en Netlify Forms y conectarlo con Make/Zapier → Google Sheet.
3. Search Console: metaetiqueta de verificación agregada en el `<head>` de `index.html` (15/12/2026); no borrarla. Falta reenviar el sitemap y pedir indexación de `/en/`.
4. Bing Webmaster Tools: metaetiqueta `msvalidate.01` agregada en `index.html` (15/12/2026); no borrarla. Enviar el sitemap también en Bing.
5. Redirección de `*.netlify.app` al dominio: está comentada en `netlify.toml`; activarla cuando el dominio esté confirmado.
6. Revisar los textos en inglés.
7. (Hecho 15/12/2026) Fuentes alojadas en `fonts/`, con reservas ajustadas en `css/tokens.css` para que el texto no salte. Si se cambia una fuente, volver a medir esos valores.
8. GA4: requiere el ID de medición y aviso de cookies.
