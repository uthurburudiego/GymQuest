import mongoose from 'mongoose';

const esquemaSesion = new mongoose.Schema(
  {
    usuarioId: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true, index: true },
    idLocal: { type: String, default: '' },
    fecha: { type: String, required: true }, // Formato YYYY-MM-DD
    ejercicios: { type: [mongoose.Schema.Types.Mixed], default: [] },
    duracionTotalSegundos: { type: Number, default: 0 },
    volumenTotal: { type: Number, default: 0 }
  },
  { timestamps: true }
);

// Garantiza una sola sesión por día por usuario
esquemaSesion.index({ usuarioId: 1, fecha: 1 }, { unique: true });

export const Sesion = mongoose.model('Sesion', esquemaSesion);