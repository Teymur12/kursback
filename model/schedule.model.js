// model/schedule.model.js - specialty və department sahələri silindi

import mongoose from 'mongoose';

const scheduleSchema = new mongoose.Schema({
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
  timestamps: true
});

// Eyni gün, saat və otaqda iki dərs olmamaq üçün index
scheduleSchema.index({
  dayIndex: 1,
  timeSlot: 1,
  room: 1,
  weekStartDate: 1
}, { unique: true });

// Eyni qrup eyni vaxtda iki dərs ola bilməz
scheduleSchema.index({
  dayIndex: 1,
  timeSlot: 1,
  group: 1,
  weekStartDate: 1
}, { unique: true });

// Middleware: schedule silinəndə əlavə təmizləmələr (əgər lazımsa)
scheduleSchema.pre('deleteOne', function() {
  console.log('Schedule being deleted');
});

// Virtual: Həftə günü adı
scheduleSchema.virtual('dayName').get(function() {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  return days[this.dayIndex];
});

// Virtual: Azərbaycan dilində həftə günü
scheduleSchema.virtual('dayNameAZ').get(function() {
  const daysAZ = ['Bazar ertəsi', 'Çərşənbə axşamı', 'Çərşənbə', 'Cümə axşamı', 'Cümə', 'Şənbə', 'Bazar'];
  return daysAZ[this.dayIndex];
});

// Populate üçün middleware - specialty və department sahələri silindi
scheduleSchema.pre(/^find/, function(next) {
  this.populate('group', 'name groupCode')
      .populate('room', 'roomName building floor capacity');
  next();
});

// JSON-a çeviriləndə virtual sahələri də daxil et
scheduleSchema.set('toJSON', { virtuals: true });
scheduleSchema.set('toObject', { virtuals: true });

const Schedule = mongoose.model('Schedule', scheduleSchema);

export default Schedule;