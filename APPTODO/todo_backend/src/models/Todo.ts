import mongoose from 'mongoose';
type TodoType = 'todo' | 'in-progress' | 'completed';
 
const todoSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  isCompleted: { type: Boolean, default: false },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }, 
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User',default: null },
  image: { type: String },
   type: {
    type: String,
    enum: ['todo', 'in-progress', 'completed'],
    default: 'todo'
  },
  dueDate: { type: Date },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high'],
    default: 'low'
  },
  subtasks: {
    type: [String],
    default: []
  }
});

const Todo = mongoose.model('Todo', todoSchema);
export default Todo;