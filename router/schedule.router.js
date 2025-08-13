// routes/schedule.routes.js
import express from 'express';
import {
  getAllSchedules,
  getScheduleByDayAndTime,
  getScheduleByWeek,
  createSchedule,
  updateSchedule,
  deleteSchedule,
  updateWorkingDayStatus 
} from '../controller/schedule.controller.js';

const router = express.Router();

// Bütün cədvəlləri əldə et (admin və ya superadmin)
router.get('/all/:token', getAllSchedules);

// Tək cədvəl əldə et (admin və ya superadmin)

// Müəyyən həftənin bütün cədvəllərini əldə et (admin və ya superadmin)
// Query parametrləri: weekStartDate
router.get('/by-week/:token', getScheduleByWeek);

// Müəyyən gün və saata görə cədvəli əldə et (admin və ya superadmin)
// Query parametrləri: dayIndex, timeSlot, weekStartDate
router.get('/by-day-time/:token', getScheduleByDayAndTime);

// Yeni cədvəl yarat (yalnız superadmin)
router.post('/:token', createSchedule);

// Cədvəli yenilə (yalnız superadmin)
router.put('/:token', updateSchedule);

// Cədvəli sil (yalnız superadmin)
router.delete('/:token', deleteSchedule);
router.patch('/:token/working-day', updateWorkingDayStatus);
export default router;