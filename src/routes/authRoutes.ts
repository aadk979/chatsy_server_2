
import { Router } from 'express';
import { guestLogin, refreshToken } from '../controllers/authController';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();

router.post('/guest', guestLogin);
router.post('/refresh', authMiddleware, refreshToken);

export default router;
