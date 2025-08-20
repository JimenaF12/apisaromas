// helpers/email.js
const nodemailer = require('nodemailer');

async function enviarCodigoVerificacion(destinatario, nombreUsuario, codigo) {
    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: 'jimenafernandezramirez12@gmail.com',
            pass: 'lnmj coxu fwno zsot'
        }
    });

    const mailOptions = {
        from: '"Aromas de Café" <jimenafernandezramirez12@gmail.com>',
        to: destinatario,
        subject: 'Código de Verificación',
        html: `
            <h2>Hola ${nombreUsuario},</h2>
            <p>Tu código de verificación es:</p>
            <h1>${codigo}</h1>
            <p>Este código es válido por unos minutos.</p>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        return true;
    } catch (error) {
        console.error("Error al enviar correo:", error);
        return false;
    }
}

module.exports = { enviarCodigoVerificacion };
