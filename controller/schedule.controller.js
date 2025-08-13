// controller/schedule.controller.js - specialty və department sahələri silindi

import Schedules from '../model/schedules.model.js';
import Group from '../model/group.model.js';
import Room from '../model/room.model.js';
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

// Group və Room ID-lərini tap
const findIdsByNames = async (groupName, roomName) => {
  try {
    console.log(`findIdsByNames called with: groupName="${groupName}", roomName="${roomName}"`);
    
    // Məlumat bazasında mövcud qrup və otaq adlarını yoxla
    const allGroups = await Group.find({}, 'name groupCode').limit(5);
    const allRooms = await Room.find({}, 'roomName building').limit(5);
    
    console.log('Available groups (first 5):', allGroups.map(g => ({ name: g.name, code: g.groupCode })));
    console.log('Available rooms (first 5):', allRooms.map(r => ({ name: r.roomName, building: r.building })));
    
    const group = await Group.findOne({ name: groupName });
    const room = await Room.findOne({ roomName: roomName });

    console.log(`Group found:`, group ? { id: group._id, name: group.name } : 'NOT FOUND');
    console.log(`Room found:`, room ? { id: room._id, name: room.roomName } : 'NOT FOUND');

    if (!group) {
      console.log(`Available groups with similar names:`, await Group.find({
        name: { $regex: groupName, $options: 'i' }
      }, 'name groupCode').limit(3));
      throw new Error(`Qrup "${groupName}" tapılmadı`);
    }
    
    if (!room) {
      console.log(`Available rooms with similar names:`, await Room.find({
        roomName: { $regex: roomName, $options: 'i' }
      }, 'roomName building').limit(3));
      throw new Error(`Otaq "${roomName}" tapılmadı`);
    }

    return {
      groupId: group._id,
      roomId: room._id
    };
  } catch (error) {
    console.log(`findIdsByNames error:`, error.message);
    throw error;
  }
};

