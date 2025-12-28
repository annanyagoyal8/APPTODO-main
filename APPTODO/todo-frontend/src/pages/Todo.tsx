import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import api from '../services/api';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { DragDropContext, Droppable, Draggable, } from 'react-beautiful-dnd';
import Select from 'react-select'; 
import EditIcon from '@mui/icons-material/Edit';
import DeleteIcon from '@mui/icons-material/Delete';
import MicIcon from '@mui/icons-material/Mic';
import MicOffIcon from '@mui/icons-material/MicOff';

type Todo = {
  _id: string;
  title: string;
  description: string;
  isCompleted: boolean;
  assignedTo?: string | { _id: string; email: string };
  image?: string; 
   type?: 'todo' | 'in-progress' | 'completed';
   dueDate?: string; 
    priority?: 'low' | 'medium' | 'high';
  subtasks?: string[];
};

type User = {
  _id: string;
  email: string;
};
type ApiResponse<T> = {
  data: T;
  status: number;
  message?: string;
};

const schema = yup.object().shape({
  title: yup.string().required('Title is required'),
  description: yup.string().optional(),
  assignedTo: yup.string().optional(),
  type: yup.string().required('Type is required'),
  dueDate: yup.string().optional(),
   priority: yup.string().optional(),
});

type TodoFormData = {
  title: string;
  description: string;
  assignedTo?: string;
  image?: FileList;
    type?: 'todo' | 'in-progress' | 'completed';
    dueDate?: string;
     priority?: 'low' | 'medium' | 'high';
};



const formPriorityOptions = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

const TodoPage = () => {
   const currentUserId = localStorage.getItem('userId') || '';
  const [todos, setTodos] = useState<Todo[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
   const [formLoading, setFormLoading] = useState(false); //new//
  const [aiSubtasks, setAiSubtasks] = useState<string[]>([]);
  const [isGeneratingSubtasks, setIsGeneratingSubtasks] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceTask, setVoiceTask] = useState<any>(null);
  const [expandedSubtasks, setExpandedSubtasks] = useState<Record<string, boolean>>({});
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') || '';
  const statusFilter = searchParams.get('status') || '';
  const priorityFilter = searchParams.get('priority') || '';
  const [isDragging, setIsDragging] = useState(false);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [selectedColumnType, setSelectedColumnType] = useState<'todo' | 'in-progress' | 'completed'>('todo');
  const navigate = useNavigate();



  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors }
  } = useForm<TodoFormData>({
    resolver: yupResolver(schema)
  });

  const fetchTodos = async () => {
    setLoading(true);
    try {
      const res: ApiResponse<Todo[]> = await api.get('/todos');
       const normalizedTodos = res.data.map((todo: any) => ({
      ...todo,
      _id: String(todo._id)
         }));
         setTodos(normalizedTodos);
    } catch (err) {
       toast.error('Error fetching todos');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const res: ApiResponse<User[]> = await api.get('/users');
      setUsers(res.data);
    } catch (err) {
       toast.error('Error fetching users');
    }
  };
  const openPopup = (type: 'todo' | 'in-progress' | 'completed') => {
  setSelectedColumnType(type);
  setValue('type', type);
  setAiSubtasks([]);
  setIsPopupOpen(true);
};

const closePopup = () => {
  setIsPopupOpen(false);
  reset();
  setEditingId(null);
   setSelectedColumnType('todo');
  setAiSubtasks([]);
};

  useEffect(() => {
    fetchTodos();
    fetchUsers();
  }, []);
