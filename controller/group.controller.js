// controller/group.controller.js
import Group from '../model/group.model.js';
import Student from '../model/student.model.js';
import Teacher from '../model/teacher.model.js';
import Speciality from '../model/speciality.model.js';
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

// Bütün qrupları əldə et (Admin və SuperAdmin üçün)
export const getAllGroups = async (req, res) => {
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

    const groups = await Group.find()
      .populate('speciality', 'specialityName')
      .populate('department', 'departmentName')
      .populate('students', 'name surname fathername phone paymentAmount paymentDate status')
      .populate('teachers', 'name surname fathername speciality phone');
    
    res.status(200).json({
      success: true,
      message: 'Bütün qruplar uğurla əldə edildi',
      data: groups,
      count: groups.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası: ' + error.message
    });
  }
};

// Tək qrup əldə et (Admin və SuperAdmin üçün)
export const getSingleGroup = async (req, res) => {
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

    const group = await Group.findById(id)
      .populate('speciality', 'specialityName')
      .populate('department', 'departmentName')
      .populate('students', 'name surname fathername phone paymentAmount paymentDate status')
      .populate('teachers', 'name surname fathername phone speciality');
    
    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Qrup tapılmadı'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Qrup uğurla əldə edildi',
      data: group
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası: ' + error.message
    });
  }
};

// Yeni qrup yarat (Yalnız SuperAdmin üçün)
export const createGroup = async (req, res) => {
  try {
    const { token } = req.params;
    const { 
      name, groupCode, speciality, department, maxStudents, 
      startDate, endDate, status, description 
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
    if (!name || !groupCode || !speciality || !department || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Ad, qrup kodu, ixtisas, şöbə, başlama və bitmə tarixləri tələb olunur'
      });
    }

    // Tarix yoxlaması
    if (new Date(startDate) >= new Date(endDate)) {
      return res.status(400).json({
        success: false,
        message: 'Başlama tarixi bitmə tarixindən əvvəl olmalıdır'
      });
    }

    // Speciality-nin mövcudluğunu yoxla
  // Speciality-nin mövcudluğunu yoxla
 const specialityDoc = await Speciality.findOne({ specialityName: speciality });
    if (!specialityDoc) {
      return res.status(400).json({
        success: false,
        message: 'Bu adda ixtisas tapılmadı'
      });
    }

    // Department-in mövcudluğunu yoxla
    const existingDepartment = await Department.findOne({ departmentName: department });
    if (!existingDepartment) {
      return res.status(404).json({
        success: false,
        message: 'Belə bir şöbə tapılmadı'
      });
    }

    // Qrup kodu təkrarlanırmı yoxla
    const existingGroup = await Group.findOne({ groupCode: groupCode.toUpperCase() });
    if (existingGroup) {
      return res.status(400).json({
        success: false,
        message: 'Bu qrup kodu artıq mövcuddur'
      });
    }

    // Qrup adı təkrarlanırmı yoxla
    const existingGroupByName = await Group.findOne({ name: name.trim() });
    if (existingGroupByName) {
      return res.status(400).json({
        success: false,
        message: 'Bu qrup adı artıq mövcuddur'
      });
    }

    const newGroup = new Group({
      name: name.trim(),
      groupCode: groupCode.toUpperCase(),
      speciality: existingSpeciality._id,
      department: existingDepartment._id,
      maxStudents: maxStudents || 30,
      startDate,
      endDate,
      status: status || 'active',
      description: description?.trim()
    });

    const savedGroup = await newGroup.save();
    const populatedGroup = await Group.findById(savedGroup._id)
      .populate('speciality', 'specialityName')
      .populate('department', 'departmentName');

    res.status(201).json({
      success: true,
      message: 'Qrup uğurla yaradıldı',
      data: populatedGroup
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası: ' + error.message
    });
  }
};

