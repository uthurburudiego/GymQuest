import mongoose from 'mongoose';

const esquemaNutricion = new mongoose.Schema(
  {
    usuarioId: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true, index: true },
    fecha: { type: String, required: true }, // Formato YYYY-MM-DD
    comidas: { type: [mongoose.Schema.Types.Mixed], default: [] }
  },
  { timestamps: true }
);

esquemaNutricion.index({ usuarioId: 1, fecha: 1 }, { unique: true });

export const Nutricion = mongoose.model('Nutricion', esquemaNutricion);