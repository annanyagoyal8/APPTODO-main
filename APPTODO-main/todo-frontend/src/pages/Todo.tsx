import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

type Todo = {
  _id: string;
  title: string;
  description: string;
  isCompleted: boolean;
  assignedTo?: string | { _id: string; email: string };
  image?: string; 
   type?: 'todo' | 'in-progress' | 'completed';
};

type User = {
  _id: string;
  email: string;
};

const schema = yup.object().shape({
  title: yup.string().required('Title is required'),
  description: yup.string().optional(),
  assignedTo: yup.string().optional(),
  type: yup.string().required('Type is required')
});

type FormData = {
  title: string;
  description: string;
  assignedTo?: string;
  image?: FileList;
    type?: 'todo' | 'in-progress' | 'completed';
};

const TodoPage = () => {
   const currentUserId = localStorage.getItem('userId');
  const [todos, setTodos] = useState<Todo[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors }
  } = useForm<FormData>({
    resolver: yupResolver(schema)
  });

  const fetchTodos = async () => {
    setLoading(true);
    try {
      const res = await api.get('/todos');
      setTodos(res.data);
    } catch (err) {
       toast.error('Error fetching todos');
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await api.get('/users');
      setUsers(res.data);
    } catch (err) {
       toast.error('Error fetching users');
    }
  };

  useEffect(() => {
    fetchTodos();
    fetchUsers();
  }, []);

  const onSubmit = async (data: FormData) => {
    try {
      if (data.assignedTo === '') {
      delete data.assignedTo;
      }
      const formData = new FormData();
      formData.append('title', data.title);
      formData.append('description', data.description);
      formData.append('type', data.type || 'todo');
      if (data.assignedTo) formData.append('assignedTo', data.assignedTo);
      if (data.image && data.image[0]) formData.append('image', data.image[0]);
      if (editingId) {
        await api.put(`/todos/${editingId}`, data);
         toast.success('Todo updated successfully!');
        setEditingId(null);
      } else {
        await api.post('/todos', data);
         toast.success('Todo added successfully!')
      }
      reset();
      fetchTodos();
    } catch (err) {
      toast.error('Operation failed');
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
    setEditingId(todo._id);
  };

  const cancelEdit = () => {
    reset();
    setEditingId(null);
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
    await api.delete(`/todos/${id}`);
     toast.success('Todo deleted');
    fetchTodos();
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/');
  };

  const filteredTodos = todos.filter(todo =>
    todo.title.toLowerCase().includes(search.toLowerCase())
  );
   const groupedTodos = {
    todo: filteredTodos.filter(t => t.type === 'todo'),
    'in-progress': filteredTodos.filter(t => t.type === 'in-progress'),
    completed: filteredTodos.filter(t => t.type === 'completed')
  };


  return (
    <div className="todo-container">
      <h2>Todo App</h2>

      <form onSubmit={handleSubmit(onSubmit)} className="todo-form" encType="multipart/form-data">
        <input {...register('title')} placeholder="Title" />
        <p>{errors.title?.message}</p>

        <input {...register('description')} placeholder="Description" />
        <p>{errors.description?.message}</p>
       <label>Type</label>
        <select {...register('type')}>
       <option value="todo">Todo</option>
       <option value="in-progress">In Progress</option>
       <option value="completed">Completed</option>
        </select>

        <label>Assign To</label>
        <select {...register('assignedTo')}>
          <option value="">Assign to...</option>
          {users
          .filter(user => user._id !== currentUserId)
          .map(user => (
            <option key={user._id} value={user._id}>
              {user.email}
            </option>
          ))}
        </select>
        <p>{errors.assignedTo?.message}</p>
          <input type="file" {...register('image')} />

        <button type="submit">{editingId ? 'Update' : 'Add'}</button>
        {editingId && (
          <button type="button" onClick={cancelEdit}>
            Cancel
          </button>
        )}
      </form>

      <input
        type="text"
        placeholder="Search todos..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="search-box"
      />
      {loading ? (
        <p>Loading todos...</p>
      ) : (
        <div className="todo-columns"> 
          {['todo', 'in-progress', 'completed'].map(type => (
            <div key={type} className="column">
              <h3>{type === 'todo' ? 'Todo' : type === 'in-progress' ? 'In Progress' : 'Completed'}</h3>
              {groupedTodos[type as 'todo' | 'in-progress' | 'completed'].map(todo => (
                <div key={todo._id} className="todo-item">
                  <input
                    type="checkbox"
                    checked={todo.isCompleted}
                    onChange={() => toggleComplete(todo)}
                  />
                  <span className={`todo-text ${todo.isCompleted ? 'completed' : ''}`}>
                    <strong>{todo.title}</strong>: {todo.description}
                    {todo.assignedTo && (
                      <div style={{ fontSize: '0.85rem', color: '#aaa' }}>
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
                  </span>
                  <button onClick={() => startEdit(todo)}>Edit</button>
                  <button onClick={() => deleteTodo(todo._id)}>Delete</button>
                </div>
              ))}
            </div>
          ))}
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
      
