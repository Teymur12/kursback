// routes/group.routes.js
import express from 'express';
import {
  getAllGroups,
  getSingleGroup,
  createGroup,
  updateGroup,
  manageGroupStudents,
  manageGroupTeachers,
  deleteGroup,
  getGroupStatistics
} from '../controller/group.controller.js';

const router = express.Router();

// Admin və SuperAdmin üçün (Baxış icazəsi)
router.get('/all/:token', getAllGroups);                    // Bütün qrupları əldə et
router.get('/single/:token/:id', getSingleGroup);           // Tək qrup əldə et  
router.get('/statistics/:token', getGroupStatistics);       // Qrup statistikaları

// Yalnız SuperAdmin üçün (Tam idarəetmə icazəsi)
router.post('/create/:token', createGroup);                 // Yeni qrup yarat
router.put('/update/:token/:id', updateGroup);              // Qrup məlumatlarını yenilə
router.delete('/delete/:token/:id', deleteGroup);           // Qrupu sil

// Qrup üzvlərini idarə etmə (Yalnız SuperAdmin)
router.put('/manage-students/:token/:groupId', manageGroupStudents);   // Qrupa tələbə əlavə et/sil
router.put('/manage-teachers/:token/:groupId', manageGroupTeachers);   // Qrupa müəllim əlavə et/sil

export default router;