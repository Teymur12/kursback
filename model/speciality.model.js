// model/speciality.model.js
import mongoose from 'mongoose';

const specialitySchema = new mongoose.Schema({
  specialityName: {
    type: String,
    required: true,
    trim: true
  }
}, {
  timestamps: true
});

const Speciality = mongoose.model('Speciality', specialitySchema);

export default Speciality;