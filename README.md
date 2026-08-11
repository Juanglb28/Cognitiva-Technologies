# Cognitiva Technologies — Sitio Web Corporativo

Sitio web con frontend estático (HTML5 + CSS3 + JS vanilla) y backend Node.js + Express para el formulario de contacto con reCAPTCHA v3 y envío de emails via Resend.

---

## Estructura del proyecto

```
cognitiva-deploy/
├── index.html                      # Landing page principal
├── cognitiva-identidad.html        # Página de Identidad Corporativa
├── acuerdo-privacidad.html         # Aviso de privacidad
├── politica-tratamiento-datos.html # Política de tratamiento de datos
├── vercel.json                     # Configuración Vercel (frontend)
├── netlify.toml                    # Configuración Netlify (frontend)
├── railway.json                    # Configuración Railway (frontend — servicio estático)
├── package.json                    # Dependencias Node.js del frontend (paquete "serve")
├── serve.json                      # Rewrites y headers para "serve" en Railway
├── requirements.txt                # Dependencias Python (servidor local)
├── README.md                       # Este archivo
└── backend/
    ├── server.js                   # Express API — /api/contact
    ├── package.json                # Dependencias Node.js
    ├── .env.example                # Variables de entorno (plantilla)
    ├── Procfile                    # Comando de arranque (Railway/Heroku-style)
    ├── railway.json                # Configuración Railway (backend — API)
    └── .gitignore                  # Exclusiones backend
```

---

## Dependencias externas (CDN)

El sitio consume los siguientes recursos externos en tiempo de carga. No requieren instalación local.

| Recurso | URL | Uso |
|---|---|---|
| Three.js r128 | cdnjs.cloudflare.com | Animación 3D del hero |
| Google Fonts — Lexend | fonts.googleapis.com | Tipografía headings |
| Google Fonts — Source Sans 3 | fonts.googleapis.com | Tipografía body |

