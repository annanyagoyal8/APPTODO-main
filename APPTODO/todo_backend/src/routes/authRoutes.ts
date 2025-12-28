import express from 'express';
import { register, login, verifyEmail } from '../controllers/authController';
import { body } from 'express-validator';
import { handleValidationErrors } from '../middleware/validationMiddleware';

const router = express.Router();

router.post(
  '/register',
  [
    body('username').notEmpty().withMessage('Username is required'),
    body('email').isEmail().withMessage('Valid email required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters')
  ],
  handleValidationErrors,
  register
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email required'),
    body('password').notEmpty().withMessage('Password is required')
  ],
  handleValidationErrors,
  login
);
router.get('/verify/:token', verifyEmail); 
export default router;
