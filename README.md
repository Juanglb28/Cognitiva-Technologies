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
├── requirements.txt                # Dependencias Python (servidor local)
├── README.md                       # Este archivo
└── backend/
    ├── server.js                   # Express API — /api/contact
    ├── package.json                # Dependencias Node.js
    ├── .env.example                # Variables de entorno (plantilla)
    ├── Procfile                    # Comando de arranque para Railway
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

### 5. Despliegue del backend en Railway

```bash
# 1. Crear cuenta en railway.app
# 2. Instalar CLI
npm install -g @railway/cli

# 3. Login
railway login

# 4. Desde la carpeta backend/
cd backend
railway init        # crear nuevo proyecto
railway up          # desplegar

# 5. Agregar variables de entorno en el dashboard de Railway:
#    railway.app → tu proyecto → Variables → agregar todas las de .env
```

O alternativamente desde el dashboard web:
1. [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub**
2. Seleccionar el repo → configurar **Root Directory** como `/backend`
3. En **Variables** agregar todas las claves del `.env`
4. Railway detecta el `Procfile` y ejecuta `node server.js`

La URL pública del backend (ej: `https://cognitiva-api.up.railway.app`) es la que va en `BACKEND_URL` del frontend.

---

### 6. Actualizar CORS en producción

Una vez desplegado el frontend en su dominio final, actualizar en Railway la variable:
```
ALLOWED_ORIGIN=https://cognitiva.com
```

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
