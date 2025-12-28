import express from 'express';
import {
  getTodos,
  createTodo,
  updateTodo,
  deleteTodo
} from '../controllers/todoController';
import { authenticate } from '../middleware/authMiddleware';
import { validateTodo } from '../middleware/validationMiddleware'; 
import { body } from 'express-validator';
import { handleValidationErrors } from '../middleware/validationMiddleware';
import { upload } from '../middleware/upload';
const router = express.Router();

router.get('/', authenticate, getTodos);

router.post(
  '/',
  authenticate, upload.single('image'), 
  [ 
  body('title').notEmpty().withMessage('Title is required'),
    body('description').optional(),
    body('assignedTo').optional(),
    body('type')
      .optional()
      .isIn(['todo', 'in-progress', 'completed'])
      .withMessage('Type must be one of: todo, in-progress, completed'),  
      body('dueDate')
      .optional()
      .isISO8601()
      .withMessage('Invalid dueDate format'), 
       body('priority')
      .optional()
      .isIn(['low', 'medium', 'high'])
      .withMessage('Priority must be low, medium, or high')
  ], 
  validateTodo,            
  handleValidationErrors,  
  createTodo
);


router.put(
  '/:id',
  authenticate, upload.single('image'),
  [
    body('title').optional().notEmpty().withMessage('Title cannot be empty'),
    body('description').optional(),
    body('isCompleted').optional().isBoolean(),
     body('type')
      .optional()
      .isIn(['todo', 'in-progress', 'completed'])
      .withMessage('Type must be one of: todo, in-progress, completed'),
     body('dueDate')
      .optional()
      .isISO8601()
      .withMessage('Invalid dueDate format'),
       body('priority')
      .optional()
      .isIn(['low', 'medium', 'high'])
      .withMessage('Priority must be low, medium, or high')
    ],
  handleValidationErrors,
  updateTodo
);

router.delete('/:id', authenticate, deleteTodo);

export default router;
