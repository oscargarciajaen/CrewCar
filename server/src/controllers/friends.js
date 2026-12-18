import Friendship from '../models/friendship.js';
import Notification from '../models/notification.js';
import User from '../models/user.js';

function usuarioPublico(user) {
  const obj = user.toObject ? user.toObject() : user;
  const { contraseña, ...sinPassword } = obj;
  return sinPassword;
}

export async function searchUsers(req, res) {
  try {
    const me = req.user.id;
    const { search } = req.query;

    const filtro = { _id: { $ne: me } };
    if (search && String(search).trim() !== '') {
      const termino = String(search).trim();
      filtro.$or = [
        { username: new RegExp(termino, 'i') },
        { correo: new RegExp(termino, 'i') },
      ];
    }

    const usuarios = await User.find(filtro, '-contraseña')
      .sort({ username: 1 })
      .limit(20);

    return res.json(usuarios.map(usuarioPublico));
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

export async function sendFriendRequest(req, res) {
  try {
    const me = req.user.id;
    const { targetUserId } = req.body || {};

    if (!targetUserId || typeof targetUserId !== 'string') {
      return res.status(400).json({ error: 'Falta el id del usuario destino' });
    }

    if (targetUserId === me) {
      return res.status(400).json({ error: 'No puedes enviarte una solicitud a ti mismo' });
    }

    const target = await User.findById(targetUserId);
    if (!target) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    const existente = await Friendship.findOne({
      $or: [
        { user1: me, user2: targetUserId },
        { user1: targetUserId, user2: me },
      ],
    });
    if (existente) {
      return res.status(409).json({
        error: 'Ya existe una amistad o solicitud pendiente con este usuario',
      });
    }

    const amistad = await Friendship.create({ user1: me, user2: targetUserId });

    await Notification.create({
      to: targetUserId,
      from: me,
      type: 'friend_request',
      relatedId: amistad._id,
    });

    return res.status(201).json({
      amistad: { id: amistad._id, status: amistad.status },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        error: 'Ya existe una amistad o solicitud pendiente con este usuario',
      });
    }
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

export async function getFriends(req, res) {
  try {
    const me = req.user.id;

    const amistades = await Friendship.find({
      status: 'accepted',
      $or: [{ user1: me }, { user2: me }],
    })
      .populate('user1', '-contraseña')
      .populate('user2', '-contraseña')
      .sort({ updatedAt: -1 });

    const amigos = amistades.map((amistad) => {
      const otro =
        amistad.user1._id.toString() === me ? amistad.user2 : amistad.user1;
      return { ...usuarioPublico(otro), amistadId: amistad._id };
    });

    return res.json(amigos);
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

export async function getNotifications(req, res) {
  try {
    const me = req.user.id;

    const notificaciones = await Notification.find({
      to: me,
      status: 'pending',
    })
      .populate('from', '-contraseña')
      .sort({ createdAt: -1 });

    return res.json(
      notificaciones.map((n) => ({
        id: n._id,
        from: usuarioPublico(n.from),
        type: n.type,
        relatedId: n.relatedId,
        createdAt: n.createdAt,
      }))
    );
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

export async function respondNotification(req, res) {
  try {
    const me = req.user.id;
    const { id } = req.params;
    const { action } = req.body || {};

    if (action !== 'accept' && action !== 'reject') {
      return res.status(400).json({ error: 'Accion invalida: accept o reject' });
    }

    const notificacion = await Notification.findOne({
      _id: id,
      to: me,
      status: 'pending',
    });

    if (!notificacion) {
      return res.status(404).json({ error: 'Notificacion no encontrada o ya respondida' });
    }

    if (action === 'accept') {
      await Friendship.updateOne(
        { _id: notificacion.relatedId },
        { status: 'accepted' }
      );
      notificacion.status = 'accepted';
    } else {
      await Friendship.deleteOne({ _id: notificacion.relatedId });
      notificacion.status = 'rejected';
    }
    notificacion.readAt = new Date();
    await notificacion.save();

    return res.json({ message: action === 'accept' ? 'Solicitud aceptada' : 'Solicitud rechazada' });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}

export async function deleteFriend(req, res) {
  try {
    const me = req.user.id;
    const { userId } = req.params;

    if (!userId || typeof userId !== 'string') {
      return res.status(400).json({ error: 'Falta el id del usuario' });
    }

    const amistad = await Friendship.findOne({
      status: 'accepted',
      $or: [{ user1: me, user2: userId }, { user1: userId, user2: me }],
    });

    if (!amistad) {
      return res.status(404).json({ error: 'No existe amistad con este usuario' });
    }

    await Friendship.deleteOne({ _id: amistad._id });

    await Notification.deleteMany({
      relatedId: amistad._id,
      $or: [{ to: me }, { to: userId }],
    });

    return res.json({ message: 'Amistad eliminada correctamente' });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
}
