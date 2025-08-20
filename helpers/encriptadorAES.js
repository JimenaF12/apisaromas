// helpers/encriptadorAES.js
const crypto = require('crypto');

const key = Buffer.from('1234567890123456', 'utf8'); // 16 bytes
const iv = Buffer.from('6543210987654321', 'utf8');  // 16 bytes

function encriptar(textoPlano) {
    const cipher = crypto.createCipheriv('aes-128-cbc', key, iv);
    let encrypted = cipher.update(textoPlano, 'utf8', 'base64');
    encrypted += cipher.final('base64');
    return encrypted;
}

function desencriptar(textoEncriptado) {
    const decipher = crypto.createDecipheriv('aes-128-cbc', key, iv);
    let decrypted = decipher.update(textoEncriptado, 'base64', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
}

module.exports = {
    encriptar,
    desencriptar
};
