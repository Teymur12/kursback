// routes/teacher.routes.js
import express from 'express';
import {
  getAllTeachers,
  getSingleTeacher,
  createTeacher,
  updateTeacher,
  deleteTeacher
} from '../controller/teacher.controller.js';

const router = express.Router();

// GET - Bütün müəllimləri əldə et (Admin və SuperAdmin üçün)
router.get('/:token', getAllTeachers);

// GET - Tək müəllim əldə et (Admin və SuperAdmin üçün)
router.get('/:token/:id', getSingleTeacher);

// POST - Yeni müəllim yarat (Yalnız SuperAdmin üçün)
router.post('/:token', createTeacher);

// PUT - Müəllim məlumatlarını yenilə (Yalnız SuperAdmin üçün)
router.put('/:token/:id', updateTeacher);

// DELETE - Müəllimi sil (Yalnız SuperAdmin üçün)
router.delete('/:token/:id', deleteTeacher);

export default router;