// database-cleanup.js - Specialty sahəsini database-dən təmizləmək üçün skript

import mongoose from 'mongoose';
import Schedules from './model/schedules.model.js';

const cleanupDatabase = async () => {
  try {
    console.log('Database təmizləməsi başlayır...');

    // 1. Bütün schedule record-larından specialty sahəsini sil
    const result = await Schedules.updateMany(
      {}, // Bütün record-lar
      { 
        $unset: { 
          specialty: "",
          department: "" // Bu da varsa silinsin
        } 
      }
    );

    console.log(`✅ ${result.modifiedCount} schedule record-u yeniləndi`);

    // 2. Boş və ya null sahələri olan record-ları tap və sil
    const invalidRecords = await Schedules.find({
      $or: [
        { group: { $exists: false } },
        { group: null },
        { room: { $exists: false } },
        { room: null }
      ]
    });

    if (invalidRecords.length > 0) {
      console.log(`⚠️  ${invalidRecords.length} düzgün olmayan record tapıldı`);
      
      // Bu record-ları silmək istəyirsinizsə aşağıdakı sətri uncomment edin
      // await Schedules.deleteMany({ _id: { $in: invalidRecords.map(r => r._id) } });
      // console.log(`🗑️  ${invalidRecords.length} düzgün olmayan record silindi`);
    }

    console.log('✅ Database təmizləməsi tamamlandı');
    
  } catch (error) {
    console.error('❌ Database təmizləməsində xəta:', error);
  }
};

// Əgər bu faylı birbaşa run edirsinizsə
// node database-cleanup.js
if (import.meta.url === `file://${process.argv[1]}`) {
  // MongoDB connection
  mongoose.connect(process.env.MONGODB_URI || 'your-mongodb-connection-string')
    .then(() => {
      console.log('MongoDB-yə qoşuldu');
      return cleanupDatabase();
    })
    .then(() => {
      process.exit(0);
    })
    .catch((error) => {
      console.error('Script xətası:', error);
      process.exit(1);
    });
}

export { cleanupDatabase };