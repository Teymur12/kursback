// controller/teacher.controller.js
import Teacher from '../model/teacher.model.js';
import Speciality from '../model/speciality.model.js';
import Group from '../model/group.model.js'; // Group modelini əlavə edin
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

// Bütün müəllimləri əldə et (Admin və SuperAdmin üçün)
export const getAllTeachers = async (req, res) => {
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

    const teachers = await Teacher.find()
      .populate('speciality', 'specialityName')
      .populate({
        path: 'groups', 
        select: 'name students groupCode', 
        populate: {
          path: 'students',
          select: 'name surname studentId'
        }
      });
    
    res.status(200).json({
      success: true,
      message: 'Bütün müəllimlər uğurla əldə edildi',
      data: teachers,
      count: teachers.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası: ' + error.message
    });
  }
};

// Tək müəllim əldə et (Admin və SuperAdmin üçün)
export const getSingleTeacher = async (req, res) => {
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

    const teacher = await Teacher.findById(id)
      .populate('speciality', 'specialityName')
      .populate({
        path: 'groups',
        select: 'name students groupCode',
        populate: {
          path: 'students',
          select: 'name surname studentId'
        }
      });
    
    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Müəllim tapılmadı'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Müəllim uğurla əldə edildi',
      data: teacher
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası: ' + error.message
    });
  }
};

// Yeni müəllim yarat (Yalnız SuperAdmin üçün)
export const createTeacher = async (req, res) => {
  try {
    const { token } = req.params;
    const { name, surname, fathername, phone, speciality, groups = [] } = req.body;
    
    // Superadmin yoxlaması
    const authCheck = await checkSuperAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    // Əsas məlumatların yoxlanması
    if (!name || !surname || !fathername || !phone || !speciality) {
      return res.status(400).json({
        success: false,
        message: 'Bütün əsas məlumatlar tələb olunur (name, surname, fathername, phone, speciality)'
      });
    }

    // Speciality-nin mövcudluğunu yoxla
    const existingSpeciality = await Speciality.findOne({ specialityName: speciality });
    
    if (!existingSpeciality) {
      return res.status(404).json({
        success: false,
        message: 'Belə bir ixtisas tapılmadı'
      });
    }

    // Qrupların mövcudluğunu yoxla (əgər verilmişsə)
    let validGroupIds = [];
    if (groups && groups.length > 0) {
      validGroupIds = await Group.find({ _id: { $in: groups } }).select('_id');
      if (validGroupIds.length !== groups.length) {
        return res.status(404).json({
          success: false,
          message: 'Bəzi qruplar tapılmadı'
        });
      }
      validGroupIds = validGroupIds.map(group => group._id);
    }

    const newTeacher = new Teacher({
      name,
      surname,
      fathername,
      phone,
      speciality: existingSpeciality._id,
      groups: validGroupIds
    });

    const savedTeacher = await newTeacher.save();
    const populatedTeacher = await Teacher.findById(savedTeacher._id)
      .populate('speciality', 'specialityName')
      .populate('groups', 'name groupCode');

    res.status(201).json({
      success: true,
      message: 'Müəllim uğurla yaradıldı',
      data: populatedTeacher
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası: ' + error.message
    });
  }
};

// Müəllim məlumatlarını yenilə (Yalnız SuperAdmin üçün)
export const updateTeacher = async (req, res) => {
  try {
    const { token, id } = req.params;
    const { name, surname, fathername, phone, speciality, groups = [] } = req.body;
    
    // Superadmin yoxlaması
    const authCheck = await checkSuperAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    // Əsas məlumatların yoxlanması
    if (!name || !surname || !fathername || !phone || !speciality) {
      return res.status(400).json({
        success: false,
        message: 'Bütün əsas məlumatlar tələb olunur'
      });
    }

    // Müəllim mövcuddurmu yoxla
    const teacher = await Teacher.findById(id);
    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Müəllim tapılmadı'
      });
    }

    // Speciality-nin mövcudluğunu yoxla
    const existingSpeciality = await Speciality.findOne({ specialityName: speciality });
    
    if (!existingSpeciality) {
      return res.status(404).json({
        success: false,
        message: 'Belə bir ixtisas tapılmadı'
      });
    }

    // Qrupların mövcudluğunu yoxla (əgər verilmişsə)
    let validGroupIds = [];
    if (groups && groups.length > 0) {
      validGroupIds = await Group.find({ _id: { $in: groups } }).select('_id');
      if (validGroupIds.length !== groups.length) {
        return res.status(404).json({
          success: false,
          message: 'Bəzi qruplar tapılmadı'
        });
      }
      validGroupIds = validGroupIds.map(group => group._id);
    }

    const updatedTeacher = await Teacher.findByIdAndUpdate(
      id,
      {
        name,
        surname,
        fathername,
        phone,
        speciality: existingSpeciality._id,
        groups: validGroupIds
      },
      { new: true }
    ).populate('speciality', 'specialityName')
     .populate('groups', 'name groupCode');

    res.status(200).json({
      success: true,
      message: 'Müəllim məlumatları uğurla yeniləndi',
      data: updatedTeacher
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası: ' + error.message
    });
  }
};

// Müəllimdən qrup əlavə et/sil (Yalnız SuperAdmin üçün)
export const manageTeacherGroups = async (req, res) => {
  try {
    const { token, teacherId } = req.params;
    const { groupIds, action } = req.body; // action: 'add' və ya 'remove'
    
    // Superadmin yoxlaması
    const authCheck = await checkSuperAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    // Body məlumatlarının yoxlanması
    if (!groupIds || !Array.isArray(groupIds) || !action) {
      return res.status(400).json({
        success: false,
        message: 'groupIds (array) və action (add/remove) tələb olunur'
      });
    }

    if (!['add', 'remove'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Action yalnız "add" və ya "remove" ola bilər'
      });
    }

    // Müəllim mövcuddurmu yoxla
    const teacher = await Teacher.findById(teacherId);
    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Müəllim tapılmadı'
      });
    }

    // Qrupların mövcudluğunu yoxla
    const validGroups = await Group.find({ _id: { $in: groupIds } }).select('_id');
    if (validGroups.length !== groupIds.length) {
      return res.status(404).json({
        success: false,
        message: 'Bəzi qruplar tapılmadı'
      });
    }

    let updateOperation;
    if (action === 'add') {
      updateOperation = { $addToSet: { groups: { $each: groupIds } } };
    } else {
      updateOperation = { $pull: { groups: { $in: groupIds } } };
    }

    const updatedTeacher = await Teacher.findByIdAndUpdate(
      teacherId,
      updateOperation,
      { new: true }
    ).populate('speciality', 'specialityName')
     .populate('groups', 'name groupCode');

    res.status(200).json({
      success: true,
      message: `Qruplar uğurla ${action === 'add' ? 'əlavə edildi' : 'silindi'}`,
      data: updatedTeacher
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası: ' + error.message
    });
  }
};

// Müəllimi sil (Yalnız SuperAdmin üçün)
export const deleteTeacher = async (req, res) => {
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

    // Müəllim mövcuddurmu yoxla
    const teacher = await Teacher.findById(id).populate('speciality', 'specialityName');
    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Müəllim tapılmadı'
      });
    }

    // Müəllimi sil
    await Teacher.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Müəllim uğurla silindi',
      deletedTeacher: teacher
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası: ' + error.message
    });
  }
};