// Bütün cədvəlləri əldə et (admin və ya superadmin)
// ✅ getAllSchedules funksiyasında populate-ı yenilə
export const getAllSchedules = async (req, res) => {
  try {
    console.log('🔍 getAllSchedules çağırıldı');
    
    const schedules = await Schedules.find({})
      .populate('group', 'name groupCode') // ✅ Yalnız bunları populate et
      .populate('room', 'roomName building floor capacity')
      .sort({ weekStartDate: 1, dayIndex: 1, timeSlot: 1 });

    console.log('✅ Schedules yükləndi:', schedules.length);
    
    // Qalan kod...
  } catch (error) {
    console.error('❌ getAllSchedules xəta:', error.message);
    // Xəta mesajını yoxla
    if (error.message.includes('specialty')) {
      console.error('🚨 SPECIALTY XƏTASI TAPILDI! Xəta yeri:', error.stack);
    }
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// Tək cədvəl əldə et (admin və ya superadmin)
export const getSingleSchedule = async (req, res) => {
  try {
    const { token, id } = req.params;

    const authCheck = await checkAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız admin və ya superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    const schedule = await Schedules.findById(id)
      .populate('group', 'name groupCode') // ✅ YALNIZ GROUP VƏ ROOM POPULATE ET
      .populate('room', 'roomName building floor capacity');

    if (!schedule) {
      return res.status(404).json({
        success: false,
        message: 'Cədvəl tapılmadı'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Cədvəl uğurla əldə edildi',
      schedule
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};


// Müəyyən həftənin bütün cədvəllərini əldə et
export const getScheduleByWeek = async (req, res) => {
  try {
    const { token } = req.params;
    const { weekStartDate } = req.query;

    const authCheck = await checkAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız admin və ya superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    if (!weekStartDate) {
      return res.status(400).json({
        success: false,
        message: 'weekStartDate tələb olunur'
      });
    }

    const schedules = await Schedules.find({
      weekStartDate: new Date(weekStartDate)
    })
      .populate('group', 'name groupCode') // ✅ YALNIZ GROUP VƏ ROOM POPULATE ET
      .populate('room', 'roomName building floor capacity')
      .sort({ dayIndex: 1, timeSlot: 1 });

    // Qalan kod eyni qalır...
    const weekSchedule = {
      Monday: [],
      Tuesday: [],
      Wednesday: [],
      Thursday: [],
      Friday: [],
      Saturday: [],
      Sunday: []
    };

    const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

    schedules.forEach(schedule => {
      const dayName = dayNames[schedule.dayIndex];
      if (dayName) {
        weekSchedule[dayName].push(schedule);
      }
    });

    res.status(200).json({
      success: true,
      message: 'Həftəlik cədvəl uğurla əldə edildi',
      weekStartDate: weekStartDate,
      schedules: weekSchedule,
      totalCount: schedules.length,
      dayWiseCounts: {
        Monday: weekSchedule.Monday.length,
        Tuesday: weekSchedule.Tuesday.length,
        Wednesday: weekSchedule.Wednesday.length,
        Thursday: weekSchedule.Thursday.length,
        Friday: weekSchedule.Friday.length,
        Saturday: weekSchedule.Saturday.length,
        Sunday: weekSchedule.Sunday.length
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

// Müəyyən gün və saata görə cədvəli əldə et
export const getScheduleByDayAndTime = async (req, res) => {
  try {
    const { token } = req.params;
    const { dayIndex, timeSlot, weekStartDate } = req.query;

    const authCheck = await checkAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız admin və ya superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    if (dayIndex === undefined || !timeSlot || !weekStartDate) {
      return res.status(400).json({
        success: false,
        message: 'DayIndex, timeSlot və weekStartDate tələb olunur'
      });
    }

    const schedules = await Schedules.find({
      dayIndex: parseInt(dayIndex),
      timeSlot,
      weekStartDate: new Date(weekStartDate)
    })
      .populate('group', 'name groupCode') // ✅ YALNIZ GROUP VƏ ROOM POPULATE ET
      .populate('room', 'roomName building floor capacity');

    res.status(200).json({
      success: true,
      message: 'Cədvəl uğurla əldə edildi',
      schedules,
      count: schedules.length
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
export const createSchedule = async (req, res) => {
  try {
    const { token } = req.params;
    const { weekStartDate, slots, isNonWorkingDay = false } = req.body;

    // Superadmin yoxlaması
    const authCheck = await checkSuperAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    // Məcburi sahələri yoxla
    if (!weekStartDate || !slots || !Array.isArray(slots)) {
      return res.status(400).json({
        success: false,
        message: 'WeekStartDate və slots (array) tələb olunur'
      });
    }

    const createdSchedules = [];
    const errors = [];

    for (let i = 0; i < slots.length; i++) {
      try {
        const slot = slots[i];
        const { dayIndex, timeSlot, group, room } = slot;

        // Slot məlumatlarını yoxla
        if (dayIndex === undefined || !timeSlot || !group || !room) {
          errors.push(`Slot ${i + 1}: dayIndex, timeSlot, group və room tələb olunur`);
          continue;
        }

        // Group və Room ID-lərini tap
        const ids = await findIdsByNames(group, room);

        // Eyni gün, saat və otaqda başqa dərs varmı yoxla
        const existingSchedule = await Schedules.findOne({
          dayIndex,
          timeSlot,
          room: ids.roomId,
          weekStartDate: new Date(weekStartDate)
        });

        if (existingSchedule) {
          errors.push(`Slot ${i + 1}: Bu gün, saat və otaqda artıq dərs var`);
          continue;
        }

        // Eyni qrup eyni vaxtda başqa dərs keçirirmi yoxla
        const groupConflict = await Schedules.findOne({
          dayIndex,
          timeSlot,
          group: ids.groupId,
          weekStartDate: new Date(weekStartDate)
        });

        if (groupConflict) {
          errors.push(`Slot ${i + 1}: Bu qrup həmin vaxtda başqa dərs keçirir`);
          continue;
        }

        // Yeni cədvəl yarat
        const newSchedule = new Schedules({
          group: ids.groupId,
          room: ids.roomId,
          dayIndex,
          timeSlot,
          weekStartDate: new Date(weekStartDate),
          isScheduled: true,
          isNonWorkingDay
        });

        await newSchedule.save();
        
        // Populate edilmiş versiyasını əldə et
        const populatedSchedule = await Schedules.findById(newSchedule._id)
          .populate('group', 'name groupCode') // specialty və department silindi
          .populate('room', 'roomName building floor capacity');

        createdSchedules.push(populatedSchedule);

      } catch (error) {
        errors.push(`Slot ${i + 1}: ${error.message}`);
      }
    }

    if (errors.length > 0 && createdSchedules.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Heç bir cədvəl yaradıla bilmədi',
        errors
      });
    }

    res.status(201).json({
      success: true,
      message: `${createdSchedules.length} cədvəl uğurla yaradıldı`,
      schedules: createdSchedules,
      errors: errors.length > 0 ? errors : undefined
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// Cədvəli yenilə (yalnız superadmin)
export const updateSchedule = async (req, res) => {
  try {
    const { token } = req.params;
    
    // İki fərqli struktur dəstəkləyək
    let requestData;
    
    // Əgər slots array varsa - yeni format
    if (req.body.slots && Array.isArray(req.body.slots)) {
      if (req.body.slots.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'slots array boş ola bilməz'
        });
      }
      
      // İlk slot-u götürək (bir dənə slot olduğunu fərz edirik)
      const slot = req.body.slots[0];
      requestData = {
        weekStartDate: req.body.weekStartDate,
        dayIndex: slot.dayIndex,
        timeSlot: slot.timeSlot,
        group: slot.group,
        room: slot.room,
        isNonWorkingDay: req.body.isNonWorkingDay
      };
    } else {
      // Köhnə format - birbaşa body-dən al
      requestData = req.body;
    }

    const { 
      weekStartDate, 
      dayIndex, 
      timeSlot, 
      group, 
      room, 
      isNonWorkingDay 
    } = requestData;

    // Superadmin yoxlaması
    const authCheck = await checkSuperAdminAuth(token);
    if (!authCheck.success) {
      return res.status(403).json({ success: false, message: authCheck.message });
    }

    // Əsas parametrləri yoxla
    if (!weekStartDate || dayIndex === undefined || !timeSlot) {
      return res.status(400).json({
        success: false,
        message: 'weekStartDate, dayIndex və timeSlot mütləqdir'
      });
    }

    // Mövcud cədvəli tap
    const existingSchedule = await Schedules.findOne({
      weekStartDate: new Date(weekStartDate),
      dayIndex: parseInt(dayIndex),
      timeSlot
    });

    if (!existingSchedule) {
      return res.status(404).json({ 
        success: false, 
        message: 'Bu gün və saatda cədvəl tapılmadı' 
      });
    }

    const updateData = {};

    // Group yeniləməsi
    if (group !== undefined) {
      const groupDoc = await Group.findOne({ name: group });
      if (!groupDoc) {
        return res.status(400).json({ 
          success: false, 
          message: `Qrup "${group}" tapılmadı` 
        });
      }
      
      // Qrup konflikti yoxla
      const groupConflict = await Schedules.findOne({
        dayIndex: parseInt(dayIndex),
        timeSlot,
        group: groupDoc._id,
        weekStartDate: new Date(weekStartDate),
        _id: { $ne: existingSchedule._id }
      });

      if (groupConflict) {
        return res.status(400).json({ 
          success: false, 
          message: 'Bu qrup həmin vaxtda başqa dərs keçirir' 
        });
      }
      
      updateData.group = groupDoc._id;
    }

    // Room yeniləməsi
    if (room !== undefined) {
      const roomDoc = await Room.findOne({ roomName: room });
      if (!roomDoc) {
        return res.status(400).json({ 
          success: false, 
          message: `Otaq "${room}" tapılmadı` 
        });
      }
      
      // Otaq konflikti yoxla
      const roomConflict = await Schedules.findOne({
        dayIndex: parseInt(dayIndex),
        timeSlot,
        room: roomDoc._id,
        weekStartDate: new Date(weekStartDate),
        _id: { $ne: existingSchedule._id }
      });

      if (roomConflict) {
        return res.status(400).json({ 
          success: false, 
          message: 'Bu otaqda həmin vaxtda artıq dərs var' 
        });
      }
      
      updateData.room = roomDoc._id;
    }

    // isNonWorkingDay yeniləməsi
    if (isNonWorkingDay !== undefined) {
      updateData.isNonWorkingDay = isNonWorkingDay;
    }

    // Əgər heç bir sahə verilməyibsə
    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Yeniləmək üçün ən azı bir sahə göndərin (group, room və ya isNonWorkingDay)'
      });
    }

    // Cədvəli yenilə
    const updatedSchedule = await Schedules.findByIdAndUpdate(
      existingSchedule._id, 
      updateData, 
      { new: true }
    )
      .populate('group', 'name groupCode') // specialty və department silindi
      .populate('room', 'roomName building floor capacity');

    res.status(200).json({
      success: true,
      message: 'Cədvəl uğurla yeniləndi',
      schedule: updatedSchedule,
      updatedFields: Object.keys(updateData)
    });

  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Server xətası', 
      error: error.message 
    });
  }
};

// Cədvəli sil (formu sil, cədvəl yox)
export const deleteSchedule = async (req, res) => {
  try {
    const { token } = req.params;
    const { weekStartDate, dayIndex, timeSlot } = req.body;

    // Superadmin yoxlaması
    const authCheck = await checkSuperAdminAuth(token);
    if (!authCheck.success) {
      return res.status(403).json({ success: false, message: authCheck.message });
    }

    // Parametrləri yoxla
    if (!weekStartDate || dayIndex === undefined || !timeSlot) {
      return res.status(400).json({
        success: false,
        message: 'weekStartDate, dayIndex və timeSlot mütləqdir'
      });
    }

    // Silinəcək cədvəli tap
    const scheduleToDelete = await Schedules.findOne({
      weekStartDate: new Date(weekStartDate),
      dayIndex: parseInt(dayIndex),
      timeSlot
    })
      .populate('group', 'name groupCode') // specialty və department silindi
      .populate('room', 'roomName building floor capacity');

    if (!scheduleToDelete) {
      return res.status(404).json({ 
        success: false, 
        message: 'Bu gün və saatda silinəcək cədvəl tapılmadı' 
      });
    }

    // Cədvəli sil
    await Schedules.deleteOne({ _id: scheduleToDelete._id });

    const dayNames = {
      0: 'Bazar ertəsi',
      1: 'Çərşənbə axşamı',
      2: 'Çərşənbə',
      3: 'Cümə axşamı',
      4: 'Cümə',
      5: 'Şənbə',
      6: 'Bazar'
    };

    res.status(200).json({
      success: true,
      message: `${dayNames[dayIndex]} günü, ${timeSlot} saatındakı dərs uğurla silindi`,
      deletedSchedule: {
        weekStartDate: scheduleToDelete.weekStartDate,
        dayIndex: scheduleToDelete.dayIndex,
        timeSlot: scheduleToDelete.timeSlot,
        group: scheduleToDelete.group.name,
        room: scheduleToDelete.room.roomName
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

// Yalnız isNonWorkingDay update etmək üçün ayrı funksiya
export const updateWorkingDayStatus = async (req, res) => {
  try {
    const { token } = req.params;
    const { weekStartDate, dayIndex, isNonWorkingDay } = req.body;

    // Superadmin yoxlaması
    const authCheck = await checkSuperAdminAuth(token);
    if (!authCheck.success) {
      return res.status(403).json({ success: false, message: authCheck.message });
    }

    // Parametrləri yoxla
    if (!weekStartDate || dayIndex === undefined || isNonWorkingDay === undefined) {
      return res.status(400).json({
        success: false,
        message: 'weekStartDate, dayIndex və isNonWorkingDay mütləqdir'
      });
    }

    // Həmin gündəki bütün schedule-ları tap və yenilə
    const updateResult = await Schedules.updateMany(
      {
        weekStartDate: new Date(weekStartDate),
        dayIndex: parseInt(dayIndex)
      },
      { 
        $set: { isNonWorkingDay: isNonWorkingDay }
      }
    );

    if (updateResult.matchedCount === 0) {
      return res.status(404).json({ 
        success: false, 
        message: 'Bu gün üçün heç bir cədvəl tapılmadı' 
      });
    }

    const dayNames = {
      0: 'Bazar ertəsi',
      1: 'Çərşənbə axşamı', 
      2: 'Çərşənbə',
      3: 'Cümə axşamı',
      4: 'Cümə',
      5: 'Şənbə',
      6: 'Bazar'
    };

    res.status(200).json({
      success: true,
      message: `${dayNames[dayIndex]} günü üçün iş günü statusu yeniləndi`,
      updatedCount: updateResult.modifiedCount,
      isNonWorkingDay: isNonWorkingDay
    });

  } catch (error) {
    res.status(500).json({ 
      success: false, 
      message: 'Server xətası', 
      error: error.message 
    });
  }
};