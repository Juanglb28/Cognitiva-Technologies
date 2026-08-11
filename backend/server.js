'use strict';

const express      = require('express');
const helmet       = require('helmet');
const cors         = require('cors');
const rateLimit    = require('express-rate-limit');
const { Resend }   = require('resend');
const validator    = require('validator');

// ── Environment ──────────────────────────────────────────────────────────────
const PORT               = process.env.PORT || 3000;
const RESEND_API_KEY     = process.env.RESEND_API_KEY;
const RECAPTCHA_SECRET   = process.env.RECAPTCHA_SECRET_KEY;
const RECAPTCHA_SCORE    = parseFloat(process.env.RECAPTCHA_MIN_SCORE || '0.5');
const ALLOWED_ORIGIN     = process.env.ALLOWED_ORIGIN || '*';   // ej: https://cognitiva.com
const EMAIL_TO           = process.env.EMAIL_TO;                // destino de los leads
const EMAIL_FROM         = process.env.EMAIL_FROM;              // remitente verificado en Resend

// ── Validate required env vars on startup ─────────────────────────────────
['RESEND_API_KEY', 'RECAPTCHA_SECRET_KEY', 'EMAIL_TO', 'EMAIL_FROM'].forEach(key => {
  if (!process.env[key]) {
    console.error(`[FATAL] Missing env var: ${key}`);
    process.exit(1);
  }
});

const resend = new Resend(RESEND_API_KEY);
const app    = express();

// Railway's edge is a single reverse-proxy hop in front of this app; trust
// only that hop's X-Forwarded-For so express-rate-limit can read the real
// client IP instead of erroring on every request.
app.set('trust proxy', 1);

// ── Security headers (OWASP) ──────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: false,   // frontend gestiona su propio CSP
}));

// ── CORS ──────────────────────────────────────────────────────────────────
app.use(cors({
  origin: ALLOWED_ORIGIN === '*' ? '*' : ALLOWED_ORIGIN.split(',').map(s => s.trim()),
  methods: ['POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type'],
}));

// ── Body parser (limita payload a 16 KB para prevenir DoS) ────────────────
app.use(express.json({ limit: '16kb' }));

// ── Rate limiter: máx 5 envíos por IP cada 15 minutos ────────────────────
const limiter = rateLimit({
  windowMs : 15 * 60 * 1000,
  max      : 5,
  standardHeaders: true,
  legacyHeaders  : false,
  message : { error: 'Demasiadas solicitudes. Intenta de nuevo en 15 minutos.' },
});

// ── Health check ──────────────────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

// ── POST /api/contact ─────────────────────────────────────────────────────
app.post('/api/contact', limiter, async (req, res) => {
  const { nombre, celular, email, empresa, reto, recaptchaToken } = req.body;

  // 1. Validación de campos requeridos
  const errors = [];
  if (!nombre  || nombre.trim().length  < 3)   errors.push('nombre');
  if (!celular || !/^[\d\s+\-()\\.]{7,20}$/.test(celular.trim())) errors.push('celular');
  if (!email   || !validator.isEmail(email))    errors.push('email');
  if (!empresa || empresa.trim().length  < 2)   errors.push('empresa');
  if (!reto    || reto.trim().length     < 10)  errors.push('reto');
  if (!recaptchaToken)                           errors.push('recaptchaToken');

  if (errors.length) {
    return res.status(422).json({ error: 'Campos inválidos', fields: errors });
  }

  // 2. Verificar reCAPTCHA v3 con Google
  try {
    const gcRes = await fetch(
      `https://www.google.com/recaptcha/api/siteverify?secret=${RECAPTCHA_SECRET}&response=${recaptchaToken}`,
      { method: 'POST' }
    );
    const gc = await gcRes.json();

    if (!gc.success || gc.score < RECAPTCHA_SCORE) {
      console.warn('[reCAPTCHA] Rejected — score:', gc.score, 'success:', gc.success);
      return res.status(403).json({ error: 'Verificación de seguridad fallida. Intenta de nuevo.' });
    }
  } catch (err) {
    console.error('[reCAPTCHA] Verification error:', err);
    return res.status(503).json({ error: 'No se pudo verificar la sesión. Intenta de nuevo.' });
  }

  // 3. Sanitizar inputs antes de incluirlos en el email
  const safe = {
    nombre  : validator.escape(nombre.trim()),
    celular : validator.escape(celular.trim()),
    email   : validator.normalizeEmail(email.trim()) || email.trim(),
    empresa : validator.escape(empresa.trim()),
    reto    : validator.escape(reto.trim()),
  };

  // 4. Enviar email via Resend
  try {
    await resend.emails.send({
      from   : `Cognitiva Web <${EMAIL_FROM}>`,
      to     : [EMAIL_TO],
      replyTo: safe.email,
      subject: `Nuevo lead — ${safe.empresa} · ${safe.nombre}`,
      html   : buildEmailHtml(safe),
      text   : buildEmailText(safe),
    });

    return res.status(200).json({ success: true, message: 'Mensaje recibido. Te contactaremos pronto.' });
  } catch (err) {
    console.error('[Resend] Send error:', err);
    return res.status(500).json({ error: 'Error al enviar el mensaje. Intenta de nuevo.' });
  }
});

