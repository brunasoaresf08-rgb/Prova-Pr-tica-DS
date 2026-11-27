const jwt = require('jsonwebtoken');

function verificarToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({erro: 'Acesso negado. Faça login primeiro.'});
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, usuarioDecodificado) => {
        if (err) {
            return res.status(401).json({erro: 'Sessão expirada. Faça login novamente.'});
        }

        req.usuario = usuarioDecodificado;
        next();
    });
}

module.exports = verificarToken;