> **Nota:** Para entornos sin acceso a internet (intranet, offline), estas dependencias deben descargarse y servirse localmente. Ver sección [Modo offline](#modo-offline).

---

## Desarrollo local

### Opción 1 — Python (sin instalación adicional)

```bash
# Python 3
python -m http.server 8080

# Abrir en el navegador:
# http://localhost:8080
```

### Opción 2 — Node.js (serve)

```bash
npm install -g serve
serve . -p 8080
```

### Opción 3 — VS Code Live Server

1. Instalar la extensión **Live Server** (Ritwick Dey)
2. Click derecho sobre `index.html` → **Open with Live Server**

### Opción 4 — PHP

```bash
php -S localhost:8080
```

---

## Despliegue en producción

### Vercel (recomendado — gratuito)

```bash
# 1. Instalar Vercel CLI
npm install -g vercel

# 2. Desde la carpeta del proyecto
vercel

# 3. Para producción
vercel --prod
```

O conectar el repositorio directamente desde [vercel.com](https://vercel.com) → **New Project** → importar repo → deploy automático.

El archivo `vercel.json` incluido configura los headers de seguridad y el routing correcto.

---

### Netlify (gratuito)

```bash
# 1. Instalar Netlify CLI
npm install -g netlify-cli

# 2. Desde la carpeta del proyecto
netlify deploy --dir .

# 3. Para producción
netlify deploy --dir . --prod
```

O arrastrar la carpeta directamente a [app.netlify.com/drop](https://app.netlify.com/drop).

El archivo `netlify.toml` incluido configura headers de seguridad y redirects.

---

### GitHub Pages

```bash
# 1. Crear repositorio en GitHub
git init
git add .
git commit -m "Initial deploy"
git remote add origin https://github.com/USUARIO/REPO.git
git push -u origin main

# 2. En GitHub: Settings → Pages → Branch: main → / (root) → Save
```

La URL será: `https://USUARIO.github.io/REPO/`

---

### Servidor propio (Apache / Nginx)

#### Apache
```bash
# Copiar los archivos al directorio web
cp -r . /var/www/html/cognitiva/

# Verificar permisos
chmod 644 /var/www/html/cognitiva/*.html
```

#### Nginx
```nginx
server {
    listen 80;
    server_name cognitiva.com www.cognitiva.com;
    root /var/www/html/cognitiva;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # Headers de seguridad
    add_header X-Frame-Options "SAMEORIGIN";
    add_header X-Content-Type-Options "nosniff";
    add_header X-XSS-Protection "1; mode=block";
    add_header Referrer-Policy "strict-origin-when-cross-origin";

    # Compresión
    gzip on;
    gzip_types text/html text/css application/javascript;
}
```

---

### Docker

```dockerfile
FROM nginx:alpine
COPY . /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

```bash
# Build y run
docker build -t cognitiva-web .
docker run -p 8080:80 cognitiva-web
```

---

## Modo offline

Para entornos sin internet, descargar las dependencias externas:

```bash
# Three.js
curl -o three.min.js https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js
```

Luego reemplazar en `index.html`:
```html
<!-- Antes -->
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>

<!-- Después -->
<script src="three.min.js"></script>
```

Para las fuentes, usar `font-display: swap` con fuentes del sistema como fallback, o descargar los archivos `.woff2` desde Google Fonts.

---

## Checklist pre-despliegue

- [ ] Verificar que todos los enlaces internos funcionan
- [ ] Confirmar que el formulario de contacto apunta al endpoint correcto
- [ ] Revisar meta tags OG para redes sociales (`og:image`, `og:url`)
- [ ] Configurar dominio personalizado en el proveedor elegido
- [ ] Activar HTTPS (automático en Vercel/Netlify)
- [ ] Verificar en dispositivos móviles (responsive)
- [ ] Configurar Google Analytics / tag de seguimiento si aplica
- [ ] Crear y subir `favicon.ico`

---

## Seguridad

Los archivos `vercel.json` y `netlify.toml` incluyen los siguientes headers de seguridad:

- `X-Frame-Options: SAMEORIGIN` — previene clickjacking
- `X-Content-Type-Options: nosniff` — previene MIME sniffing
- `X-XSS-Protection: 1; mode=block` — protección XSS básica
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` — restringe APIs del navegador no usadas

---

---

## Backend — Setup completo

### 1. Obtener claves

#### Google reCAPTCHA v3
1. Ir a [google.com/recaptcha/admin](https://www.google.com/recaptcha/admin)
2. **Crear sitio** → Tipo: **reCAPTCHA v3**
3. Agregar los dominios del sitio (ej: `cognitiva.com`, `localhost`)
4. Copiar:
   - **Site Key** (pública — va en el frontend)
   - **Secret Key** (privada — va en `.env` del backend, nunca en el frontend)

#### Resend
1. Crear cuenta en [resend.com](https://resend.com)
2. **API Keys** → **Create API Key** → copiar la clave (`re_...`)
3. **Domains** → verificar tu dominio (ej: `cognitiva.com`) para poder enviar desde `noreply@cognitiva.com`

---

### 2. Configurar variables de entorno

```bash
cd backend
cp .env.example .env
# Editar .env con los valores reales
```

Contenido de `.env`:
```
RESEND_API_KEY=re_tu_clave_real
EMAIL_TO=hola@cognitiva.com
EMAIL_FROM=noreply@cognitiva.com
RECAPTCHA_SECRET_KEY=6Le...tu_secret_key
RECAPTCHA_MIN_SCORE=0.5
ALLOWED_ORIGIN=https://cognitiva.com
```

---

### 3. Configurar claves en el frontend

En `index.html`, buscar las dos líneas con marcadores y reemplazar:

```html
<!-- En el <head> — reemplazar YOUR_RECAPTCHA_SITE_KEY -->
<script src="https://www.google.com/recaptcha/api.js?render=6Le...tu_site_key"></script>
```

```javascript
// En el <script> al final del body
var BACKEND_URL        = 'https://TU-PROYECTO.up.railway.app';
var RECAPTCHA_SITE_KEY = '6Le...tu_site_key';
```

---

### 4. Desarrollo local del backend

```bash
cd backend
npm install
node --watch server.js
# API disponible en http://localhost:3000
```

Para probar el endpoint:
```bash
curl -X POST http://localhost:3000/api/contact \
  -H "Content-Type: application/json" \
  -d '{"nombre":"Test","celular":"3001234567","email":"test@test.com","empresa":"Empresa","reto":"Descripción del reto de prueba","recaptchaToken":"token-de-prueba"}'
```

> **Nota:** En desarrollo local el token reCAPTCHA fallará la verificación con Google. Para tests locales puedes comentar temporalmente el bloque de verificación reCAPTCHA en `server.js`.

---

### 5. Despliegue completo en Railway (frontend + backend)

Este proyecto se despliega en Railway como **dos servicios independientes** dentro del mismo proyecto, apuntando ambos al mismo repositorio de GitHub pero con **Root Directory** distinto. Ya están incluidos los archivos `railway.json` necesarios para cada uno.

| Servicio | Root Directory | Config | Arranca con |
|---|---|---|---|
| `cognitiva-web` (frontend) | `/` (raíz de `cognitiva-deploy`) | `railway.json` + `package.json` + `serve.json` | `npx serve -l $PORT .` |
| `cognitiva-api` (backend) | `/backend` | `railway.json` + `Procfile` | `node server.js` |

El frontend usa el paquete [`serve`](https://www.npmjs.com/package/serve) como servidor de archivos estáticos (Railway necesita un proceso escuchando en `$PORT`, no sirve HTML "suelto" como Netlify/Vercel). El archivo `serve.json` replica los mismos rewrites (`/identidad`, `/privacidad`, `/datos`) y headers de seguridad que ya usan `vercel.json` y `netlify.toml`.

#### Opción A — Desde el dashboard web (recomendado)

1. Subir `cognitiva-deploy/` a un repositorio de GitHub (si aún no está).
2. En [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo** → seleccionar el repo.
3. **Servicio backend:**
   - En el servicio creado, ir a **Settings → Root Directory** → poner `backend`
   - Renombrar el servicio a `cognitiva-api` (opcional, en **Settings → Service Name**)
   - En **Variables**, agregar todas las claves de `backend/.env.example` con sus valores reales (`RESEND_API_KEY`, `EMAIL_TO`, `EMAIL_FROM`, `RECAPTCHA_SECRET_KEY`, `RECAPTCHA_MIN_SCORE`, `ALLOWED_ORIGIN`)
   - En **Settings → Networking** → **Generate Domain** para obtener la URL pública (ej. `https://cognitiva-api.up.railway.app`)
4. **Servicio frontend:**
   - En el mismo proyecto, **+ New → GitHub Repo** → seleccionar otra vez el mismo repo
   - **Settings → Root Directory** → dejar en `/` (raíz de `cognitiva-deploy`)
   - Renombrar a `cognitiva-web` (opcional)
   - **Settings → Networking** → **Generate Domain**
5. Antes de desplegar el frontend, actualizar en `index.html` (líneas ~2424 y ~2427):
   ```javascript
   var BACKEND_URL        = 'https://cognitiva-api.up.railway.app'; // URL real del servicio backend
   var RECAPTCHA_SITE_KEY = '6Le...tu_site_key';
   ```
   y en el `<head>`:
   ```html
   <script src="https://www.google.com/recaptcha/api.js?render=6Le...tu_site_key" async defer></script>
   ```
6. Hacer commit y push — Railway redesplegará automáticamente ambos servicios en cada push (si el auto-deploy está activado).

#### Opción B — Desde la CLI

```bash
npm install -g @railway/cli
railway login

# Backend
cd backend
railway init                 # crear/asociar proyecto
railway up                   # desplegar
railway variables --set "RESEND_API_KEY=re_..." --set "EMAIL_TO=hola@cognitiva.com" \
  --set "EMAIL_FROM=noreply@cognitiva.com" --set "RECAPTCHA_SECRET_KEY=6Le..." \
  --set "RECAPTCHA_MIN_SCORE=0.5" --set "ALLOWED_ORIGIN=https://TU-FRONTEND.up.railway.app"
railway domain                # genera URL pública del backend

# Frontend (desde la raíz de cognitiva-deploy)
cd ..
railway init                 # segundo servicio en el mismo proyecto (o `railway link` a uno existente)
railway up
railway domain                # genera URL pública del frontend
```

La URL pública del backend (ej: `https://cognitiva-api.up.railway.app`) es la que va en `BACKEND_URL` del frontend.

---

### 6. Actualizar CORS en producción

Una vez desplegado el frontend en su dominio final (el generado por Railway o un dominio propio), actualizar en el servicio backend de Railway la variable:
```
ALLOWED_ORIGIN=https://cognitiva-web.up.railway.app
```
(o el/los dominios personalizados, separados por coma si son varios).

---

## Seguridad implementada

| Capa | Mecanismo |
|---|---|
| reCAPTCHA v3 | Score ≥ 0.5, verificado server-side |
| Rate limiting | Máx 5 envíos / IP / 15 min |
| Helmet | Headers OWASP (X-Frame-Options, CSP, etc.) |
| CORS | Solo el dominio configurado |
| Validación | Campos validados y sanitizados (validator.js) |
| Payload limit | 16 KB máx para prevenir DoS |

---

## Soporte

Para consultas técnicas: susana.gonzalez@swiftbots.com.co
