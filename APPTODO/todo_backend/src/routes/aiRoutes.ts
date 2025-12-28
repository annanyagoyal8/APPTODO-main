import express from 'express';
import { generateSubtasks, voiceTaskHandler } from '../controllers/aiController';

const router = express.Router();

// Subtask generation
router.post('/subtasks', generateSubtasks);

// Voice task: accept multipart form-data field named 'audio'
import multer from 'multer';
const upload = multer({ storage: multer.memoryStorage() });
router.post('/voice-task', upload.single('audio'), voiceTaskHandler);

export default router;
