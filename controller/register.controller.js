// controller/register.controller.js
import Register from '../model/register.model.js';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

// Token yaratma funksiyası
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET || 'your-secret-key', {
    expiresIn: '7d'
  });
};

// Signup funksiyası
export const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Bütün fieldlər doldurulub-doldurulmadığını yoxla
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Bütün sahələr doldurulmalıdır'
      });
    }

    // User artıq mövcuddurmu yoxla
    const existingUser = await Register.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Bu email ilə user artıq mövcuddur'
      });
    }

    // Admin və SuperAdmin yoxlaması
    let isAdmin = false;
    let isSuperAdmin = false;

    // Admin yoxlaması
    if (
      name === 'adminim123A' && 
      email === 'admindi@gmail.com' && 
      password === 'adminspassword23#'
    ) {
      isAdmin = true;
    }

    // SuperAdmin yoxlaması
    if (
      name === 'superadminim#27Sa' && 
      email === 'superadminsgmail@gmail.com' && 
      password === 'superadminspassword#.1'
    ) {
      isSuperAdmin = true;
    }

    // Password-u hash et
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Yeni user yarat
    const newUser = new Register({
      name,
      email,
      password: hashedPassword,
      isAdmin,
      isSuperAdmin
    });

    await newUser.save();

    // Token yaradıb geri gönder
    const token = generateToken(newUser._id);

    res.status(201).json({
      success: true,
      message: 'User uğurla qeydiyyatdan keçdi',
      token,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        isAdmin: newUser.isAdmin,
        isSuperAdmin: newUser.isSuperAdmin
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// Login funksiyası
export const login = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Bütün fieldlər doldurulub-doldurulmadığını yoxla
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Bütün sahələr doldurulmalıdır'
      });
    }

    // User-i tap
    const user = await Register.findOne({ email, name });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'İstifadəçi tapılmadı'
      });
    }

    // Password yoxla
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Yanlış password'
      });
    }

    // Token yaradıb geri gönder
    const token = generateToken(user._id);

    res.status(200).json({
      success: true,
      message: 'Uğurla login olundu',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        isAdmin: user.isAdmin,
        isSuperAdmin: user.isSuperAdmin
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};