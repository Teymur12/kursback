// model/student.model.js
import mongoose from 'mongoose';

const studentSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  surname: {
    type: String,
    required: true,
    trim: true
  },
  fathername: {
    type: String,
    required: true,
    trim: true
  },
  speciality: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Speciality',
    required: true
  },
  department: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Department',
    required: true
  },
  phone: {
    type: String,
    required: true,
    trim: true
  },
  paymentAmount: {
    type: Number,
    required: true,
    min: 0
  },
  paymentDate: {
    type: Date,
    required: true
  },
  status: {
    type: Boolean,
    default: false // false = ödənilməyib, true = ödənilib
  },
  group: { // Yeni sahə
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Group', // Group modelinə istinad
    default: null
  }
}, {
  timestamps: true
});

const Student = mongoose.model('Student', studentSchema);

export default Student;