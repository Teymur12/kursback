// controller/speciality.controller.js
import Speciality from '../model/speciality.model.js';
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

// Bütün ixtisasları əldə et (admin və ya superadmin)
export const getAllSpecialities = async (req, res) => {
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

    const specialities = await Speciality.find({});

    res.status(200).json({
      success: true,
      message: 'Bütün ixtisaslar uğurla əldə edildi',
      specialities,
      count: specialities.length
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// Tək ixtisas əldə et (admin və ya superadmin)
export const getSingleSpeciality = async (req, res) => {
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

    const speciality = await Speciality.findById(id);

    if (!speciality) {
      return res.status(404).json({
        success: false,
        message: 'İxtisas tapılmadı'
      });
    }

    res.status(200).json({
      success: true,
      message: 'İxtisas uğurla əldə edildi',
      speciality
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// Yeni ixtisas yarat (yalnız superadmin)
export const createSpeciality = async (req, res) => {
  try {
    const { token } = req.params;
    const { specialityName } = req.body;

    // Superadmin yoxlaması
    const authCheck = await checkSuperAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    // İxtisas adı yoxlaması
    if (!specialityName) {
      return res.status(400).json({
        success: false,
        message: 'İxtisas adı tələb olunur'
      });
    }

    // Eyni adda ixtisas varmı yoxla
    const existingSpeciality = await Speciality.findOne({ specialityName });
    if (existingSpeciality) {
      return res.status(400).json({
        success: false,
        message: 'Bu adda ixtisas artıq mövcuddur'
      });
    }

    // Yeni ixtisas yarat
    const newSpeciality = new Speciality({ specialityName });
    await newSpeciality.save();

    res.status(201).json({
      success: true,
      message: 'İxtisas uğurla yaradıldı',
      speciality: newSpeciality
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// İxtisas yenilə (yalnız superadmin)
export const updateSpeciality = async (req, res) => {
  try {
    const { token, id } = req.params;
    const { specialityName } = req.body;

    // Superadmin yoxlaması
    const authCheck = await checkSuperAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    // İxtisas adı yoxlaması
    if (!specialityName) {
      return res.status(400).json({
        success: false,
        message: 'İxtisas adı tələb olunur'
      });
    }

    // İxtisas mövcuddurmu yoxla
    const speciality = await Speciality.findById(id);
    if (!speciality) {
      return res.status(404).json({
        success: false,
        message: 'İxtisas tapılmadı'
      });
    }

    // Eyni adda başqa ixtisas varmı yoxla
    const existingSpeciality = await Speciality.findOne({ 
      specialityName, 
      _id: { $ne: id } 
    });
    if (existingSpeciality) {
      return res.status(400).json({
        success: false,
        message: 'Bu adda ixtisas artıq mövcuddur'
      });
    }

    // İxtisası yenilə
    const updatedSpeciality = await Speciality.findByIdAndUpdate(
      id,
      { specialityName },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'İxtisas uğurla yeniləndi',
      speciality: updatedSpeciality
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// İxtisas sil (yalnız superadmin)
export const deleteSpeciality = async (req, res) => {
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

    // İxtisas mövcuddurmu yoxla
    const speciality = await Speciality.findById(id);
    if (!speciality) {
      return res.status(404).json({
        success: false,
        message: 'İxtisas tapılmadı'
      });
    }

    // İxtisası sil
    await Speciality.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'İxtisas uğurla silindi',
      deletedSpeciality: speciality
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};