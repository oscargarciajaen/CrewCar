import mongoose from 'mongoose';

const friendshipSchema = new mongoose.Schema(
  {
    user1: { type: 'ObjectId', ref: 'User', required: true, index: true },
    user2: { type: 'ObjectId', ref: 'User', required: true, index: true },
    status: {
      type: String,
      enum: ['pending', 'accepted'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

export default mongoose.model('Friendship', friendshipSchema);
