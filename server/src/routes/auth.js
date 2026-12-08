import { Router } from 'express';
import { register, logout, me } from '../controllers/auth.js';
import { verifyToken } from '../middlewares/auth.js';

const router = Router();
router.post('/register', register);
router.post('/logout', verifyToken, logout);
router.get('/me', verifyToken, me);

export default router;