const updateSearchParam = (value: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set('search', value);
    } else {
      newParams.delete('search');
    }
    setSearchParams(newParams, { replace: true });
  };

  const updateStatusParam = (value: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set('status', value);
    } else {
      newParams.delete('status');
    }
    setSearchParams(newParams, { replace: true });
  };

  const updatePriorityParam = (value: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (value) {
      newParams.set('priority', value);
    } else {
      newParams.delete('priority');
    }
    setSearchParams(newParams, { replace: true });
  };
  const onSubmit = async (data: TodoFormData) => {
    setFormLoading(true);
    try {
      if (data.assignedTo === '') {
      delete data.assignedTo;
      }
      const formData = new FormData();
      formData.append('title', data.title);
      formData.append('description', data.description);
      formData.append('type', data.type || selectedColumnType );
      if (data.assignedTo) formData.append('assignedTo', data.assignedTo);
      if (data.image && data.image[0]) formData.append('image', data.image[0]);
      if (data.dueDate) formData.append('dueDate', data.dueDate);
          if (data.priority) formData.append('priority', data.priority);
  // Always include subtasks (may be empty array)
  formData.append('subtasks', JSON.stringify(aiSubtasks || []));
      if (editingId) {
      await api.put(`/todos/${editingId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
         toast.success('Todo updated successfully!');
        setEditingId(null);
      } else {
        await api.post('/todos', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
         toast.success('Todo added successfully!')
      }
      reset();
      closePopup();
       await fetchTodos();
    } catch (err) {
      console.error('Operation failed:', err);
      toast.error('Operation failed');
    } finally {
      setFormLoading(false);
    }
  };

  const handleGenerateSubtasks = async () => {
    const title = (watch('title') || '').trim();
    const description = (watch('description') || '').trim();
    if (!title) {
      toast.error('Please enter a title before generating subtasks');
      return;
    }
    try {
      setIsGeneratingSubtasks(true);
      const res = await api.post('/ai/subtasks', { title, description });
      setAiSubtasks(Array.isArray(res.data.subtasks) ? res.data.subtasks : []);
      toast.success('Subtasks generated — edit if needed');
    } catch (err) {
      console.error('AI subtasks error', err);
      toast.error('Failed to generate subtasks');
    } finally {
      setIsGeneratingSubtasks(false);
    }
  };

  const handleEditSubtask = (index: number, value: string) => {
    setAiSubtasks(prev => {
      const copy = [...prev];
      copy[index] = value;
      return copy;
    });
  };

  const handleDeleteSubtask = (index: number) => {
    setAiSubtasks(prev => prev.filter((_, i) => i !== index));
  };

  const handleStartStopRecording = async () => {
    if (isRecording) {
      // stop
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const options = { mimeType: 'audio/webm' } as any;
      const mediaRecorder = new MediaRecorder(stream, options);
      recordedChunksRef.current = [];
      mediaRecorder.ondataavailable = (e: any) => {
        if (e.data && e.data.size > 0) recordedChunksRef.current.push(e.data);
      };
      mediaRecorder.onstop = async () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'audio/webm' });
        try {
          const fd = new FormData();
          // backend expects field name 'audio'
          fd.append('audio', blob, 'voice.mp3');
          const res = await api.post('/ai/voice-task', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
          const data = res.data || {};
          setVoiceTask({ transcript: data.transcript, task: data.task, raw: data });
          // If backend reports success, auto-fill fields
            if (data.success) { 
            const parsed = data.task || null;
            if (parsed.title) setValue('title', parsed.title);
            if (parsed.description) setValue('description', parsed.description);
            if (parsed.priority) setValue('priority', parsed.priority);
            if (parsed.category) setValue('type', parsed.category);
            if (parsed.deadline) {
              // try to normalize to yyyy-mm-dd
              const d = new Date(parsed.deadline);
              if (!isNaN(d.getTime())) {
                const iso = d.toISOString().split('T')[0];
                setValue('dueDate', iso);
              } else {
                // if plain date string, attempt to set directly
                setValue('dueDate', parsed.deadline);
              }
            }
            toast.info('AI populated task from voice input');
            setIsPopupOpen(true);
          } else {
            console.warn('Voice task backend returned failure:', data);
            toast.error(data?.message || data?.error || 'AI failed to process audio');
          }
        } catch (err) {
          console.error('Voice task upload failed', err);
          toast.error('Failed to process voice input');
        }
      };
      mediaRecorder.start();
      mediaRecorderRef.current = mediaRecorder;
      setIsRecording(true);
    } catch (err) {
      console.error('Recording failed', err);
      toast.error('Microphone access denied or not available');
    }
  };
      
 const onDragEnd = async (result: any) => {
  const { destination, source, draggableId } = result;

  if (!destination || destination.droppableId === source.droppableId) return;

  const updatedTodo = todos.find(todo => todo._id === draggableId);
  if (!updatedTodo) {
    toast.error("Todo not found during drag update.");
    return;
  }
   const assignedId = typeof updatedTodo.assignedTo === 'string'
    ? updatedTodo.assignedTo
    : updatedTodo.assignedTo?._id;

  if (assignedId && assignedId !== currentUserId) {
    toast.error("You are not allowed to update this task.");
    return;
  }

  try {
    await api.put(`/todos/${draggableId}`, {
      type: destination.droppableId
    });
     await fetchTodos();
      toast.success('Todo moved!');
    } catch (err) {
      console.error('Failed to move todo:', err);
      toast.error('Failed to move todo');
    }
  };

  const startEdit = (todo: Todo) => {
    setValue('title', todo.title);
    setValue('description', todo.description);
    setValue('type', todo.type || 'todo');
    if (typeof todo.assignedTo === 'string') {
      setValue('assignedTo', todo.assignedTo);
    } else {
      setValue('assignedTo', todo.assignedTo?._id || '');
    }
      if (todo.dueDate) {
      try {
        const date = new Date(todo.dueDate);
        if (!isNaN(date.getTime())) {
          setValue('dueDate', todo.dueDate.split('T')[0]);
        }
      } catch (error) {
        console.error('Invalid date format:', todo.dueDate);
      }
    }
    if (todo.priority) setValue('priority', todo.priority);
    // populate AI subtasks if present
    if ((todo as any).subtasks && Array.isArray((todo as any).subtasks)) {
      setAiSubtasks((todo as any).subtasks as string[]);
    } else {
      setAiSubtasks([]);
    }
    setEditingId(todo._id);
    setIsPopupOpen(true);
  }; 
  const getColumnTitle = (type: string) => {
  switch(type) {
    case 'todo': return 'Todo';
    case 'in-progress': return 'In Progress';
    case 'completed': return 'Completed';
    default: return type;
  }
};
  const cancelEdit = () => {
    reset();
    setEditingId(null);
  };

  const toggleSubtasks = (id: string) => {
    setExpandedSubtasks(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleComplete = async (todo: Todo) => {
    await api.put(`/todos/${todo._id}`, {
      title: todo.title,
      description: todo.description,
      isCompleted: !todo.isCompleted,
      assignedTo: typeof todo.assignedTo === 'string' ? todo.assignedTo : todo.assignedTo?._id
    });
    fetchTodos();
  };

  const deleteTodo = async (id: string) => {
    if (isDragging) {
    toast.warn('Cannot delete while dragging');
    return;
  }
  console.log('Trying to delete todo with ID:', id);
  try {
    await api.delete(`/todos/${id}`);
     toast.success('Todo deleted');
     } catch (err: any) {
      console.error('Delete failed:', err);
    if (err.response?.status === 404) {
      toast.error('Todo not found on server');
    } else {
      toast.error('Delete failed');
    }
  } finally {
    fetchTodos();
  }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/');
  };

  const filteredTodos = todos.filter(todo =>
    todo.title.toLowerCase().includes(search.toLowerCase()) &&
    (statusFilter ? todo.type === statusFilter : true) &&
    (priorityFilter ? todo.priority === priorityFilter : true)
  );
   const groupedTodos = useMemo(() => ({
    todo: filteredTodos.filter(t => t.type === 'todo'),
    'in-progress': filteredTodos.filter(t => t.type === 'in-progress'),
    completed: filteredTodos.filter(t => t.type === 'completed')
  }), [filteredTodos]);


  return (
    <div className="todo-container">
      
        {loading ? (
        <p>Loading todos...</p>
      ) : (
        <DragDropContext
        onBeforeCapture={() => setIsDragging(true)}
        onDragEnd={(result) => {
        setIsDragging(false);
        onDragEnd(result);
        }}
      >

        <div className="todo-columns"> 
          {['todo', 'in-progress', 'completed'].map(type => (
             <Droppable key={type} droppableId={type} isDropDisabled={false}  isCombineEnabled={false} ignoreContainerClipping={false}>
                {(provided) => (
                  <div
                   className="column"
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                     
                  >
              <div className="column-header">
              <h3>{getColumnTitle(type)}</h3>
               <div className="header-actions">
               <button 
               className="create-btn"
               onClick={() => openPopup(type as 'todo' | 'in-progress' | 'completed')}
  >
                ＋ Create
               </button>

               <button type="button" className={`mic-btn ${isRecording ? 'recording' : ''}`} onClick={handleStartStopRecording} title="Record voice to populate task">
                {isRecording ? <MicOffIcon /> : <MicIcon />}
               </button>
               </div>
               </div>
              {groupedTodos[type as keyof typeof groupedTodos].map((todo,index) => (
                <Draggable key={todo._id.toString()} draggableId={todo._id.toString()} index={index}>
                        {(provided) => (
                          <div
                            className={`todo-item ${todo.type}`}

                             ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                              
                             style={{
                            
                             ...provided.draggableProps.style,
                            }}
                          >
                             
                  <input
                    type="checkbox"
                    checked={todo.isCompleted}
                    onChange={() => toggleComplete(todo)}
                  />
                  <span className={`todo-text ${todo.isCompleted ? 'completed' : ''}`}>
                    <strong>{todo.title}</strong>: {todo.description}
                     {todo.dueDate && (
                                <div className='due-date'>
                                   Due: {new Date(todo.dueDate).toLocaleDateString()}
                                </div>
                              )}
                    {todo.assignedTo && (
                      <div className='assigned-to'>
                        Assigned to:{' '}
                        {typeof todo.assignedTo === 'string'
                          ? users.find(u => u._id === todo.assignedTo)?.email || 'Unknown'
                          : todo.assignedTo?.email}
                      </div>
                    )}
                    {todo.image && (
                      <div>
                        <img
                          src={`http://localhost:5000/uploads/${todo.image}`}
                          alt="Todo"
                          style={{
                            maxWidth: '200px',
                            marginTop: '8px',
                            borderRadius: '8px'
                          }}
                        />
                      </div>
                    )}
                    {/* Subtasks display on card */}
                    {(todo as any).subtasks && Array.isArray((todo as any).subtasks) && (todo as any).subtasks.length > 0 && (
                      <div className="todo-subtasks">
                        <button type="button" className="subtasks-toggle" onClick={() => toggleSubtasks(todo._id)}>
                          Subtasks ({(todo as any).subtasks.length}) {expandedSubtasks[todo._id] ? '▲' : '▼'}
                        </button>
                        {expandedSubtasks[todo._id] && (
                          <ul className="subtasks-list">
                            {(todo as any).subtasks.map((st: string, i: number) => (
                              <li key={i}>{st}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </span>
                  <button onClick={() => startEdit(todo)} title="Edit">
                 <EditIcon />
                  </button>

                  <button onClick={() => deleteTodo(todo._id)} title="Delete">
                  <DeleteIcon />
                   </button>

                </div>
                  )}
                      </Draggable>
              ))}
               {provided.placeholder}
            </div>
              )}
              </Droppable>
          ))}
        </div>
        </DragDropContext>
      )}
        {isPopupOpen && (
  <div className="popup-overlay">
    <div className="popup-content">
      <div className="popup-header">
        <h3>{editingId ? 'Edit Todo' : `Create New ${getColumnTitle(selectedColumnType)}`}</h3>
        <button className="close-btn" onClick={closePopup}>×</button>
      </div>
      
      <form onSubmit={handleSubmit(onSubmit)} className="popup-form" encType="multipart/form-data">
        <div className="form-group">
          <label>Title *</label>
          <input {...register('title')} placeholder="Enter title" />
          {errors.title && <span className="error">{errors.title.message}</span>}
        </div>

        <div className="form-group">
          <label>Description</label>
          <textarea {...register('description')} placeholder="Enter description" rows={3} />
          {errors.description && <span className="error">{errors.description.message}</span>}
        </div>

        <div className="form-group">
          <button type="button" className="ai-btn" onClick={handleGenerateSubtasks} disabled={isGeneratingSubtasks}>
            {isGeneratingSubtasks ? 'Generating...' : '✨ Generate Subtasks using AI'}
          </button>

          {aiSubtasks.length > 0 && (
            <div className="ai-subtasks">
              <h4>Subtasks</h4>
              {aiSubtasks.map((st, idx) => (
                <div key={idx} className="subtask-row">
                  <input value={st} onChange={(e) => handleEditSubtask(idx, e.target.value)} />
                  <button type="button" onClick={() => handleDeleteSubtask(idx)}>Delete</button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Type</label>
            <select {...register('type')} disabled={!editingId}>
            <option value="todo">Todo</option>
            <option value="in-progress">In Progress</option>
            <option value="completed">Completed</option>
             </select>


          </div>

          <div className="form-group">
            <label>Priority</label>
           <Select
            options={formPriorityOptions}
            value={formPriorityOptions.find(option => option.value === watch('priority'))}
            onChange={(selected) => setValue('priority', selected?.value as 'low' | 'medium' | 'high' | undefined)}
            placeholder="Select Priority"
            className="react-select"
             classNamePrefix="select"
          />

          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>Assign-To</label>
            <select {...register('assignedTo')}>
            <option value="">Select user</option>
            {users.filter(user => user._id !== currentUserId).map(user => (
           <option key={user._id} value={user._id}>
           {user.email}
          </option>
          ))}
         </select>
            

          </div>

          <div className="form-group">
            <label>Due Date</label>
            <input type="date" {...register('dueDate')} />
          </div>
        </div>

        <div className="form-group">
          <label>Attach File</label>
          <input type="file" {...register('image')} />
        </div>

        <div className="popup-footer">
          <button type="button" className="cancel-btn" onClick={closePopup}>
            Cancel
          </button>
          <button type="submit" className="submit-btn" disabled={formLoading} >
           {formLoading ? 'Processing...' : (editingId ? 'Update' : 'Create')}
          </button>
        </div>
      </form>
    </div>
  </div>
)}
      <div className="logout-wrapper">
        <button className="logout-btn" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </div>
  );
};

export default TodoPage;


