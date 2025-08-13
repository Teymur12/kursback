import express from 'express';
import {
  getAllClocks,
  getRoomSchedule,
  getTeacherSchedule,
  getGroupSchedule,
  createClock,
  updateClock,
  deleteClock
} from '../controller/clock.controller.js';

const router = express.Router();

// Bütün cədvəlləri əldə et (Admin və SuperAdmin)
router.get('/all/:token', getAllClocks);

// Otaq üçün həftəlik cədvəl (Admin və SuperAdmin)
router.get('/room/:token/:roomId', getRoomSchedule);

// Müəllim üçün həftəlik cədvəl (Admin və SuperAdmin)
router.get('/teacher/:token/:teacherId', getTeacherSchedule);

// Qrup üçün həftəlik cədvəl (Admin və SuperAdmin)
router.get('/group/:token/:groupId', getGroupSchedule);

// Yeni cədvəl yaradın (Yalnız SuperAdmin)
router.post('/create/:token', createClock);

// Cədvəl yenilə (Yalnız SuperAdmin)
router.put('/update/:token/:id', updateClock);

// Cədvəl sil (Yalnız SuperAdmin)
router.delete('/delete/:token/:id', deleteClock);

export default router;
