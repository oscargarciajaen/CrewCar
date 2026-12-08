import bcrypt from 'bcrypt';
import User from '../models/user.js';

export async function register(req, res) {
  try {
    const { username, correo, contraseña, telefono, imagen } = req.body;

    if (!username || !correo || !contraseña) {
      return res.status(400).json({ error: 'Faltan campos obligatorios: username, correo y contraseña' });
    }

    const existing = await User.findOne({ $or: [{ username }, { correo }] });
    if (existing) {
      return res.status(409).json({ error: 'El username o el correo ya están registrados' });
    }

    const hash = await bcrypt.hash(contraseña, 10);

    const user = await User.create({
      username,
      correo,
      contraseña: hash,
      telefono: telefono || undefined,
      imagen: imagen || undefined,
    });

    const userObj = user.toObject ? user.toObject() : user;
    const userSinPassword = { ...userObj };
    delete userSinPassword.contraseña;

    return res.status(201).json({ user: userSinPassword });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: 'El username o el correo ya están registrados' });
    }
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}
