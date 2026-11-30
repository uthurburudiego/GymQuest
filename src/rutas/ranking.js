import { Router } from 'express';
import { verificarToken } from '../middlewares/verificarToken.js';
import { Usuario } from '../modelos/Usuario.js';
import { Sesion } from '../modelos/Sesion.js';

const router = Router();
router.use(verificarToken);

const obtenerFechaISO = (diasDesplazamiento = 0) => {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() + diasDesplazamiento);
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `${anio}-${mes}-${dia}`;
};

const calcularRacha = (fechasSet) => {
  let racha = 0;
  let desp = fechasSet.has(obtenerFechaISO(0)) ? 0 : -1;
  while (fechasSet.has(obtenerFechaISO(desp))) {
    racha += 1;
    desp -= 1;
  }
  return racha;
};

router.get('/', async (req, res) => {
  try {
    const hace7Dias = obtenerFechaISO(-6);
    const [usuarios, todasLasSesiones] = await Promise.all([
      Usuario.find({ perfil: { $ne: null } }).select('perfil logrosDesbloqueados').lean(),
      Sesion.find().select('usuarioId fecha ejercicios duracionTotalSegundos volumenTotal').lean()
    ]);

    const sesionesPorUsuario = {};
    todasLasSesiones.forEach((s) => {
      const uid = String(s.usuarioId);
      if (!sesionesPorUsuario[uid]) sesionesPorUsuario[uid] = [];
      sesionesPorUsuario[uid].push(s);
    });

    const ranking = usuarios.map((u) => {
      const uid = String(u._id);
      const sesionesUsr = sesionesPorUsuario[uid] || [];
      const fechasSet = new Set(sesionesUsr.filter((s) => s.ejercicios?.length > 0).map((s) => s.fecha));

      const volumenTotal = sesionesUsr.reduce((acc, s) => acc + (s.volumenTotal || 0), 0);
      const minutosSemanales = Math.round(
        sesionesUsr
          .filter((s) => s.fecha >= hace7Dias)
          .reduce((acc, s) => acc + (s.duracionTotalSegundos || 0), 0) / 60
      );
      const totalEjercicios = sesionesUsr.reduce((acc, s) => acc + (s.ejercicios?.length || 0), 0);
      const xpTotal =
        totalEjercicios * 65 +
        Math.floor(volumenTotal / 250) +
        (u.logrosDesbloqueados?.length || 0) * 180;

      const nombre = u.perfil?.nombre || 'Atleta';

      return {
        _id: uid,
        nombre,
        avatar: nombre.slice(0, 2).toUpperCase(),
        rachaSemanal: calcularRacha(fechasSet),
        volumenTotal,
        minutosSemanales,
        nivel: Math.floor(xpTotal / 450) + 1,
        esUsuarioActual: uid === String(req.usuarioId)
      };
    });

    res.json(ranking);
  } catch (error) {
    console.error('Error generando ranking:', error);
    res.status(500).json({ error: 'Error al calcular el ranking comunitario' });
  }
});

export default router;