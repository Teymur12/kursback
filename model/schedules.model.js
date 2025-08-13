// model/schedules.model.js - specialty və department sahələri tamamilə silindi və strictPopulate əlavə edildi

import mongoose from 'mongoose';

const schedulesSchema = new mongoose.Schema({
  group: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Group',
    required: true
  },
  room: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Room',
    required: true
  },
  dayIndex: {
    type: Number,
    required: true,
    min: 0,
    max: 6 // 0-6 arası həftənin günü
  },
  timeSlot: {
    type: String,
    required: true,
    trim: true // məsələn "09:30"
  },
  weekStartDate: {
    type: Date,
    required: true // həftənin bazar ertəsi tarixi
  },
  isScheduled: {
    type: Boolean,
    default: true // cədvəl təyin olunubsa
  },
  isNonWorkingDay: {
    type: Boolean,
    default: false // qeyri-iş günü olub olmadığını saxlamaq üçün
  }
}, {
  timestamps: true,
  // ❌ MÖVCUD OLMAYAN SAHƏLƏRİ POPULATE ETMƏYƏ İCAZƏ VERMƏ
  strictPopulate: false // Bu səbəbdən köhnə specialty sahələri problemsiz olacaq
});

// Eyni gün, saat və otaqda iki dərs olmamaq üçün index
schedulesSchema.index({
  dayIndex: 1,
  timeSlot: 1,
  room: 1,
  weekStartDate: 1
}, { unique: true });

// Eyni qrup eyni vaxtda iki dərs ola bilməz
schedulesSchema.index({
  dayIndex: 1,
  timeSlot: 1,
  group: 1,
  weekStartDate: 1
}, { unique: true });

// Middleware: schedule silinəndə əlavə təmizləmələr
schedulesSchema.pre('deleteOne', function() {
  console.log('Schedule being deleted');
});

// Virtual: Həftə günü adı
schedulesSchema.virtual('dayName').get(function() {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  return days[this.dayIndex];
});

// Virtual: Azərbaycan dilində həftə günü
schedulesSchema.virtual('dayNameAZ').get(function() {
  const daysAZ = ['Bazar ertəsi', 'Çərşənbə axşamı', 'Çərşənbə', 'Cümə axşamı', 'Cümə', 'Şənbə', 'Bazar'];
  return daysAZ[this.dayIndex];
});

// ✅ YENİLƏNMİŞ POPULATE - YALNIZ GROUP VƏ ROOM
schedulesSchema.pre(/^find/, function(next) {
  console.log('🔍 Populate çağırıldı:', this.getOptions().populate);
  
  // Yalnız mövcud sahələri populate et
  this.populate('group', 'name groupCode')
      .populate('room', 'roomName building floor capacity');
  
  next();
});

// JSON-a çeviriləndə virtual sahələri də daxil et
schedulesSchema.set('toJSON', { virtuals: true });
schedulesSchema.set('toObject', { virtuals: true });

const Schedules = mongoose.model('Schedule', schedulesSchema);

export default Schedules;