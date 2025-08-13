// routes/student.routes.js
import express from 'express';
import {
  getAllStudents,
  getSingleStudent,
  createStudent,
  updateStudent,
  deleteStudent
} from '../controller/student.controller.js';

const router = express.Router();

// Bütün tələbələri əldə et (admin və ya superadmin)
router.get('/:token', getAllStudents);

// Tək tələbə əldə et (admin və ya superadmin)
router.get('/:token/:id', getSingleStudent);

// Yeni tələbə yarat (yalnız superadmin)
router.post('/:token', createStudent);

// Tələbəni yenilə (yalnız superadmin)
router.put('/:token/:id', updateStudent);

// Tələbəni sil (yalnız superadmin)
router.delete('/:token/:id', deleteStudent);

export default router;