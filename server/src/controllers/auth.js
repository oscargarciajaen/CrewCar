import User from '../models/user.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';

const REGEX_USERNAME = /^[a-zA-Z0-9_.]{1,20}$/;
const REGEX_PASSWORD = /^(?=.*[A-Z])(?=.*(?:\d|[^a-zA-Z\d])).{8,}$/;
const REGEX_PHONE = /^\+?[\d\s\-()]{7,20}$/;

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

    if (!REGEX_PASSWORD.test(String(contraseña))) {
      return res.status(400).json({
        error: 'La contraseña no cumple los requisitos de seguridad',
      });
    }

    const existing = await User.findOne({ $or: [{ username }, { correo }] });
    if (existing) {
      return res.status(409).json({ error: 'El username o el correo ya están registrados' });
    }

    const contraseñaHash = await bcrypt.hash(String(contraseña), 10);

    const user = await User.create({
      username,
      correo,
      contraseña: contraseñaHash,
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

export async function updateProfile(req, res) {
  try {
    const { username, imagen, telefono } = req.body || {};
    const hasUsername = username !== undefined;
    const hasImagen = imagen !== undefined;
    const hasTelefono = telefono !== undefined;

    if (!hasUsername && !hasImagen && !hasTelefono) {
      return res.status(400).json({ error: 'No hay campos para actualizar' });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    if (hasUsername) {
      const usernameNormalizado = String(username).trim();
      if (!REGEX_USERNAME.test(usernameNormalizado)) {
        return res.status(400).json({ error: 'El nombre de usuario no es valido' });
      }

      if (usernameNormalizado !== user.username) {
        const existente = await User.findOne({ username: usernameNormalizado });
        if (existente && existente._id.toString() !== user._id.toString()) {
          return res.status(409).json({ error: 'El nombre de usuario ya esta en uso' });
        }
        user.username = usernameNormalizado;
      }
    }

    if (hasImagen) {
      if (typeof imagen !== 'string') {
        return res.status(400).json({ error: 'La imagen no es valida' });
      }
      user.imagen = imagen;
    }

    if (hasTelefono) {
      if (typeof telefono !== 'string') {
        return res.status(400).json({ error: 'El telefono no es valido' });
      }
      const telefonoNormalizado = telefono.trim();
      if (telefonoNormalizado !== '' && !REGEX_PHONE.test(telefonoNormalizado)) {
        return res.status(400).json({ error: 'El telefono no es valido' });
      }
      user.telefono = telefonoNormalizado === '' ? undefined : telefonoNormalizado;
    }

    await user.save();

    const userObj = user.toObject ? user.toObject() : user;
    delete userObj.contraseña;

    const token = tokenParaUsuario(user);
    return res.json({ user: userObj, token });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: 'El nombre de usuario ya esta en uso' });
    }
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

export async function changePassword(req, res) {
  try {
    const { contraseñaActual, contraseñaNueva } = req.body || {};

    if (!contraseñaActual || !contraseñaNueva) {
      return res.status(400).json({
        error: 'Faltan campos obligatorios: contraseñaActual y contraseñaNueva',
      });
    }

    if (!REGEX_PASSWORD.test(String(contraseñaNueva))) {
      return res.status(400).json({
        error: 'La nueva contraseña no cumple los requisitos de seguridad',
      });
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    const esCorrecta = await bcrypt.compare(String(contraseñaActual), user.contraseña);
    if (!esCorrecta) {
      return res.status(401).json({ error: 'La contraseña actual no es correcta' });
    }

    user.contraseña = await bcrypt.hash(String(contraseñaNueva), 10);
    await user.save();

    return res.json({ message: 'Contraseña actualizada correctamente' });
  } catch {
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}
