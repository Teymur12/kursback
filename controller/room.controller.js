// controller/room.controller.js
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

// Bütün otaqları əldə et (admin və ya superadmin)
export const getAllRooms = async (req, res) => {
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

    const rooms = await Room.find({});

    res.status(200).json({
      success: true,
      message: 'Bütün otaqlar uğurla əldə edildi',
      rooms,
      count: rooms.length
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// Tək otaq əldə et (admin və ya superadmin)
export const getSingleRoom = async (req, res) => {
  try {
    const { token, id } = req.params;

    // Admin və ya superadmin yoxlaması
    const authCheck = await checkAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız admin və ya superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    const room = await Room.findById(id);

    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Otaq tapılmadı'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Otaq uğurla əldə edildi',
      room
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// Yeni otaq yarat (yalnız superadmin)
export const createRoom = async (req, res) => {
  try {
    const { token } = req.params;
    const { roomName } = req.body;

    // Superadmin yoxlaması
    const authCheck = await checkSuperAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    // Otaq adı yoxlaması
    if (!roomName) {
      return res.status(400).json({
        success: false,
        message: 'Otaq adı tələb olunur'
      });
    }

    // Eyni adda otaq varmı yoxla
    const existingRoom = await Room.findOne({ roomName });
    if (existingRoom) {
      return res.status(400).json({
        success: false,
        message: 'Bu adda otaq artıq mövcuddur'
      });
    }

    // Yeni otaq yarat
    const newRoom = new Room({ roomName });
    await newRoom.save();

    res.status(201).json({
      success: true,
      message: 'Otaq uğurla yaradıldı',
      room: newRoom
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// Otaq yenilə (yalnız superadmin)
export const updateRoom = async (req, res) => {
  try {
    const { token, id } = req.params;
    const { roomName } = req.body;

    // Superadmin yoxlaması
    const authCheck = await checkSuperAdminAuth(token);
    if (!authCheck.success) {
      return res.status(authCheck.message === 'Yalnız superadmin bu funksiyaları edə bilər' ? 403 : 401).json({
        success: false,
        message: authCheck.message
      });
    }

    // Otaq adı yoxlaması
    if (!roomName) {
      return res.status(400).json({
        success: false,
        message: 'Otaq adı tələb olunur'
      });
    }

    // Otaq mövcuddurmu yoxla
    const room = await Room.findById(id);
    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Otaq tapılmadı'
      });
    }

    // Eyni adda başqa otaq varmı yoxla
    const existingRoom = await Room.findOne({ 
      roomName, 
      _id: { $ne: id } 
    });
    if (existingRoom) {
      return res.status(400).json({
        success: false,
        message: 'Bu adda otaq artıq mövcuddur'
      });
    }

    // Otağı yenilə
    const updatedRoom = await Room.findByIdAndUpdate(
      id,
      { roomName },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'Otaq uğurla yeniləndi',
      room: updatedRoom
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};

// Otaq sil (yalnız superadmin)
export const deleteRoom = async (req, res) => {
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

    // Otaq mövcuddurmu yoxla
    const room = await Room.findById(id);
    if (!room) {
      return res.status(404).json({
        success: false,
        message: 'Otaq tapılmadı'
      });
    }

    // Otağı sil
    await Room.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Otaq uğurla silindi',
      deletedRoom: room
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server xətası',
      error: error.message
    });
  }
};