import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    to: { type: 'ObjectId', ref: 'User', required: true, index: true },
    from: { type: 'ObjectId', ref: 'User', required: true, index: true },
    type: { type: String, default: 'friend_request' },
    relatedId: { type: 'ObjectId' },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'dismissed'],
      default: 'pending',
    },
    readAt: { type: Date },
  },
  { timestamps: true }
);

export default mongoose.model('Notification', notificationSchema);