// Qrup məlumatlarını yenilə (Yalnız SuperAdmin üçün)
export const updateGroup = async (req, res) => {
  try {
    const { token, id } = req.params;
    const { 
      name, groupCode, speciality, department, maxStudents, 
      startDate, endDate, status, description 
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
    if (!name || !groupCode || !speciality || !department || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Ad, qrup kodu, ixtisas, şöbə, başlama və bitmə tarixləri tələb olunur'
      });
    }

    // Qrup mövcuddurmu yoxla
    const group = await Group.findById(id);
    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Qrup tapılmadı'
      });
    }

    // Tarix yoxlaması
    if (new Date(startDate) >= new Date(endDate)) {
      return res.status(400).json({
        success: false,
        message: 'Başlama tarixi bitmə tarixindən əvvəl olmalıdır'
      });
    }

    // Speciality-nin mövcudluğunu yoxla
    const existingSpeciality = await Speciality.findOne({ specialityName: speciality });
    
    if (!existingSpeciality) {
      return res.status(404).json({
        success: false,
        message: 'Belə bir dene ixtisas tapılmadı'
      });
    }

    // Department-in mövcudluğunu yoxla
    const existingDepartment = await Department.findOne({ departmentName: department });
    if (!existingDepartment) {
      return res.status(404).json({
        success: false,
        message: 'Belə bir şöbə tapılmadı'
      });
    }

    // Qrup kodu təkrarlanırmı yoxla (özündən başqa)
    if (groupCode.toUpperCase() !== group.groupCode) {
      const existingGroup = await Group.findOne({ 
        groupCode: groupCode.toUpperCase(),
        _id: { $ne: id }
      });
      if (existingGroup) {
        return res.status(400).json({
          success: false,
          message: 'Bu qrup kodu artıq mövcuddur'
        });
      }
    }

    // Qrup adı təkrarlanırmı yoxla (özündən başqa)
    if (name.trim() !== group.name) {
      const existingGroupByName = await Group.findOne({ 
        name: name.trim(),
        _id: { $ne: id }
      });
      if (existingGroupByName) {
        return res.status(400).json({
          success: false,
          message: 'Bu qrup adı artıq mövcuddur'
        });
      }
    }

    // MaxStudents mövcud tələbə sayından az ola bilməz
    if (maxStudents && maxStudents < group.students.length) {
      return res.status(400).json({
        success: false,
        message: `Maksimum tələbə sayı mövcud tələbə sayından (${group.students.length}) az ola bilməz`
      });
    }

    const updatedGroup = await Group.findByIdAndUpdate(
      id,
      {
        name: name.trim(),
        groupCode: groupCode.toUpperCase(),
        speciality: existingSpeciality._id,
        department: existingDepartment._id,
        maxStudents: maxStudents || group.maxStudents,
        startDate,
        endDate,
        status: status || group.status,
        description: description?.trim()
      },
      { new: true }
    ).populate('speciality', 'specialityName')
     .populate('department', 'departmentName')
     .populate('students', 'name surname fathername phone')
     .populate('teachers', 'name surname fathername speciality phone');

    res.status(200).json({
      success: true,
      message: 'Qrup məlumatları uğurla yeniləndi',
      data: updatedGroup
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası: ' + error.message
    });
  }
};

