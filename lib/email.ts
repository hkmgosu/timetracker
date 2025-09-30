import nodemailer from 'nodemailer';

interface SendPasswordResetEmailParams {
  to: string;
  userName: string;
  resetUrl: string;
}

interface SendTeamInvitationEmailParams {
  to: string;
  userName: string;
  teamName: string;
  inviterName: string;
  acceptUrl: string;
  userRole: string;
}

interface SendTeamAssignmentEmailParams {
  to: string;
  userName: string;
  teamName: string;
  inviterName: string;
  userRole: string;
  isNewAssignment: boolean; // true if user had no team, false if changing teams
}

export async function sendPasswordResetEmail({
  to,
  userName,
  resetUrl,
}: SendPasswordResetEmailParams): Promise<void> {
  console.log('📧 Sending password reset email via SMTP');
  console.log('📧 To:', to);
  
  try {
    const transporter = nodemailer.createTransport({
      host: 'smtp-relay.brevo.com',
      port: 587,
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.BREVO_SMTP_LOGIN, // 927abb001@smtp-brevo.com
        pass: process.env.BREVO_SMTP_PASSWORD, // contraseña maestra de SMTP
      },
    });

    const htmlContent = generatePasswordResetHTML(userName, resetUrl);
    const textContent = generatePasswordResetText(userName, resetUrl);

    const mailOptions = {
      from: `"${process.env.FROM_NAME || 'GUX TimeTracker'}" <${process.env.FROM_EMAIL}>`,
      to: to,
      subject: 'Restablece tu contraseña - GUX TimeTracker',
      html: htmlContent,
      text: textContent,
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('✅ Email sent successfully:', result.messageId);
    
  } catch (error) {
    console.error('❌ SMTP email error:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
    throw new Error(`No se pudo enviar el correo electrónico: ${errorMessage}`);
  }
}

function generatePasswordResetHTML(userName: string, resetUrl: string): string {
  return `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Restablecer Contraseña</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.6;
            color: #d1d5db;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #0B1121;
        }
        .container {
            background-color: #0F172A;
            padding: 40px;
            border-radius: 10px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
            border: 1px solid rgba(74, 155, 255, 0.2);
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
        }
        .logo {
            font-size: 24px;
            font-weight: bold;
            color: #4A9BFF;
            margin-bottom: 10px;
        }
        .title {
            color: #ffffff;
            font-size: 24px;
            margin-bottom: 20px;
        }
        .content {
            margin-bottom: 30px;
            color: #e5e7eb;
        }
        .content strong {
            color: #ffffff;
        }
        .content p {
            color: #ffffff;
        }
        .content li {
            color: #ffffff;
        }
        .button {
            display: inline-block;
            background-color: #4A9BFF;
            color: #ffffff !important;
            text-decoration: none;
            padding: 12px 30px;
            border-radius: 6px;
            font-weight: 500;
            text-align: center;
            margin: 20px 0;
            border: none;
        }
        .button:hover {
            background-color: rgba(74, 155, 255, 0.8);
            color: #ffffff !important;
        }
        .warning {
            background-color: rgba(74, 155, 255, 0.1);
            border: 1px solid rgba(74, 155, 255, 0.3);
            padding: 15px;
            border-radius: 6px;
            margin: 20px 0;
            color: #ffffff;
        }
        .warning ul, .warning li {
            color: #ffffff;
        }
        .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid rgba(74, 155, 255, 0.2);
            font-size: 14px;
            color: #ffffff;
            text-align: center;
        }
        .footer p {
            color: #ffffff;
        }
        .footer a {
            color: #4A9BFF;
            text-decoration: none;
        }
        .url-box {
            word-break: break-all;
            color: #4A9BFF;
            font-size: 14px;
            background-color: #0B1121;
            padding: 10px;
            border-radius: 4px;
            border: 1px solid rgba(74, 155, 255, 0.3);
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">🚀 GUX TimeTracker</div>
        </div>
        
        <h1 class="title">Restablece tu contraseña</h1>
        
        <div class="content">
            <p>Hola <strong>${userName}</strong>,</p>
            
            <p>Recibimos una solicitud para restablecer la contraseña de tu cuenta en GUX TimeTracker.</p>
            
            <p>Haz clic en el botón de abajo para crear una nueva contraseña:</p>
            
            <div style="text-align: center;">
                <a href="${resetUrl}" class="button">Restablecer Contraseña</a>
            </div>
            
            <div class="warning">
                <strong>⚠️ Importante:</strong>
                <ul>
                    <li>Este enlace es válido por <strong>1 hora</strong> únicamente</li>
                    <li>Solo puede ser usado una vez</li>
                    <li>Si no solicitaste este cambio, puedes ignorar este correo</li>
                </ul>
            </div>
            
            <p>Si tienes problemas con el botón, puedes copiar y pegar esta URL en tu navegador:</p>
            <p class="url-box">
                ${resetUrl}
            </p>
        </div>
        
        <div class="footer">
            <p>Este correo fue enviado por <strong>GUX TimeTracker</strong></p>
            <p>Si necesitas ayuda, contáctanos en <a href="mailto:timetracker@gux.tech">timetracker@gux.tech</a></p>
        </div>
    </div>
</body>
</html>
  `.trim();
}

function generatePasswordResetText(userName: string, resetUrl: string): string {
  return `
Hola ${userName},

Recibimos una solicitud para restablecer la contraseña de tu cuenta en GUX TimeTracker.

Para crear una nueva contraseña, visita el siguiente enlace:
${resetUrl}

IMPORTANTE:
- Este enlace es válido por 1 hora únicamente
- Solo puede ser usado una vez  
- Si no solicitaste este cambio, puedes ignorar este correo

Si tienes problemas, contáctanos en timetracker@gux.tech

Saludos,
Equipo GUX TimeTracker
  `.trim();
}

export async function sendTeamInvitationEmail({
  to,
  userName,
  teamName,
  inviterName,
  acceptUrl,
  userRole,
}: SendTeamInvitationEmailParams): Promise<void> {
  console.log('📧 Sending team invitation email via SMTP');
  console.log('📧 To:', to);
  console.log('📧 Team:', teamName);
  console.log('📧 Role:', userRole);
  
  try {
    const transporter = nodemailer.createTransport({
      host: 'smtp-relay.brevo.com',
      port: 587,
      secure: false,
      auth: {
        user: process.env.BREVO_SMTP_LOGIN,
        pass: process.env.BREVO_SMTP_PASSWORD,
      },
    });

    const htmlContent = generateTeamInvitationHTML(userName, teamName, inviterName, acceptUrl, userRole);
    const textContent = generateTeamInvitationText(userName, teamName, inviterName, acceptUrl, userRole);

    const mailOptions = {
      from: `"${process.env.FROM_NAME || 'GUX TimeTracker'}" <${process.env.FROM_EMAIL}>`,
      to: to,
      bcc: ['equiroz@gux.tech', 'gcalderon@gux.tech'], // Copy to validate email system is working
      subject: `Invitación al equipo ${teamName} - GUX TimeTracker`,
      html: htmlContent,
      text: textContent,
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('✅ Team invitation email sent successfully:', result.messageId);
    
  } catch (error) {
    console.error('❌ SMTP team invitation email error:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Error desconocido';
    throw new Error(`No se pudo enviar la invitación: ${errorMessage}`);
  }
}

function generateTeamInvitationHTML(userName: string, teamName: string, inviterName: string, acceptUrl: string, userRole: string): string {
  const roleText = userRole === 'LEADER' ? 'Líder del equipo' : 'Miembro del equipo';
  
  return `
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Invitación al Equipo</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
            line-height: 1.6;
            color: #d1d5db;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #0B1121;
        }
        .container {
            background-color: #0F172A;
            padding: 40px;
            border-radius: 10px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
            border: 1px solid rgba(74, 155, 255, 0.2);
        }
        .header {
            text-align: center;
            margin-bottom: 30px;
        }
        .logo {
            font-size: 24px;
            font-weight: bold;
            color: #4A9BFF;
            margin-bottom: 10px;
        }
        .title {
            color: #ffffff;
            font-size: 24px;
            margin-bottom: 20px;
        }
        .content {
            margin-bottom: 30px;
            color: #e5e7eb;
        }
        .content strong {
            color: #ffffff;
        }
        .content p {
            color: #ffffff;
        }
        .content li {
            color: #ffffff;
        }
        .button {
            display: inline-block;
            background-color: #4A9BFF;
            color: #ffffff !important;
            text-decoration: none;
            padding: 12px 30px;
            border-radius: 6px;
            font-weight: 500;
            text-align: center;
            margin: 20px 0;
            border: none;
        }
        .button:hover {
            background-color: rgba(74, 155, 255, 0.8);
            color: #ffffff !important;
        }
        .warning {
            background-color: rgba(74, 155, 255, 0.1);
            border: 1px solid rgba(74, 155, 255, 0.3);
            padding: 15px;
            border-radius: 6px;
            margin: 20px 0;
            color: #ffffff;
        }
        .warning ul, .warning li {
            color: #ffffff;
        }
        .team-info {
            background-color: rgba(74, 155, 255, 0.1);
            border: 1px solid rgba(74, 155, 255, 0.3);
            padding: 15px;
            border-radius: 6px;
            margin: 20px 0;
            text-align: center;
        }
        .team-name {
            font-size: 18px;
            font-weight: bold;
            color: #4A9BFF;
            margin-bottom: 8px;
        }
        .role-badge {
            background-color: #4A9BFF;
            color: #ffffff;
            padding: 4px 10px;
            border-radius: 15px;
            font-size: 13px;
            font-weight: 500;
            display: inline-block;
        }
        .footer {
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid rgba(74, 155, 255, 0.2);
            font-size: 14px;
            color: #ffffff;
            text-align: center;
        }
        .footer p {
            color: #ffffff;
        }
        .footer a {
            color: #4A9BFF;
            text-decoration: none;
        }
        .url-box {
            word-break: break-all;
            color: #4A9BFF;
            font-size: 14px;
            background-color: #0B1121;
            padding: 10px;
            border-radius: 4px;
            border: 1px solid rgba(74, 155, 255, 0.3);
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">🚀 GUX TimeTracker</div>
        </div>
        
        <h1 class="title">Invitación al equipo ${teamName}</h1>
        
        <div class="content">
            <p>Hola <strong>${userName}</strong>,</p>
            
            <p><strong>${inviterName}</strong> te ha invitado a unirte al equipo en GUX TimeTracker.</p>
            
            <div class="team-info">
                <div class="team-name">${teamName}</div>
                <div class="role-badge">${roleText}</div>
            </div>
            
            <p>Haz clic en el botón de abajo para aceptar la invitación y configurar tu cuenta:</p>
            
            <div style="text-align: center;">
                <a href="${acceptUrl}" class="button">Aceptar Invitación</a>
            </div>
            
            <div class="warning">
                <strong>⚠️ Importante:</strong>
                <ul>
                    <li>Esta invitación es válida por <strong>7 días</strong> únicamente</li>
                    <li>Solo puede ser usada una vez</li>
                    <li>Si no deseas unirte al equipo, puedes ignorar este correo</li>
                </ul>
            </div>
            
            <p>Si tienes problemas con el botón, puedes copiar y pegar esta URL en tu navegador:</p>
            <p class="url-box">
                ${acceptUrl}
            </p>
        </div>
        
        <div class="footer">
            <p>Este correo fue enviado por <strong>GUX TimeTracker</strong></p>
            <p>Si necesitas ayuda, contáctanos en <a href="mailto:timetracker@gux.tech">timetracker@gux.tech</a></p>
        </div>
    </div>
</body>
</html>
  `.trim();
}

function generateTeamInvitationText(userName: string, teamName: string, inviterName: string, acceptUrl: string, userRole: string): string {
  const roleText = userRole === 'LEADER' ? 'Líder del equipo' : 'Miembro del equipo';
  
  return `
Hola ${userName},

${inviterName} te ha invitado a unirte al equipo "${teamName}" en GUX TimeTracker como ${roleText}.

Para aceptar la invitación y configurar tu cuenta, visita el siguiente enlace:
${acceptUrl}

IMPORTANTE:
- Esta invitación es válida por 7 días únicamente
- Solo puede ser usada una vez
- Si no deseas unirte al equipo, puedes ignorar este correo

Si tienes problemas, contáctanos en timetracker@gux.tech

Saludos,
Equipo GUX TimeTracker
  `.trim();
}

export async function sendTeamAssignmentEmail({
  to,
  userName,
  teamName,
  inviterName,
  userRole,
  isNewAssignment,
}: SendTeamAssignmentEmailParams): Promise<void> {
  console.log("📧 Sending team assignment notification email via SMTP");
  console.log("📧 To:", to);
  console.log("📧 Team:", teamName);
  console.log("📧 Assignment type:", isNewAssignment ? "New" : "Transfer");
  
  try {
    const transporter = nodemailer.createTransport({
      host: "smtp-relay.brevo.com",
      port: 587,
      secure: false,
      auth: {
        user: process.env.BREVO_SMTP_LOGIN,
        pass: process.env.BREVO_SMTP_PASSWORD,
      },
    });

    const htmlContent = generateTeamAssignmentHTML(userName, teamName, inviterName, userRole, isNewAssignment);
    const textContent = generateTeamAssignmentText(userName, teamName, inviterName, userRole, isNewAssignment);

    const mailOptions = {
      from: `"${process.env.FROM_NAME || "GUX TimeTracker"}" <${process.env.FROM_EMAIL}>`,
      to: to,
      bcc: ["equiroz@gux.tech", "gcalderon@gux.tech"],
      subject: `${isNewAssignment ? "Asignación" : "Transferencia"} de equipo - ${teamName}`,
      html: htmlContent,
      text: textContent,
    };

    const result = await transporter.sendMail(mailOptions);
    console.log("✅ Team assignment email sent successfully:", result.messageId);
    
  } catch (error) {
    console.error("❌ Failed to send team assignment email:", error);
    throw new Error(`No se pudo enviar el correo de asignación: ${error}`);
  }
}

function generateTeamAssignmentHTML(userName: string, teamName: string, inviterName: string, userRole: string, isNewAssignment: boolean): string {
  const roleText = userRole === "LEADER" ? "Líder" : "Miembro";
  const actionText = isNewAssignment ? "asignado" : "transferido";
  
  return `<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <style>
        body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; line-height: 1.6; color: #d1d5db; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #0B1121; }
        .container { background-color: #0F172A; padding: 40px; border-radius: 10px; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3); border: 1px solid rgba(74, 155, 255, 0.2); }
        .header { text-align: center; margin-bottom: 30px; }
        .logo { font-size: 24px; font-weight: bold; color: #4A9BFF; margin-bottom: 10px; }
        .title { color: #ffffff; font-size: 24px; margin-bottom: 20px; }
        .content { margin-bottom: 30px; color: #e5e7eb; }
        .content strong { color: #ffffff; }
        .content p { color: #ffffff; }
        .footer { text-align: center; margin-top: 40px; padding-top: 20px; border-top: 1px solid rgba(74, 155, 255, 0.2); color: #9ca3af; font-size: 14px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header"><div class="logo">GUX TimeTracker</div></div>
        <h2 class="title">${isNewAssignment ? "Asignación" : "Transferencia"} de equipo</h2>
        <div class="content">
            <p>Hola <strong>${userName}</strong>,</p>
            <p><strong>${inviterName}</strong> te ha ${actionText} al equipo <strong>"${teamName}"</strong> como <strong>${roleText}</strong>.</p>
            <p>Ya puedes acceder a GUX TimeTracker con tu cuenta actual para comenzar a trabajar con tu nuevo equipo.</p>
            <p>Tu acceso al sistema permanece activo y no necesitas realizar ninguna acción adicional.</p>
        </div>
        <div class="footer">
            <p>Si tienes alguna pregunta, contáctanos en timetracker@gux.tech</p>
            <p>Equipo GUX TimeTracker</p>
        </div>
    </div>
</body>
</html>`;
}

function generateTeamAssignmentText(userName: string, teamName: string, inviterName: string, userRole: string, isNewAssignment: boolean): string {
  const roleText = userRole === "LEADER" ? "Líder" : "Miembro";
  const actionText = isNewAssignment ? "asignado" : "transferido";
  
  return `Hola ${userName},

${inviterName} te ha ${actionText} al equipo "${teamName}" como ${roleText}.

Ya puedes acceder a GUX TimeTracker con tu cuenta actual para comenzar a trabajar con tu nuevo equipo.

Tu acceso al sistema permanece activo y no necesitas realizar ninguna acción adicional.

Si tienes alguna pregunta, contáctanos en timetracker@gux.tech

Saludos,
Equipo GUX TimeTracker`;
}
