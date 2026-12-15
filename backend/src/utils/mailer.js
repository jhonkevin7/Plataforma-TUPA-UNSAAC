const nodemailer = require('nodemailer');

let transporterPromise = null;

/**
 * Crea (una sola vez) el transportador de correo.
 * - Si hay credenciales SMTP en .env, las usa (Gmail, Office365, SendGrid, etc).
 * - Si no, crea automáticamente una cuenta de prueba Ethereal para que puedas
 *   ver el correo simulado en un enlace de vista previa (ideal para desarrollo local).
 */
function getTransporter() {
  if (transporterPromise) return transporterPromise;

  transporterPromise = (async () => {
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD) {
      return nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
      });
    }
    // Fallback: cuenta de prueba Ethereal (no requiere configuración)
    const testAccount = await nodemailer.createTestAccount();
    console.log('\n📧 Usando cuenta SMTP de prueba (Ethereal) — configura SMTP_* en .env para correo real.');
    return nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      secure: false,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });
  })();

  return transporterPromise;
}

async function enviarCorreo({ to, subject, html }) {
  if (process.env.NODE_ENV === 'production' &&
      !(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD && process.env.SMTP_FROM)) {
    return { ok: false };
  }
  try {
    const transporter = await getTransporter();
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || '"PLADDES UNSAAC" <no-reply@unsaac.edu.pe>',
      to,
      subject,
      html,
    });
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.log(`📨 Correo simulado enviado. Vista previa: ${previewUrl}`);
    }
    return { ok: true, previewUrl };
  } catch (err) {
    console.error('Error enviando correo:', err.message);
    return { ok: false, error: err.message };
  }
}

function plantillaRegistro({ nombre, codigo, tramite, plazo }) {
  return `
  <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto">
    <div style="background:#6f1521;color:#fff;padding:20px;border-radius:8px 8px 0 0">
      <h2 style="margin:0">PLADDES — UNSAAC</h2>
    </div>
    <div style="padding:20px;border:1px solid #eee;border-top:none">
      <p>Hola <strong>${nombre}</strong>,</p>
      <p>Tu solicitud fue registrada correctamente:</p>
      <table style="width:100%;border-collapse:collapse;margin:16px 0">
        <tr><td style="padding:6px 0;color:#666">Trámite</td><td style="padding:6px 0"><strong>${tramite}</strong></td></tr>
        <tr><td style="padding:6px 0;color:#666">Código de seguimiento</td><td style="padding:6px 0"><strong>${codigo}</strong></td></tr>
        <tr><td style="padding:6px 0;color:#666">Plazo estimado</td><td style="padding:6px 0">${plazo} días hábiles</td></tr>
      </table>
      <p>Puedes consultar el estado de tu trámite en cualquier momento usando tu código de seguimiento.</p>
      <p style="color:#999;font-size:12px">Este es un mensaje automático, por favor no responder.</p>
    </div>
  </div>`;
}

function plantillaCambioEstado({ nombre, codigo, tramite, estadoNuevo, comentario }) {
  const estados = {
    registrado: 'Registrado',
    en_revision: 'En revisión de documentos',
    observado: 'Observado — requiere subsanación',
    aprobado: 'Aprobado',
    completado: 'Completado',
    archivado: 'Archivado',
  };
  return `
  <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto">
    <div style="background:#6f1521;color:#fff;padding:20px;border-radius:8px 8px 0 0">
      <h2 style="margin:0">PLADDES — UNSAAC</h2>
    </div>
    <div style="padding:20px;border:1px solid #eee;border-top:none">
      <p>Hola <strong>${nombre}</strong>,</p>
      <p>Tu trámite <strong>${tramite}</strong> (código <strong>${codigo}</strong>) cambió de estado:</p>
      <p style="background:#fff3cd;padding:12px;border-radius:8px;font-weight:bold">
        Nuevo estado: ${estados[estadoNuevo] || estadoNuevo}
      </p>
      ${comentario ? `<p><strong>Comentario:</strong> ${comentario}</p>` : ''}
      <p style="color:#999;font-size:12px">Este es un mensaje automático, por favor no responder.</p>
    </div>
  </div>`;
}

module.exports = { enviarCorreo, plantillaRegistro, plantillaCambioEstado };
