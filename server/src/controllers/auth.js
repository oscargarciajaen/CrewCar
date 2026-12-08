import User from '../models/user.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

function tokenParaUsuario(user) {
  return jwt.sign(
    { id: user._id.toString(), username: user.username, correo: user.correo },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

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

    const user = await User.create({
      username,
      correo,
      contraseña,
      telefono: telefono || undefined,
      imagen: imagen || undefined,
    });

    const token = tokenParaUsuario(user);

    const userObj = user.toObject ? user.toObject() : user;
    const userSinPassword = { ...userObj };
    delete userSinPassword.contraseña;

    return res.status(201).json({ user: userSinPassword, token });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: 'El username o el correo ya están registrados' });
    }
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

export async function login(req, res) {
  try {
    const { correo, contraseña } = req.body;

    if (!correo || !contraseña) {
      return res.status(400).json({ error: 'Faltan campos obligatorios: correo y contraseña' });
    }

    const user = await User.findOne({ correo: String(correo).toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ error: 'Credenciales invalidas' });
    }

    const valida = await bcrypt.compare(contraseña, user.contraseña);
    if (!valida) {
      return res.status(401).json({ error: 'Credenciales invalidas' });
    }

    const token = tokenParaUsuario(user);

    const userObj = user.toObject ? user.toObject() : user;
    const userSinPassword = { ...userObj };
    delete userSinPassword.contraseña;

    return res.json({ user: userSinPassword, token });
  } catch {
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

export async function logout(req, res) {
  return res.json({ message: 'Sesion cerrada correctamente' });
}

export async function me(req, res) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    const userObj = user.toObject ? user.toObject() : user;
    delete userObj.contraseña;
    return res.json({ user: userObj });
  } catch {
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}
