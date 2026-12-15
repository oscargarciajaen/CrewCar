import { Router } from 'express';
import {
  register,
  login,
  logout,
  me,
  updateProfile,
  changePassword,
} from '../controllers/auth.js';
import { verifyToken } from '../middlewares/auth.js';

const router = Router();
router.post('/register', register);
router.post('/login', login);
router.post('/logout', verifyToken, logout);
router.get('/me', verifyToken, me);
router.patch('/me', verifyToken, updateProfile);
router.patch('/password', verifyToken, changePassword);

export default router;
