// controller/clock.controller.js
import Clock from '../model/clock.model.js';
import Room from '../model/room.model.js';
import Teacher from '../model/teacher.model.js';
import Group from '../model/group.model.js';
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

// Bütün cədvəlləri əldə et (admin və ya superadmin)
export const getAllClocks = async (req, res) => {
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

    const clocks = await Clock.find({ isActive: true })
      .populate('room', 'roomName')
      .populate('group', 'name groupCode')
      .populate('teacher', 'name surname')
      .sort({ dayOfWeek: 1, startTime: 1 });

    res.status(200).json({
      success: true,
      message: 'Bütün cədvəllər uğurla əldə edildi',
      data: clocks,
      count: clocks.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// Otaq üçün həftəlik cədvəl (admin və ya superadmin)
export const getRoomSchedule = async (req, res) => {
  try {
    const { token, roomId } = req.params;

    // Admin və ya superadmin yoxlaması
    const authCheck = await checkAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız admin və ya superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    const room = await Room.findById(roomId);
    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Otaq tapılmadı'
      });
    }

    const schedule = await Clock.find({ room: roomId, isActive: true })
      .populate('group', 'name groupCode')
      .populate('teacher', 'name surname')
      .sort({ dayOfWeek: 1, startTime: 1 });

    // Həftəlik cədvəli strukturlaşdır
    const weekDays = ['Bazar ertəsi', 'Çərşənbə axşamı', 'Çərşənbə', 'Cümə axşamı', 'Cümə', 'Şənbə', 'Bazar'];
    const weeklySchedule = {};
    
    weekDays.forEach(day => {
      weeklySchedule[day] = schedule.filter(item => item.dayOfWeek === day);
    });

    res.status(200).json({
      success: true,
      message: 'Otaq cədvəli uğurla əldə edildi',
      room: room,
      weeklySchedule: weeklySchedule
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// Müəllim üçün həftəlik cədvəl (admin və ya superadmin)
export const getTeacherSchedule = async (req, res) => {
  try {
    const { token, teacherId } = req.params;

    // Admin və ya superadmin yoxlaması
    const authCheck = await checkAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız admin və ya superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    const teacher = await Teacher.findById(teacherId);
    if (!teacher) {
      return res.status(404).json({
        success: false,
        message: 'Müəllim tapılmadı'
      });
    }

    const schedule = await Clock.find({ teacher: teacherId, isActive: true })
      .populate('room', 'roomName')
      .populate('group', 'name groupCode')
      .sort({ dayOfWeek: 1, startTime: 1 });

    const weekDays = ['Bazar ertəsi', 'Çərşənbə axşamı', 'Çərşənbə', 'Cümə axşamı', 'Cümə', 'Şənbə', 'Bazar'];
    const weeklySchedule = {};
    
    weekDays.forEach(day => {
      weeklySchedule[day] = schedule.filter(item => item.dayOfWeek === day);
    });

    res.status(200).json({
      success: true,
      message: 'Müəllim cədvəli uğurla əldə edildi',
      teacher: teacher,
      weeklySchedule: weeklySchedule
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// Qrup üçün həftəlik cədvəl (admin və ya superadmin)
export const getGroupSchedule = async (req, res) => {
  try {
    const { token, groupId } = req.params;

    // Admin və ya superadmin yoxlaması
    const authCheck = await checkAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız admin və ya superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Qrup tapılmadı'
      });
    }

    const schedule = await Clock.find({ group: groupId, isActive: true })
      .populate('room', 'roomName')
      .populate('teacher', 'name surname')
      .sort({ dayOfWeek: 1, startTime: 1 });

    const weekDays = ['Bazar ertəsi', 'Çərşənbə axşamı', 'Çərşənbə', 'Cümə axşamı', 'Cümə', 'Şənbə', 'Bazar'];
    const weeklySchedule = {};
    
    weekDays.forEach(day => {
      weeklySchedule[day] = schedule.filter(item => item.dayOfWeek === day);
    });

    res.status(200).json({
      success: true,
      message: 'Qrup cədvəli uğurla əldə edildi',
      group: group,
      weeklySchedule: weeklySchedule
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// Yeni cədvəl yarat (yalnız superadmin)
export const createClock = async (req, res) => {
  try {
    const { token } = req.params;
    const { room, group, teacher, dayOfWeek, startTime, endTime, note } = req.body;

    // Superadmin yoxlaması
    const authCheck = await checkSuperAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    // Validation: Bütün sahələr doldurulmalıdır
    if (!room || !group || !teacher || !dayOfWeek || !startTime || !endTime) {
      return res.status(400).json({
        success: false,
        message: 'Bütün sahələr doldurulmalıdır'
      });
    }

    // Otaq, qrup və müəllimin mövcudluğunu yoxla
    const [roomExists, groupExists, teacherExists] = await Promise.all([
      Room.findById(room),
      Group.findById(group),
      Teacher.findById(teacher)
    ]);

    if (!roomExists) {
      return res.status(404).json({
        success: false,
        message: 'Otaq tapılmadı'
      });
    }
    if (!groupExists) {
      return res.status(404).json({
        success: false,
        message: 'Qrup tapılmadı'
      });
    }
    if (!teacherExists) {
      return res.status(404).json({
        success: false,
        message: 'Müəllim tapılmadı'
      });
    }

    const newClock = new Clock({
      room,
      group,
      teacher,
      dayOfWeek,
      startTime,
      endTime,
      note
    });

    const savedClock = await newClock.save();
    const populatedClock = await Clock.findById(savedClock._id)
      .populate('room', 'roomName')
      .populate('group', 'name groupCode')
      .populate('teacher', 'name surname');

    res.status(201).json({
      success: true,
      message: 'Cədvəl uğurla yaradıldı',
      data: populatedClock
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ 
        success: false, 
        message: 'Bu vaxtda həmin otaqda və ya müəllimdə artıq dərs var' 
      });
    }
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// Cədvəl yenilə (yalnız superadmin)
export const updateClock = async (req, res) => {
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

    // Cədvəl mövcuddurmu yoxla
    const clock = await Clock.findById(id);
    if (!clock) {
      return res.status(404).json({
        success: false,
        message: 'Cədvəl tapılmadı'
      });
    }

    const updatedClock = await Clock.findByIdAndUpdate(
      id,
      req.body,
      { new: true, runValidators: true }
    )
    .populate('room', 'roomName')
    .populate('group', 'name groupCode')
    .populate('teacher', 'name surname');

    res.status(200).json({
      success: true,
      message: 'Cədvəl uğurla yeniləndi',
      data: updatedClock
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ 
        success: false, 
        message: 'Bu vaxtda həmin otaqda və ya müəllimdə artıq dərs var' 
      });
    }
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// Cədvəl sil (yalnız superadmin)
export const deleteClock = async (req, res) => {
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

    // Cədvəl mövcuddurmu yoxla
    const clock = await Clock.findById(id);
    if (!clock) {
      return res.status(404).json({
        success: false,
        message: 'Cədvəl tapılmadı'
      });
    }

    // Soft delete - isActive false et
    const deletedClock = await Clock.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'Cədvəl uğurla silindi',
      deletedClock: deletedClock
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};
// scheduleSchema.index({ 
//   room: 1, 
//   dayOfWeek: 1, 
//   startTime: 1, 
//   endTime: 1 
// }, { 
//   unique: true,
//   partialFilterExpression: { isActive: true }
// });
