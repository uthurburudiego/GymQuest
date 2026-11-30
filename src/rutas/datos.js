import { Router } from 'express';
import { verificarToken } from '../middlewares/verificarToken.js';
import { Usuario } from '../modelos/Usuario.js';
import { Sesion } from '../modelos/Sesion.js';
import { Nutricion } from '../modelos/Nutricion.js';

const router = Router();
router.use(verificarToken);

// Descargar todo el estado del usuario
router.get('/', async (req, res) => {
  try {
    const [usuario, sesionesDocs, nutricionDocs] = await Promise.all([
      Usuario.findById(req.usuarioId).lean(),
      Sesion.find({ usuarioId: req.usuarioId }).sort({ fecha: 1 }).lean(),
      Nutricion.find({ usuarioId: req.usuarioId }).lean()
    ]);

    if (!usuario) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    const sesiones = sesionesDocs.map((s) => ({
      _id: s.idLocal || String(s._id),
      fecha: s.fecha,
      ejercicios: s.ejercicios || [],
      duracionTotalSegundos: s.duracionTotalSegundos || 0,
      volumenTotal: s.volumenTotal || 0
    }));

    const nutricion = {};
    nutricionDocs.forEach((doc) => {
      nutricion[doc.fecha] = doc.comidas || [];
    });

    res.json({
      perfil: usuario.perfil,
      ejercicios: usuario.ejercicios,
      sesiones,
      nutricion,
      logrosDesbloqueados: usuario.logrosDesbloqueados,
      configAlertas: usuario.configAlertas
    });
  } catch (error) {
    console.error('Error obteniendo datos:', error);
    res.status(500).json({ error: 'Error al obtener los datos del usuario' });
  }
});

// Sincronizar cambios (perfil, ejercicios, sesiones, nutrición, logros o alertas)
router.put('/sincronizar', async (req, res) => {
  try {
    const { perfil, ejercicios, sesiones, nutricion, logrosDesbloqueados, configAlertas } = req.body;

    // 1. Actualizar campos del documento Usuario
    const actualizacionUsuario = {};
    if (perfil !== undefined) actualizacionUsuario.perfil = perfil;
    if (ejercicios !== undefined) actualizacionUsuario.ejercicios = ejercicios;
    if (logrosDesbloqueados !== undefined) actualizacionUsuario.logrosDesbloqueados = logrosDesbloqueados;
    if (configAlertas !== undefined) actualizacionUsuario.configAlertas = configAlertas;

    if (Object.keys(actualizacionUsuario).length > 0) {
      await Usuario.findByIdAndUpdate(req.usuarioId, { $set: actualizacionUsuario });
    }

    // 2. Sincronizar sesiones (upsert por fecha y limpieza de fechas vacías/movidas)
    if (Array.isArray(sesiones)) {
      const fechasActivas = sesiones.map((s) => s.fecha);
      await Sesion.deleteMany({ usuarioId: req.usuarioId, fecha: { $nin: fechasActivas } });

      const operacionesSesiones = sesiones.map((s) => ({
        updateOne: {
          filter: { usuarioId: req.usuarioId, fecha: s.fecha },
          update: {
            $set: {
              idLocal: s._id || '',
              ejercicios: s.ejercicios || [],
              duracionTotalSegundos: s.duracionTotalSegundos || 0,
              volumenTotal: s.volumenTotal || 0
            }
          },
          upsert: true
        }
      }));

      if (operacionesSesiones.length > 0) {
        await Sesion.bulkWrite(operacionesSesiones);
      }
    }

    // 3. Sincronizar nutrición (mapa { [fecha]: comidas[] })
    if (nutricion && typeof nutricion === 'object') {
      const operacionesNutricion = Object.entries(nutricion).map(([fecha, comidas]) => ({
        updateOne: {
          filter: { usuarioId: req.usuarioId, fecha },
          update: { $set: { comidas: Array.isArray(comidas) ? comidas : [] } },
          upsert: true
        }
      }));

      if (operacionesNutricion.length > 0) {
        await Nutricion.bulkWrite(operacionesNutricion);
      }
    }

    res.json({ ok: true, sincronizadoEn: new Date().toISOString() });
  } catch (error) {
    console.error('Error sincronizando datos:', error);
    res.status(500).json({ error: 'Error al sincronizar los datos' });
  }
});

export default router;