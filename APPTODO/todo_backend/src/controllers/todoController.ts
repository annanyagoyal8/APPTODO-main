import { Response } from 'express';
import Todo from '../models/Todo';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { sendStatusUpdateEmail } from '../utils/sendEmail';
import dotenv from 'dotenv';
dotenv.config();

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
    const { title, description, assignedTo, type, priority, dueDate, subtasks } = req.body;

    if (!title) return res.status(400).json({ message: 'Title is required' });
     const assigned = assignedTo === '' ? null : assignedTo;
    // coerce subtasks into an array of strings
    let parsedSubtasks: string[] = [];
    if (subtasks !== undefined && subtasks !== null) {
      try {
        parsedSubtasks = typeof subtasks === 'string' ? JSON.parse(subtasks) : subtasks;
        if (!Array.isArray(parsedSubtasks)) parsedSubtasks = [];
        parsedSubtasks = parsedSubtasks.map((s: any) => String(s).trim()).filter(Boolean);
      } catch (e) {
        parsedSubtasks = [];
      }
    }

    const newTodo = new Todo({
      title,
      description,
      userId: req.userId, 
      assignedTo: assigned,
      image: req.file ? req.file.filename : undefined,
      type: type || 'todo',
       priority: priority || 'low',
       dueDate: dueDate ? new Date(dueDate) : undefined,
      subtasks: parsedSubtasks
    });

    await newTodo.save();
    res.status(201).json(newTodo);
  } catch {
    res.status(500).json({ message: 'Failed to create todo' });
  }
};



export const updateTodo = async (req: AuthenticatedRequest, res: Response) => {
  try {
     
    const { title, description, isCompleted, assignedTo, type, priority, dueDate, subtasks } = req.body;
     const updates: any = {};
    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (isCompleted !== undefined) updates.isCompleted = isCompleted;
    if (assignedTo !== undefined) {
      updates.assignedTo = assignedTo === '' ? null : assignedTo;
    }
   if (priority !== undefined) updates.priority = priority;
    if (dueDate !== undefined) {
      const parsedDate = new Date(dueDate);
      if (isNaN(parsedDate.getTime())) {
        return res.status(400).json({ message: 'Invalid dueDate format' });
      }
      updates.dueDate = parsedDate;
    }

    if (type !== undefined) updates.type = type;
      if (subtasks !== undefined) {
        // coerce subtasks to array of strings
        try {
          let parsed = typeof subtasks === 'string' ? JSON.parse(subtasks) : subtasks;
          if (!Array.isArray(parsed)) parsed = [];
          parsed = parsed.map((s: any) => String(s).trim()).filter(Boolean);
          updates.subtasks = parsed;
        } catch (e) {
          updates.subtasks = [];
        }
      }
    const existingTodo = await Todo.findById(req.params.id);
    if (!existingTodo || existingTodo.userId.toString() !== req.userId) {
      return res.status(404).json({ message: 'Todo not found or unauthorized' });
    }
    const oldType = existingTodo.type;

    const updatedTodo = await Todo.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      updates,
      { new: true }
    );

    if (!updatedTodo) {
      return res.status(404).json({ message: 'Todo not found' });
    }
    if (type && oldType !== type) {
      const adminEmail = process.env.ADMIN_EMAIL;
      if (adminEmail) {
        await sendStatusUpdateEmail(
          adminEmail,
           req.user?.name || req.user?.email || 'Unknown User',
          updatedTodo.title,
          oldType,
          type
        );
      }
    }

    res.json(updatedTodo);
  } catch (err) {
    console.error('Update error:', err);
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
