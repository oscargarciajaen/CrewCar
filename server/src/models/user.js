import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    correo: { type: String, required: true, unique: true, lowercase: true, trim: true },
    contraseña: { type: String, required: true },
    telefono: { type: String, trim: true },
    imagen: { type: String },
    cocheMarca: { type: String, trim: true },
    cocheModelo: { type: String, trim: true },
    cocheAnio: { type: Number },
    cocheVin: { type: String, trim: true },
    cocheImagen: { type: String },
    cocheOrigen: { type: String, enum: ['americana', 'europea'], trim: true },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
