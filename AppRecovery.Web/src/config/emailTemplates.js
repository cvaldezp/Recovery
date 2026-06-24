export const emailTemplates = {
  base: `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <title>USFQ</title>
</head>
<body style="margin:0; padding:0; background-color:#efefef; font-family:Arial, Helvetica, sans-serif;">
    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#efefef; margin:0; padding:0;">
        <tr>
            <td align="center" style="padding:24px 12px;">
                <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="max-width:600px; margin:0 auto;">
                    <!-- Header -->
                    <tr>
                        <td align="center" style="background-color:#d4001a; border-radius:14px 14px 0 0; padding:30px 20px;">
                            <img src="https://www4.usfq.edu.ec/repo/images/W_USFQ_S.png" alt="USFQ" width="200" style="display:block; border:0; width:200px; max-width:100%; height:auto; margin:0 auto 14px auto;">
                            <div style="font-size:17px; line-height:24px; font-weight:bold; color:#ffffff; text-align:center;">{{Titulo}}</div>
                        </td>
                    </tr>
                    <!-- Contenido + disclaimer -->
                    <tr>
                        <td style="background-color:#ffffff; padding:28px 24px; font-size:16px; line-height:26px; color:#3f3f3f;">
                            {{Contenido}}
                            <!-- Aviso de Spam: aplica a todos los correos de usuario vía template base -->
                            <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-top:22px;">
                                <tr>
                                    <td style="background-color:#fff8e1; border-left:4px solid #f9a825; padding:12px 16px; font-size:13px; line-height:20px; color:#5d4037;">
                                        <strong style="color:#5d4037;">Importante:</strong>&nbsp;Si no encuentras este correo en tu bandeja de entrada, revisa tu carpeta de <strong style="color:#5d4037;">Correo No Deseado (Spam)</strong>.
                                    </td>
                                </tr>
                            </table>
                            <!-- Disclaimer institucional automático (compartido por todos los correos vía template base) -->
                            <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="margin-top:26px;">
                                <tr>
                                    <td style="border-top:1px solid #e0e0e0; padding-top:16px; font-size:11px; line-height:16px; color:#999999;">
                                        Este correo fue generado automáticamente por la USFQ. Por favor, no responda a este mensaje.
                                        Si requiere asistencia o tiene alguna consulta relacionada con esta solicitud,
                                        comuníquese con el equipo de soporte a través de
                                        <a href="mailto:dragonhelp@usfq.edu.ec" style="color:#b91b1b; text-decoration:none;">
                                            dragonhelp@usfq.edu.ec
                                        </a>.
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    <!-- Footer -->
                    <tr>
                        <td align="center" style="background-color:#f7f7f7; border-radius:0 0 14px 14px; padding:18px 16px; font-size:12px; line-height:18px; color:#777777;">
                            <strong style="color:#c40018;">Universidad San Francisco de Quito</strong><br>
                            Sistema de Recuperación de Cuentas
                        </td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
  `,
  recordarCuenta: `
<p style="margin:0 0 18px 0;">Hola,</p>
<p style="margin:0 0 18px 0;">De acuerdo con tu solicitud, te compartimos la información registrada de tu cuenta institucional:</p>
<p style="margin:0 0 10px 0;"><strong>Cuentas institucionales encontradas:</strong></p>
{{Cuentas}}
<p style="margin:18px 0 0 0;">Si no reconoces esta solicitud, puedes ignorar este mensaje.</p>
  `,
  recoveryCode: `
<p style="margin:0 0 18px 0;">Hola,</p>
<p style="margin:0 0 18px 0;">Recibimos una solicitud para recuperar la contraseña de tu cuenta institucional.</p>
<p style="margin:0 0 14px 0;">Este es tu código de verificación:</p>
<div style="text-align:center; margin:22px 0;">
    <span style="display:inline-block; font-size:34px; font-weight:bold; letter-spacing:6px; color:#b91b1b; border:1px solid #e2e2e2; padding:14px 24px; background:#fafafa;">
        {{Codigo}}
    </span>
</div>
<p style="margin:0 0 18px 0; text-align:center; color:#666; font-size:14px;">O si prefieres, haz clic en el siguiente botón:</p>
<div style="text-align:center; margin:20px 0;">
    <a href="{{Enlace}}" style="display:inline-block; padding:12px 24px; background-color:#b91b1b; color:#ffffff; text-decoration:none; font-weight:bold; border-radius:6px;">Continuar Recuperación</a>
</div>
<p style="margin:0;">Si no reconoces esta solicitud, simplemente ignora este correo.</p>
  `
};

export const renderTemplate = (templateName, data) => {
  let html = emailTemplates[templateName];
  if (!html) return "";
  
  Object.keys(data).forEach(key => {
    const placeholder = new RegExp(`{{${key}}}`, 'g');
    html = html.replace(placeholder, data[key]);
  });
  
  return html;
};
