import { Response } from 'express';
import Todo from '../models/Todo';
import { AuthenticatedRequest } from '../middleware/authMiddleware';

export const getTodos = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.userId;
   const todos = await Todo.find({
  $or: [
    { userId },          
    { assignedTo: userId } 
  ]
});

    res.json(todos);
  } catch {
    res.status(500).json({ message: 'Failed to fetch todos' });
  }
};
export const createTodo = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, description, assignedTo,type } = req.body;

    if (!title) return res.status(400).json({ message: 'Title is required' });
     const assigned = assignedTo === '' ? null : assignedTo;
    const newTodo = new Todo({
      title,
      description,
      userId: req.userId, 
      assignedTo: assigned,
      image: req.file ? req.file.filename : undefined,
      type: type || 'todo'
    });

    await newTodo.save();
    res.status(201).json(newTodo);
  } catch {
    res.status(500).json({ message: 'Failed to create todo' });
  }
};



export const updateTodo = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, description, isCompleted, assignedTo, type } = req.body;
    const updatedTodo = await Todo.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { title, description, isCompleted,
          assignedTo: assignedTo === '' ? null : assignedTo, 
          type
      },
      { new: true }
    );
    if (!updatedTodo) return res.status(404).json({ message: 'Todo not found' });
    res.json(updatedTodo);
  } catch {
    res.status(500).json({ message: 'Failed to update todo' });
  }
};

export const deleteTodo = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const deleted = await Todo.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!deleted) return res.status(404).json({ message: 'Todo not found' });
    res.json({ message: 'Deleted successfully' });
  } catch {
    res.status(500).json({ message: 'Failed to delete todo' });
  }
};
