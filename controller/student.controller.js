// controller/student.controller.js
import Student from '../model/student.model.js';
import Register from '../model/register.model.js';
import Department from '../model/department.model.js';
import Speciality from '../model/speciality.model.js';
import Group from '../model/group.model.js';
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

// Bütün tələbələri əldə et (admin və ya superadmin)
export const getAllStudents = async (req, res) => {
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

    const students = await Student.find({})
      .populate('speciality', 'specialityName')
      .populate('department', 'departmentName')
      .populate('group', 'name groupCode');

    res.status(200).json({
      success: true,
      message: 'Bütün tələbələr uğurla əldə edildi',
      students,
      count: students.length
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// Tək tələbə əldə et (admin və ya superadmin)
export const getSingleStudent = async (req, res) => {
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

    const student = await Student.findById(id)
      .populate('speciality', 'specialityName')
      .populate('department', 'departmentName')
      .populate('group', 'name groupCode');

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Tələbə tapılmadı'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Tələbə uğurla əldə edildi',
      student
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// Yeni tələbə yarat (yalnız superadmin)
export const createStudent = async (req, res) => {
  try {
    const { token } = req.params;
    const { 
      name, surname, fathername, speciality, department, 
      phone, paymentAmount, paymentDate, status, group 
    } = req.body;

    // Superadmin yoxlaması
    const authCheck = await checkSuperAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    // Tələb olunan sahələrin yoxlanması
    if (!name || !surname || !fathername || !speciality || !department || !phone || !paymentAmount || !paymentDate) {
      return res.status(400).json({
        success: false,
        message: 'Ad, soyad, ata adı, ixtisas, şöbə, telefon, ödəniş məbləği və tarix tələb olunur'
      });
    }

    // İxtisası adla tap
    const specialityDoc = await Speciality.findOne({ specialityName: speciality });
    if (!specialityDoc) {
      return res.status(400).json({
        success: false,
        message: 'Bu adda ixtisas tapılmadı'
      });
    }

    // Şöbəni adla tap
    const departmentDoc = await Department.findOne({ departmentName: department });
    if (!departmentDoc) {
      return res.status(400).json({
        success: false,
        message: 'Bu adda şöbə tapılmadı'
      });
    }

    // Qrupu yoxla (əgər verilmişsə)
    let groupDoc = null;
    if (group) {
      groupDoc = await Group.findById(group);
      if (!groupDoc) {
        return res.status(400).json({
          success: false,
          message: 'Bu ID-li qrup tapılmadı'
        });
      }
    }

    // Yeni tələbə yarat
    const newStudent = new Student({
      name,
      surname,
      fathername,
      speciality: specialityDoc._id,
      department: departmentDoc._id,
      phone,
      paymentAmount,
      paymentDate,
      status: status || false,
      group: groupDoc ? groupDoc._id : null
    });

    await newStudent.save();

    // Əgər qrup verilmişsə, qrupa tələbəni əlavə et
    if (groupDoc) {
      await Group.findByIdAndUpdate(
        groupDoc._id,
        { $addToSet: { students: newStudent._id } }
      );
    }

    // Yaradılan tələbəni populate ilə əldə et
    const populatedStudent = await Student.findById(newStudent._id)
      .populate('speciality', 'specialityName')
      .populate('department', 'departmentName')
      .populate('group', 'name groupCode');

    res.status(201).json({
      success: true,
      message: 'Tələbə uğurla yaradıldı',
      student: populatedStudent
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// Tələbəni yenilə (yalnız superadmin)
export const updateStudent = async (req, res) => {
  try {
    const { token, id } = req.params;
    const { 
      name, surname, fathername, speciality, department, 
      phone, paymentAmount, paymentDate, status, group 
    } = req.body;

    // Superadmin yoxlaması
    const authCheck = await checkSuperAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    // Tələb olunan sahələrin yoxlanması
    if (!name || !surname || !fathername || !speciality || !department || !phone || !paymentAmount || !paymentDate) {
      return res.status(400).json({
        success: false,
        message: 'Ad, soyad, ata adı, ixtisas, şöbə, telefon, ödəniş məbləği və tarix tələb olunur'
      });
    }

    // Tələbə mövcuddurmu yoxla
    const student = await Student.findById(id);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Tələbə tapılmadı'
      });
    }

    // İxtisası adla tap
    const specialityDoc = await Speciality.findOne({ specialityName: speciality });
    if (!specialityDoc) {
      return res.status(400).json({
        success: false,
        message: 'Bu adda ixtisas tapılmadı'
      });
    }

    // Şöbəni adla tap
    const departmentDoc = await Department.findOne({ departmentName: department });
    if (!departmentDoc) {
      return res.status(400).json({
        success: false,
        message: 'Bu adda şöbə tapılmadı'
      });
    }

    // Qrup dəyişikliyi varsa
    let newGroupDoc = null;
    if (group) {
      newGroupDoc = await Group.findById(group);
      if (!newGroupDoc) {
        return res.status(400).json({
          success: false,
          message: 'Bu ID-li qrup tapılmadı'
        });
      }
    }

    // Köhnə qrupdan tələbəni sil (əgər varsa)
    if (student.group && (!group || student.group.toString() !== group)) {
      await Group.findByIdAndUpdate(
        student.group,
        { $pull: { students: student._id } }
      );
    }

    // Yeni qrupa tələbəni əlavə et (əgər varsa)
    if (newGroupDoc && (!student.group || student.group.toString() !== group)) {
      await Group.findByIdAndUpdate(
        newGroupDoc._id,
        { $addToSet: { students: student._id } }
      );
    }

    // Tələbəni yenilə
    const updatedStudent = await Student.findByIdAndUpdate(
      id,
      {
        name,
        surname,
        fathername,
        speciality: specialityDoc._id,
        department: departmentDoc._id,
        phone,
        paymentAmount,
        paymentDate,
        status: status !== undefined ? status : student.status,
        group: newGroupDoc ? newGroupDoc._id : null
      },
      { new: true }
    ).populate('speciality', 'specialityName')
     .populate('department', 'departmentName')
     .populate('group', 'name groupCode');

    res.status(200).json({
      success: true,
      message: 'Tələbə uğurla yeniləndi',
      student: updatedStudent
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// Tələbəni qrupdan çıxar (yalnız superadmin)
export const removeStudentFromGroup = async (req, res) => {
  try {
    const { token, studentId } = req.params;

    // Superadmin yoxlaması
    const authCheck = await checkSuperAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    // Tələbə mövcuddurmu yoxla
    const student = await Student.findById(studentId);
    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Tələbə tapılmadı'
      });
    }

    if (!student.group) {
      return res.status(400).json({
        success: false,
        message: 'Tələbə heç bir qrupda deyil'
      });
    }

    // Qrupdan tələbəni sil
    await Group.findByIdAndUpdate(
      student.group,
      { $pull: { students: student._id } }
    );

    // Tələbənin group sahəsini null et
    const updatedStudent = await Student.findByIdAndUpdate(
      studentId,
      { group: null },
      { new: true }
    ).populate('speciality', 'specialityName')
     .populate('department', 'departmentName');

    res.status(200).json({
      success: true,
      message: 'Tələbə qrupdan uğurla çıxarıldı',
      student: updatedStudent
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// Tələbəni sil (yalnız superadmin)
export const deleteStudent = async (req, res) => {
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

    // Tələbə mövcuddurmu yoxla
    const student = await Student.findById(id)
      .populate('speciality', 'specialityName')
      .populate('department', 'departmentName')
      .populate('group', 'name groupCode');

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Tələbə tapılmadı'
      });
    }

    // Əgər tələbə qrupdadırsa, qrupdan da sil
    if (student.group) {
      await Group.findByIdAndUpdate(
        student.group._id,
        { $pull: { students: student._id } }
      );
    }

    // Tələbəni sil
    await Student.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Tələbə uğurla silindi',
      deletedStudent: student
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};