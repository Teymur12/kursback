// model/room.model.js
import mongoose from 'mongoose';

const roomSchema = new mongoose.Schema({
  roomName: {
    type: String,
    required: true,
    trim: true
  }
}, {
  timestamps: true
});

const Room = mongoose.model('Room', roomSchema);

export default Room;