// Qrupa tələbə əlavə et/sil (Yalnız SuperAdmin üçün)
export const manageGroupStudents = async (req, res) => {
  try {
    const { token, groupId } = req.params;
    const { studentIds, action } = req.body; // action: 'add' və ya 'remove'
    
    // Superadmin yoxlaması
    const authCheck = await checkSuperAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    // Body məlumatlarının yoxlanması
    if (!studentIds || !Array.isArray(studentIds) || !action) {
      return res.status(400).json({
        success: false,
        message: 'studentIds (array) və action (add/remove) tələb olunur'
      });
    }

    if (!['add', 'remove'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Action yalnız "add" və ya "remove" ola bilər'
      });
    }

    if (studentIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Ən azı bir tələbə ID-si tələb olunur'
      });
    }

    // Qrup mövcuddurmu yoxla
    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Qrup tapılmadı'
      });
    }

    // Tələbələrin mövcudluğunu yoxla
    const validStudents = await Student.find({ _id: { $in: studentIds } });
    if (validStudents.length !== studentIds.length) {
      return res.status(404).json({
        success: false,
        message: 'Bəzi tələbələr tapılmadı'
      });
    }

    if (action === 'add') {
      // Artıq qrupda olan tələbələri filtrə et
      const newStudents = validStudents.filter(s => !group.students.includes(s._id));
      
      if (newStudents.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Bütün tələbələr artıq bu qrupdadır'
        });
      }

      // Qrup doluluk yoxlaması
      const newStudentCount = group.students.length + newStudents.length;
      if (newStudentCount > group.maxStudents) {
        return res.status(400).json({
          success: false,
          message: `Qrup tutumu kifayət etmir. Maksimum: ${group.maxStudents}, cəmi olacaq: ${newStudentCount}`
        });
      }

      // Tələbələrin başqa qrupu varmı yoxla
      const studentsWithGroups = newStudents.filter(s => s.group && s.group.toString() !== groupId);
      if (studentsWithGroups.length > 0) {
        const studentNames = studentsWithGroups.map(s => `${s.name} ${s.surname}`).join(', ');
        return res.status(400).json({
          success: false,
          message: `Bu tələbələr artıq başqa qrupdadır: ${studentNames}`
        });
      }

      // Qrupa tələbələri əlavə et
      const newStudentIds = newStudents.map(s => s._id);
      await Group.findByIdAndUpdate(
        groupId,
        { $addToSet: { students: { $each: newStudentIds } } }
      );

      // Tələbələrin group sahəsini yenilə
      await Student.updateMany(
        { _id: { $in: newStudentIds } },
        { group: groupId }
      );

    } else {
      // Qrupda olmayan tələbələri filtrə et
      const studentsInGroup = validStudents.filter(s => group.students.includes(s._id));
      
      if (studentsInGroup.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Heç bir tələbə bu qrupda deyil'
        });
      }

      const studentIdsInGroup = studentsInGroup.map(s => s._id);

      // Qrupdan tələbələri sil
      await Group.findByIdAndUpdate(
        groupId,
        { $pull: { students: { $in: studentIdsInGroup } } }
      );

      // Tələbələrin group sahəsini null et
      await Student.updateMany(
        { _id: { $in: studentIdsInGroup } },
        { $unset: { group: 1 } }
      );
    }

    const updatedGroup = await Group.findById(groupId)
      .populate('speciality', 'specialityName')
      .populate('department', 'departmentName')
      .populate('students', 'name surname fathername phone')
      .populate('teachers', 'name surname fathername speciality phone');

    res.status(200).json({
      success: true,
      message: `Tələbələr uğurla ${action === 'add' ? 'əlavə edildi' : 'silindi'}`,
      data: updatedGroup
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası: ' + error.message
    });
  }
};

// Qrupa müəllim əlavə et/sil (Yalnız SuperAdmin üçün)
export const manageGroupTeachers = async (req, res) => {
  try {
    const { token, groupId } = req.params;
    const { teacherIds, action } = req.body; // action: 'add' və ya 'remove'
    
    // Superadmin yoxlaması
    const authCheck = await checkSuperAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    // Body məlumatlarının yoxlanması
    if (!teacherIds || !Array.isArray(teacherIds) || !action) {
      return res.status(400).json({
        success: false,
        message: 'teacherIds (array) və action (add/remove) tələb olunur'
      });
    }

    if (!['add', 'remove'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Action yalnız "add" və ya "remove" ola bilər'
      });
    }

    if (teacherIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Ən azı bir müəllim ID-si tələb olunur'
      });
    }

    // Qrup mövcuddurmu yoxla
    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Qrup tapılmadı'
      });
    }

    // Müəllimlərin mövcudluğunu yoxla
    const validTeachers = await Teacher.find({ _id: { $in: teacherIds } });
    if (validTeachers.length !== teacherIds.length) {
      return res.status(404).json({
        success: false,
        message: 'Bəzi müəllimlər tapılmadı'
      });
    }

    if (action === 'add') {
      // Artıq qrupda olan müəllimləri filtrə et
      const newTeachers = validTeachers.filter(t => !group.teachers.includes(t._id));
      
      if (newTeachers.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Bütün müəllimlər artıq bu qrupdadır'
        });
      }

      const newTeacherIds = newTeachers.map(t => t._id);

      // Qrupa müəllimləri əlavə et
      await Group.findByIdAndUpdate(
        groupId,
        { $addToSet: { teachers: { $each: newTeacherIds } } }
      );

      // Müəllimlərin groups array-inə əlavə et
      await Teacher.updateMany(
        { _id: { $in: newTeacherIds } },
        { $addToSet: { groups: groupId } }
      );

    } else {
      // Qrupda olmayan müəllimləri filtrə et
      const teachersInGroup = validTeachers.filter(t => group.teachers.includes(t._id));
      
      if (teachersInGroup.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Heç bir müəllim bu qrupda deyil'
        });
      }

      const teacherIdsInGroup = teachersInGroup.map(t => t._id);

      // Qrupdan müəllimləri sil
      await Group.findByIdAndUpdate(
        groupId,
        { $pull: { teachers: { $in: teacherIdsInGroup } } }
      );

      // Müəllimlərin groups array-indən sil
      await Teacher.updateMany(
        { _id: { $in: teacherIdsInGroup } },
        { $pull: { groups: groupId } }
      );
    }

    const updatedGroup = await Group.findById(groupId)
      .populate('speciality', 'specialityName')
      .populate('department', 'departmentName')
      .populate('students', 'name surname fathername phone')
      .populate('teachers', 'name surname fathername speciality phone');

    res.status(200).json({
      success: true,
      message: `Müəllimlər uğurla ${action === 'add' ? 'əlavə edildi' : 'silindi'}`,
      data: updatedGroup
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası: ' + error.message
    });
  }
};

