import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';

import connectDB from './config/db';
import todoRoutes from './routes/todoRoutes';
import authRoutes from './routes/authRoutes';
import userRoutes from './routes/userRoutes';
import aiRoutes from './routes/aiRoutes';

dotenv.config();
console.log("DEBUG: GEMINI_API_KEY =", process.env.GEMINI_API_KEY);

const app = express();


app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.use('/api/todos', todoRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/ai', aiRoutes);
app.use('/uploads', express.static('uploads'));



app.get('/', (req, res) => {
  res.send('Todo API is running...');
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, async () => {
  await connectDB();
  console.log(`Server running at http://localhost:${PORT}`);
});
