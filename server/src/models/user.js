import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    correo: { type: String, required: true, unique: true, lowercase: true, trim: true },
    contraseña: { type: String, required: true },
    telefono: { type: String, trim: true },
    imagen: { type: String },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
