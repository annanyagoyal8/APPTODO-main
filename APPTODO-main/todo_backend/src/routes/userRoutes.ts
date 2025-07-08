import express from 'express';
import { getAllUsers } from '../controllers/userController';
import { authenticate } from '../middleware/authMiddleware'; // makes sure user is logged in

const router = express.Router();

router.get('/', authenticate, getAllUsers); // GET /api/users

export default router;
