import mongoose from 'mongoose';

const esquemaUsuario = new mongoose.Schema(
  {
    googleId: { type: String, required: true, unique: true, index: true },
    email: { type: String, required: true, unique: true },
    nombreGoogle: { type: String, default: '' },
    fotoGoogle: { type: String, default: '' },

    // Perfil RPG y biométrico (null hasta que complete el Onboarding o migre datos locales)
    perfil: { type: mongoose.Schema.Types.Mixed, default: null },
    ejercicios: { type: [mongoose.Schema.Types.Mixed], default: [] },
    logrosDesbloqueados: { type: [mongoose.Schema.Types.Mixed], default: [] },
    configAlertas: { type: mongoose.Schema.Types.Mixed, default: null }
  },
  { timestamps: true }
);

export const Usuario = mongoose.model('Usuario', esquemaUsuario);