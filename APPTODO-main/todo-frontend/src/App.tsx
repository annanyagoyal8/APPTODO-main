import { Routes, Route } from 'react-router-dom';
import Login from './pages/login';
import Signup from './pages/signup';
import Todo from './pages/Todo';
import ProtectedRoute from './routes/ProtectedRoute';
import EmailSent from './pages/EmailSent';       
import EmailVerify from './pages/EmailVerify';

import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

function App() {
  return (
    <>
    <Routes>
      <Route path="/" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
       <Route path="/email-sent" element={<EmailSent />} />       
      <Route path="/verify/:token" element={<EmailVerify />} /> 
      <Route
        path="/todo"
        element={
          <ProtectedRoute>
            <Todo />
          </ProtectedRoute>
        }
      />
    </Routes>
      <ToastContainer position="top-center" autoClose={3000} />
       </>  
  );
}

export default App;
