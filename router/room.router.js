// routes/room.routes.js
import express from 'express';
import {
  getAllRooms,
  getSingleRoom,
  createRoom,
  updateRoom,
  deleteRoom
} from '../controller/room.controller.js';

const router = express.Router();

// Bütün otaqları əldə et (admin və ya superadmin)
router.get('/:token', getAllRooms);

// Tək otaq əldə et (admin və ya superadmin)
router.get('/:token/:id', getSingleRoom);

// Yeni otaq yarat (yalnız superadmin)
router.post('/:token', createRoom);

// Otaq yenilə (yalnız superadmin)
router.patch('/:token/:id', updateRoom);

// Otaq sil (yalnız superadmin)
router.delete('/:token/:id', deleteRoom);

export default router;