// model/clock.model.js
import mongoose from 'mongoose';

const clockSchema = new mongoose.Schema({
  room: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Room',
    required: true
  },
  group: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Group',
    required: true
  },
  teacher: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Teacher',
    required: true
  },
  dayOfWeek: {
    type: String,
    enum: ['Bazar ertəsi', 'Çərşənbə axşamı', 'Çərşənbə', 'Cümə axşamı', 'Cümə', 'Şənbə', 'Bazar'],
    required: true
  },
  startTime: {
    type: String,
    required: true,
    match: /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/ // HH:MM formatı
  },
  endTime: {
    type: String,
    required: true,
    match: /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/ // HH:MM formatı
  },
  note: {
    type: String,
    trim: true,
    maxlength: 300
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Eyni otaqda eyni vaxtda iki dərs ola bilməz
clockSchema.index({ 
  room: 1, 
  dayOfWeek: 1, 
  startTime: 1, 
  endTime: 1 
}, { 
  unique: true,
  partialFilterExpression: { isActive: true }
});

// Eyni müəllimin eyni vaxtda iki dərsi ola bilməz
clockSchema.index({
  teacher: 1,
  dayOfWeek: 1,
  startTime: 1,
  endTime: 1
}, {
  unique: true,
  partialFilterExpression: { isActive: true }
});

// Validation: Bitiş vaxtı başlama vaxtından sonra olmalıdır
clockSchema.pre('save', function(next) {
  const start = this.startTime.split(':').map(Number);
  const end = this.endTime.split(':').map(Number);
  
  const startMinutes = start[0] * 60 + start[1];
  const endMinutes = end[0] * 60 + end[1];
  
  if (endMinutes <= startMinutes) {
    return next(new Error('Bitiş vaxtı başlama vaxtından sonra olmalıdır'));
  }
  next();
});

const Clock = mongoose.model('Clock', clockSchema);

export default Clock;