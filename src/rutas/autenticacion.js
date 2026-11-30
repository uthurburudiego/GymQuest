import { Router } from 'express';
import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import { Usuario } from '../modelos/Usuario.js';

const router = Router();
const clienteGoogle = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

router.post('/google', async (req, res) => {
  try {
    const { credencial } = req.body;
    if (!credencial) {
      return res.status(400).json({ error: 'Falta la credencial de Google' });
    }

    const ticket = await clienteGoogle.verifyIdToken({
      idToken: credencial,
      audience: process.env.GOOGLE_CLIENT_ID
    });

    const payload = ticket.getPayload();
    const { sub: googleId, email, name: nombreGoogle, picture: fotoGoogle } = payload;

    let usuario = await Usuario.findOne({ googleId });
    let esNuevo = false;

    if (!usuario) {
      usuario = await Usuario.create({
        googleId,
        email,
        nombreGoogle,
        fotoGoogle
      });
      esNuevo = true;
    } else if (usuario.fotoGoogle !== fotoGoogle || usuario.nombreGoogle !== nombreGoogle) {
      usuario.fotoGoogle = fotoGoogle;
      usuario.nombreGoogle = nombreGoogle;
      await usuario.save();
    }

    const token = jwt.sign(
      { usuarioId: usuario._id, email: usuario.email },
      process.env.JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({
      token,
      esNuevo,
      tieneDatosEnNube: Boolean(usuario.perfil),
      cuenta: {
        email: usuario.email,
        nombreGoogle: usuario.nombreGoogle,
        fotoGoogle: usuario.fotoGoogle
      }
    });
  } catch (error) {
    console.error('Error en autenticación con Google:', error);
    res.status(401).json({ error: 'No se pudo verificar la cuenta de Google' });
  }
});

export default router;