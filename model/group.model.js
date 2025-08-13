// model/group.model.js
import mongoose from 'mongoose';

const groupSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    unique: true
  },
  groupCode: {
    type: String,
    required: true,
    trim: true,
    unique: true,
    uppercase: true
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
  students: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student'
    }
  ],
  teachers: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Teacher'
    }
  ],
  maxStudents: {
    type: Number,
    default: 30,
    min: 1
  },
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    enum: ['active', 'completed', 'suspended'],
    default: 'active'
  },
  description: {
    type: String,
    trim: true,
    maxlength: 500
  }
}, {
  timestamps: true
});


groupSchema.pre('findOneAndDelete', async function() {
  const groupId = this.getQuery()['_id'];
  
  await mongoose.model('Student').updateMany(
    { group: groupId },
    { $unset: { group: 1 } }
  );
  

  await mongoose.model('Teacher').updateMany(
    { groups: groupId },
    { $pull: { groups: groupId } }
  );
});

// Virtual: Qrupdakı tələbə sayı
groupSchema.virtual('studentCount').get(function() {
  return this.students ? this.students.length : 0;
});

// Virtual: Boş yer sayı
groupSchema.virtual('availableSpots').get(function() {
  const currentStudents = this.students ? this.students.length : 0;
  return this.maxStudents - currentStudents;
});

// Virtual: Qrup tam dolubmu
groupSchema.virtual('isFull').get(function() {
  return this.availableSpots <= 0;
});

// JSON-a çeviriləndə virtual sahələri də daxil et
groupSchema.set('toJSON', { virtuals: true });
groupSchema.set('toObject', { virtuals: true });

const Group = mongoose.model('Group', groupSchema);

export default Group;