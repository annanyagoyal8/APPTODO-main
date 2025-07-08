import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css'
const schema = yup.object().shape({
  email: yup.string().email('Invalid email').required('Email is required'),
  password: yup.string().required('Password is required')
});

type FormData = {
  email: string;
  password: string;
};

const Login = () => {
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<FormData>({
    resolver: yupResolver(schema)
  });

  const onSubmit = async (data: FormData) => {
    try {
      const res = await api.post('/auth/login', data);
      localStorage.setItem('token', res.data.token);
         toast.success('Login successful');
      navigate('/todo');
    } catch (error: any) {
        console.log('Login error:', error.response?.data || error.message);
         toast.error(error.response?.data?.message || 'Login failed');
    }
  };

  return (
    <div className="form-container">
      <h2>Login</h2>
      <form onSubmit={handleSubmit(onSubmit)}>
        <input type="email"
       autoComplete="email" {...register('email')} placeholder="Email"/>

        <p>{errors.email?.message}</p>

        <input type="password" 
         autoComplete="current-password"
         {...register('password')} placeholder="Password" />
        <p>{errors.password?.message}</p>

        <button type="submit">Login</button>
      </form>
      <p>New here? <a href="/signup">Signup</a></p>
    </div>
  );
};

export default Login;
