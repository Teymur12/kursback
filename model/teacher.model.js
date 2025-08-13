// model/teacher.model.js
import mongoose from 'mongoose';
import Speciality from './speciality.model.js';

const teacherSchema = new mongoose.Schema({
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
  phone: {
    type: String,
    required: true,
    trim: true
  },
  speciality: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Speciality',
    required: true
  },
  groups: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group' 
    }
  ]
}, {
  timestamps: true
});

const Teacher = mongoose.model('Teacher', teacherSchema);

export default Teacher;