// ── 404 catch-all ─────────────────────────────────────────────────────────
app.use((_req, res) => res.status(404).json({ error: 'Ruta no encontrada' }));

// ── Email templates ───────────────────────────────────────────────────────
function buildEmailHtml({ nombre, celular, email, empresa, reto }) {
  return `
<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background:#080B12;font-family:'Helvetica Neue',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#080B12;padding:32px 16px;">
    <tr><td align="center">
      <table width="560" cellpadding="0" cellspacing="0" style="background:#0F1420;border:1px solid rgba(139,92,246,0.22);border-radius:16px;overflow:hidden;max-width:560px;">

        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#8B5CF6 0%,#0EA5E9 100%);padding:28px 36px;">
            <h1 style="margin:0;color:#fff;font-size:20px;font-weight:700;letter-spacing:-0.02em;">
              🚀 Nuevo Lead — Cognitiva Technologies
            </h1>
            <p style="margin:6px 0 0;color:rgba(255,255,255,0.8);font-size:13px;">Formulario de contacto web</p>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding:32px 36px;">
            ${field('Nombre',  nombre)}
            ${field('Empresa', empresa)}
            ${field('Email',   `<a href="mailto:${email}" style="color:#C4B5FD;">${email}</a>`)}
            ${field('Celular', celular)}

            <!-- Reto -->
            <div style="margin-top:24px;">
              <p style="margin:0 0 8px;font-size:11px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#8892B0;">Descripción del reto</p>
              <div style="background:#141927;border-left:3px solid #8B5CF6;border-radius:0 8px 8px 0;padding:16px 20px;color:#F0F4FF;font-size:14px;line-height:1.7;">${reto}</div>
            </div>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="padding:16px 36px 28px;border-top:1px solid rgba(255,255,255,0.05);">
            <p style="margin:0;color:#4A5568;font-size:12px;">Cognitiva Technologies · Este mensaje fue enviado desde el formulario de contacto del sitio web.</p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function field(label, value) {
  return `
    <div style="margin-bottom:16px;">
      <p style="margin:0 0 4px;font-size:11px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#8892B0;">${label}</p>
      <p style="margin:0;font-size:15px;color:#F0F4FF;">${value}</p>
    </div>`;
}

function buildEmailText({ nombre, celular, email, empresa, reto }) {
  return [
    'NUEVO LEAD — COGNITIVA TECHNOLOGIES',
    '=====================================',
    `Nombre:  ${nombre}`,
    `Empresa: ${empresa}`,
    `Email:   ${email}`,
    `Celular: ${celular}`,
    '',
    'Reto:',
    reto,
    '',
    '—',
    'Cognitiva Technologies · Formulario de contacto web',
  ].join('\n');
}

// ── Start ─────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`[Cognitiva API] Server running on port ${PORT}`);
});
