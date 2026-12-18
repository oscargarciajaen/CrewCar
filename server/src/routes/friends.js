import { Router } from 'express';
import {
  searchUsers,
  sendFriendRequest,
  getFriends,
  getNotifications,
  respondNotification,
  deleteFriend,
} from '../controllers/friends.js';
import { verifyToken } from '../middlewares/auth.js';

const router = Router();

router.get('/users', verifyToken, searchUsers);
router.post('/friends/request', verifyToken, sendFriendRequest);
router.get('/friends', verifyToken, getFriends);
router.get('/notifications', verifyToken, getNotifications);
router.patch('/notifications/:id/respond', verifyToken, respondNotification);
router.delete('/friends/:userId', verifyToken, deleteFriend);

export default router;
