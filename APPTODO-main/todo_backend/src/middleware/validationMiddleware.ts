import { Request, Response, NextFunction } from 'express';
import { validationResult } from 'express-validator';
import { body } from 'express-validator';
export const handleValidationErrors = (req: Request, res: Response, next: NextFunction) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(400).json({ errors: errors.array() });
  next();
};
export const validateTodo = [
  body('title').notEmpty().withMessage('Title is required'),
  body('assignedTo').optional({ nullable: true, checkFalsy: true }).isMongoId().withMessage('invalid user id'),
  body('type').optional().isIn(['todo', 'in-progress', 'completed']).withMessage('Invalid type value')
];
