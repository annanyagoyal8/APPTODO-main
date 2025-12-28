import React, { useEffect, useState, useRef } from 'react';
import { useParams } from 'react-router-dom';
import api from '../services/api';
import { toast } from 'react-toastify';

const EmailVerify = () => {
  const { token } = useParams();
  const [status, setStatus] = useState<'verifying' | 'success' | 'error' | 'already'>('verifying');
  const hasVerified = useRef(false);
  useEffect(() => {
    const verifyEmail = async () => {
      try {
        const res = await api.get(`/auth/verify/${token}`);
        const msg = typeof res.data === 'string' ? res.data : res.data.message;

        if (msg.includes('already verified')) {
          toast.info(msg);
          setStatus('already');
        } else {
          toast.success(msg);
          setStatus('success');
        }
      } catch (err: any) {
        const message = err.response?.data?.message || 'Invalid or expired verification link.';
        toast.error(message);
        setStatus('error');
      }
    };
   if (!hasVerified.current && token) {
      hasVerified.current = true;
      verifyEmail();
    }
  }, [token]);
  return (
    <div className="form-container">
      <h2>Email Verification</h2>
      {status === 'verifying' && <p>Verifying your email...</p>}
      {status === 'success' && <p style={{ color: 'green' }}>Email verified successfully! You can now log in.</p>}
      {status === 'already' && <p style={{ color: 'blue' }}>Your email is already verified. Please log in.</p>}
      {status === 'error' && <p style={{ color: 'red' }}>Invalid or expired verification link.</p>}
    </div>
  );
};

export default EmailVerify;
