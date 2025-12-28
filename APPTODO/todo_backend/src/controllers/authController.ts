import { Request, Response } from 'express';
import User from '../models/User';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { sendVerificationEmail } from '../utils/sendEmail';

export const register = async (req: Request, res: Response) => {
  try {
    console.log('➡️ Register request body:', req.body);

    const { username, email, password } = req.body;

    const existingUser = await User.findOne({
      $or: [{ email } , { username }]
     });
    if (existingUser) {
     
      return res.status(400).json({ message: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const verificationToken = crypto.randomBytes(32).toString('hex');

    const newUser = new User({
      username,
      email,
      password: hashedPassword,
      verified: false,
      verifyToken: verificationToken,
      verifyTokenExpires: Date.now() + 1000 * 60 * 30
    });

    await newUser.save();

    const verifyURL = `${process.env.BASE_URL}/verify/${verificationToken}`;
  
    await sendVerificationEmail(email, verifyURL);

    res.status(201).json({ message: 'User created. Please check your email to verify your account.' });
  } catch (err) {
    
    res.status(500).json({ message: 'Server error' });
  }
};


export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    console.log('Login attempt:', email);

    const user = await User.findOne({ email });
    if (!user) {
      console.log('User not found');
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      console.log('Password mismatch');
      return res.status(400).json({ message: 'Invalid credentials' });
    }
     if (!user.verified) {
    return res.status(403).json({ message: 'Please verify your email before logging in.' });
  }

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET!, { expiresIn: '2h' });

    console.log('Login successful, token:', token);
    return res.status(200).json({ token });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ message: 'Server error' });
  }
};

export const verifyEmail = async (req: Request, res: Response) => {
  try {
    const user = await User.findOne({
      verifyToken: req.params.token,
      verifyTokenExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json('Invalid or expired verification token.');
    }
   if (user.verified) {
      return res.status(200).json({ message: 'Email already verified. Please log in.' });
    }
    user.verified = true;
    user.verifyToken = undefined;
    user.verifyTokenExpires = undefined;
    await user.save();

   return res.status(200).json('Email verified successfully! You can now log in.');
  } catch (error) {
    return res.status(500).json('Server error while verifying email.');
  }
};
