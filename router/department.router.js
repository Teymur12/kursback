// routes/department.routes.js
import express from 'express';
import {
  getAllDepartments,
  getSingleDepartment,
  createDepartment,
  updateDepartment,
  deleteDepartment
} from '../controller/department.controller.js';

const router = express.Router();

// Bütün şöbələri əldə et (admin və ya superadmin)
router.get('/:token', getAllDepartments);

// Tək şöbə əldə et (admin və ya superadmin)
router.get('/:token/:id', getSingleDepartment);

// Yeni şöbə yarat (yalnız superadmin)
router.post('/:token', createDepartment);

// Şöbə yenilə (yalnız superadmin)
router.patch('/:token/:id', updateDepartment);

// Şöbə sil (yalnız superadmin)
router.delete('/:token/:id', deleteDepartment);

export default router;