// controller/department.controller.js
import Department from '../model/department.model.js';
import Register from '../model/register.model.js';
import jwt from 'jsonwebtoken';

// Token və admin yoxlaması
const checkAdminAuth = async (token) => {
  try {
    if (!token) {
      return { success: false, message: 'Token tapılmadı' };
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    const currentUser = await Register.findById(decoded.id);

    if (!currentUser) {
      return { success: false, message: 'İstifadəçi tapılmadı' };
    }

    if (!currentUser.isAdmin && !currentUser.isSuperAdmin) {
      return { success: false, message: 'Yalnız admin və ya superadmin bu funksiyaları edə bilər' };
    }

    return { success: true, user: currentUser };
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return { success: false, message: 'Yanlış token' };
    }
    return { success: false, message: 'Server xətası' };
  }
};

// Token və superadmin yoxlaması
const checkSuperAdminAuth = async (token) => {
  try {
    if (!token) {
      return { success: false, message: 'Token tapılmadı' };
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
    const currentUser = await Register.findById(decoded.id);

    if (!currentUser) {
      return { success: false, message: 'İstifadəçi tapılmadı' };
    }

    if (!currentUser.isSuperAdmin) {
      return { success: false, message: 'Yalnız superadmin bu funksiyaları edə bilər' };
    }

    return { success: true, user: currentUser };
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return { success: false, message: 'Yanlış token' };
    }
    return { success: false, message: 'Server xətası' };
  }
};

// Bütün şöbələri əldə et (admin və ya superadmin)
export const getAllDepartments = async (req, res) => {
  try {
    const { token } = req.params;

    // Admin və ya superadmin yoxlaması
    const authCheck = await checkAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız admin və ya superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    const departments = await Department.find({});

    res.status(200).json({
      success: true,
      message: 'Bütün şöbələr uğurla əldə edildi',
      departments,
      count: departments.length
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// Tək şöbə əldə et (admin və ya superadmin)
export const getSingleDepartment = async (req, res) => {
  try {
    const { token, id } = req.params;

    // Admin və ya superadmin yoxlaması
    const authCheck = await checkAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız admin və ya superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    const department = await Department.findById(id);

    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Şöbə tapılmadı'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Şöbə uğurla əldə edildi',
      department
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// Yeni şöbə yarat (yalnız superadmin)
export const createDepartment = async (req, res) => {
  try {
    const { token } = req.params;
    const { departmentName } = req.body;

    // Superadmin yoxlaması
    const authCheck = await checkSuperAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    // Şöbə adı yoxlaması
    if (!departmentName) {
      return res.status(400).json({
        success: false,
        message: 'Şöbə adı tələb olunur'
      });
    }

    // Eyni adda şöbə varmı yoxla
    const existingDepartment = await Department.findOne({ departmentName });
    if (existingDepartment) {
      return res.status(400).json({
        success: false,
        message: 'Bu adda şöbə artıq mövcuddur'
      });
    }

    // Yeni şöbə yarat
    const newDepartment = new Department({ departmentName });
    await newDepartment.save();

    res.status(201).json({
      success: true,
      message: 'Şöbə uğurla yaradıldı',
      department: newDepartment
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// Şöbə yenilə (yalnız superadmin)
export const updateDepartment = async (req, res) => {
  try {
    const { token, id } = req.params;
    const { departmentName } = req.body;

    // Superadmin yoxlaması
    const authCheck = await checkSuperAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    // Şöbə adı yoxlaması
    if (!departmentName) {
      return res.status(400).json({
        success: false,
        message: 'Şöbə adı tələb olunur'
      });
    }

    // Şöbə mövcuddurmu yoxla
    const department = await Department.findById(id);
    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Şöbə tapılmadı'
      });
    }

    // Eyni adda başqa şöbə varmı yoxla
    const existingDepartment = await Department.findOne({ 
      departmentName, 
      _id: { $ne: id } 
    });
    if (existingDepartment) {
      return res.status(400).json({
        success: false,
        message: 'Bu adda şöbə artıq mövcuddur'
      });
    }

    // Şöbəni yenilə
    const updatedDepartment = await Department.findByIdAndUpdate(
      id,
      { departmentName },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'Şöbə uğurla yeniləndi',
      department: updatedDepartment
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// Şöbə sil (yalnız superadmin)
export const deleteDepartment = async (req, res) => {
  try {
    const { token, id } = req.params;

    // Superadmin yoxlaması
    const authCheck = await checkSuperAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    // Şöbə mövcuddurmu yoxla
    const department = await Department.findById(id);
    if (!department) {
      return res.status(404).json({
        success: false,
        message: 'Şöbə tapılmadı'
      });
    }

    // Şöbəni sil
    await Department.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Şöbə uğurla silindi',
      deletedDepartment: department
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};