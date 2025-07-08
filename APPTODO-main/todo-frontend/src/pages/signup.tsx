import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';

const schema = yup.object().shape({
  username: yup.string().required('Username is required'),
  email: yup.string().email('Invalid email').required('Email is required'),
  password: yup.string().min(6, 'Minimum 6 characters').required('Password is required')
});

type FormData = {
  username: string;
  email: string;
  password: string;
};

const Signup = () => {
  const navigate = useNavigate();
 
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm<FormData>({
    resolver: yupResolver(schema)
  });

  const onSubmit = async (data: FormData) => {
    try {
   
         setLoading(true);
      await api.post('/auth/register', data);
     toast.success('Signup successful. Please check your email to verify.');
    navigate('/email-sent');

    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Signup failed');
    } finally{
         setLoading(false);
    }
  };

  return (
    <div className="form-container">
      <h2>Signup</h2>
      <form onSubmit={handleSubmit(onSubmit)}>
        <input {...register('username')} placeholder="Username" />
        <p>{errors.username?.message}</p>

       <input type="email"
  placeholder="Email"{...register('email')} autoComplete="email" />
        <p>{errors.email?.message}</p>

        <input type="password"
        placeholder="Password" {...register('password')} autoComplete="new-password" />
        <p>{errors.password?.message}</p>
        
        <button type="submit" disabled={loading}>
        {loading ? 'Registering...' : 'Register'}
        </button>
      </form>
      <p>Already have an account? <a href="/">Login</a></p>
    </div>
  );
};

export default Signup;
