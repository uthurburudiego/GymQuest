import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { conectarBaseDatos } from './config/baseDatos.js';
import rutasAutenticacion from './rutas/autenticacion.js';
import rutasDatos from './rutas/datos.js';
import rutasRanking from './rutas/ranking.js';

const app = express();
const PUERTO = process.env.PORT || 4000;

const origenesPermitidos = [
  'http://localhost:5173',
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(
  cors({
    origin: origenesPermitidos,
    credentials: true
  })
);
app.use(express.json({ limit: '5mb' }));

app.get('/api/salud', (_req, res) => {
  res.json({ estado: 'ok', app: 'GymQuest API' });
});

app.use('/api/auth', rutasAutenticacion);
app.use('/api/datos', rutasDatos);
app.use('/api/ranking', rutasRanking);

conectarBaseDatos().then(() => {
  app.listen(PUERTO, () => {
    console.log(`🚀 Servidor GymQuest escuchando en el puerto ${PUERTO}`);
  });
});