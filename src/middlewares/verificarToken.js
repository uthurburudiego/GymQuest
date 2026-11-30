import jwt from 'jsonwebtoken';

export const verificarToken = (req, res, next) => {
  const cabecera = req.headers.authorization;
  if (!cabecera || !cabecera.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token no proporcionado' });
  }

  const token = cabecera.split(' ')[1];
  try {
    const decodificado = jwt.verify(token, process.env.JWT_SECRET);
    req.usuarioId = decodificado.usuarioId;
    next();
  } catch {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
};