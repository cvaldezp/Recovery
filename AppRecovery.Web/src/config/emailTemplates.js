export const emailTemplates = {
  base: `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <title>USFQ</title>
</head>
<body style="margin:0; padding:0; background-color:#efefef; font-family:Arial, Helvetica, sans-serif;">
    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#efefef; margin:0; padding:0;">
        <tr>
            <td align="center" style="padding:30px 10px;">
                <table role="presentation" width="620" border="0" cellspacing="0" cellpadding="0" style="width:620px; max-width:620px;">
                    <tr>
                        <td style="padding:0;">
                            <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#d4001a; border-top-left-radius:18px; border-top-right-radius:18px; overflow:hidden;">
                                <tr>
                                    <td align="center" style="padding:34px 20px 32px 20px;">
                                        <img src="https://www4.usfq.edu.ec/repo/images/W_USFQ_S.png" alt="USFQ" width="210" style="display:block; border:0; width:210px; height:auto; margin:0 auto 18px auto;">
                                        <div style="font-size:18px; line-height:26px; font-weight:bold; color:#ffffff; text-align:center;">
                                            {{Titulo}}
                                        </div>
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:0;">
                            <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#ffffff;">
                                <tr>
                                    <td style="padding:38px 36px 34px 36px; font-size:16px; line-height:28px; color:#3f3f3f;">
                                        {{Contenido}}
                                    </td>
                                </tr>
                            </table>
                        </td>
                    </tr>
                    <tr>
                        <td style="padding:0;">
                            <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#f7f7f7; border-bottom-left-radius:18px; border-bottom-right-radius:18px; overflow:hidden;">
                                <tr>
                                    <td align="center" style="padding:18px 15px 20px 15px; font-size:12px; line-height:18px; color:#777777;">
                                        <strong style="color:#c40018;">Universidad San Francisco de Quito</strong><br>
                                        Sistema de Recuperación de Cuentas • USFQ
                                    </td>
                                </tr>
                            </table>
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
