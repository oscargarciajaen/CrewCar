import { Router } from 'express';
import {
  register,
  login,
  logout,
  me,
  updateProfile,
  changePassword,
  decodeVinEuropea,
} from '../controllers/auth.js';
import { verifyToken } from '../middlewares/auth.js';

const router = Router();

router.use((_req, res, next) => {
  res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
  next();
});

router.post('/register', register);
router.post('/login', login);
router.post('/logout', verifyToken, logout);
router.get('/me', verifyToken, me);
router.patch('/me', verifyToken, updateProfile);
router.patch('/password', verifyToken, changePassword);
router.get('/vin/eu/:vin', verifyToken, decodeVinEuropea);

export default router;
