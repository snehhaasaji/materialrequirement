const crypto = require('crypto');

function encryptPassword(password) {
    const algorithm = 'aes-256-cbc';
    const key = crypto.randomBytes(32);
    const iv = crypto.randomBytes(16);

    const cipher = crypto.createCipheriv(algorithm, key, iv);
    let encrypted = cipher.update(password, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    return {
        encryptedPassword: encrypted,
        key: key.toString('hex'),
        iv: iv.toString('hex')
    };
}
const result = encryptPassword('123');
console.log(result);
