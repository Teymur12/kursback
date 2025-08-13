// routes/speciality.routes.js
import express from 'express';
import {
  getAllSpecialities,
  getSingleSpeciality,
  createSpeciality,
  updateSpeciality,
  deleteSpeciality
} from '../controller/speciality.controller.js';

const router = express.Router();

// Bütün ixtisasları əldə et (admin və ya superadmin)
router.get('/:token', getAllSpecialities);

// Tək ixtisas əldə et (admin və ya superadmin)
router.get('/:token/:id', getSingleSpeciality);

// Yeni ixtisas yarat (yalnız superadmin)
router.post('/:token', createSpeciality);

// İxtisas yenilə (yalnız superadmin)
router.patch('/:token/:id', updateSpeciality);

// İxtisas sil (yalnız superadmin)
router.delete('/:token/:id', deleteSpeciality);

export default router;