// Qrupu sil (Yalnız SuperAdmin üçün)
export const deleteGroup = async (req, res) => {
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

    // Qrup mövcuddurmu yoxla
    const group = await Group.findById(id)
      .populate('speciality', 'specialityName')
      .populate('department', 'departmentName')
      .populate('students', 'name surname fathername')
      .populate('teachers', 'name surname fathername');
    
    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Qrup tapılmadı'
      });
    }

    // Qrupu sil (middleware avtomatik olaraq tələbə və müəllimləri də təmizləyəcək)
    await Group.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Qrup uğurla silindi',
      deletedGroup: {
        _id: group._id,
        name: group.name,
        groupCode: group.groupCode,
        speciality: group.speciality?.specialityName,
        department: group.department?.departmentName,
        studentCount: group.students?.length || 0,
        teacherCount: group.teachers?.length || 0
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası: ' + error.message
    });
  }
};

// Qrup statistikası (Admin və SuperAdmin üçün)
export const getGroupStatistics = async (req, res) => {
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

    const totalGroups = await Group.countDocuments();
    const activeGroups = await Group.countDocuments({ status: 'active' });
    const completedGroups = await Group.countDocuments({ status: 'completed' });
    const suspendedGroups = await Group.countDocuments({ status: 'suspended' });

    // Qrup ən çox tələbəli olan
    const mostPopularGroup = await Group.findOne()
      .sort({ 'students': -1 })
      .populate('speciality', 'specialityName')
      .populate('students', 'name surname fathername');

    // Orta tələbə sayı hesablama
    const groupsWithStudentCount = await Group.aggregate([
      {
        $project: {
          studentCount: { $size: '$students' },
          name: 1,
          groupCode: 1
        }
      }
    ]);

    const averageStudentsPerGroup = groupsWithStudentCount.length > 0 
      ? (groupsWithStudentCount.reduce((sum, g) => sum + g.studentCount, 0) / groupsWithStudentCount.length).toFixed(2)
      : 0;

    // İxtisas üzrə qrup paylanması
    const groupsBySpeciality = await Group.aggregate([
      {
        $lookup: {
          from: 'specialities',
          localField: 'speciality',
          foreignField: '_id',
          as: 'specialityInfo'
        }
      },
      {
        $group: {
          _id: '$speciality',
          specialityName: { $first: { $arrayElemAt: ['$specialityInfo.specialityName', 0] } },
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    // Şöbə üzrə qrup paylanması
    const groupsByDepartment = await Group.aggregate([
      {
        $lookup: {
          from: 'departments',
          localField: 'department',
          foreignField: '_id',
          as: 'departmentInfo'
        }
      },
      {
        $group: {
          _id: '$department',
          departmentName: { $first: { $arrayElemAt: ['$departmentInfo.departmentName', 0] } },
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ]);

    res.status(200).json({
      success: true,
      message: 'Qrup statistikaları uğurla əldə edildi',
      data: {
        totalGroups,
        statusDistribution: {
          active: activeGroups,
          completed: completedGroups,
          suspended: suspendedGroups
        },
        averageStudentsPerGroup: parseFloat(averageStudentsPerGroup),
        mostPopularGroup: mostPopularGroup ? {
          name: mostPopularGroup.name,
          groupCode: mostPopularGroup.groupCode,
          speciality: mostPopularGroup.speciality?.specialityName,
          studentCount: mostPopularGroup.students?.length || 0
        } : null,
        groupsBySpeciality: groupsBySpeciality.map(item => ({
          specialityName: item.specialityName,
          count: item.count
        })),
        groupsByDepartment: groupsByDepartment.map(item => ({
          departmentName: item.departmentName,
          count: item.count
        }))
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası: ' + error.message
    });
  }
};