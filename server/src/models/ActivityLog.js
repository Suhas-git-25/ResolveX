import mongoose from 'mongoose';

export const ACTIVITY_ACTIONS = ['created', 'updated', 'voted', 'vote_removed', 'commented', 'status_changed', 'priority_changed', 'assigned', 'deleted'];

const activityLogSchema = new mongoose.Schema({
  issue: { type: mongoose.Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  action: { type: String, enum: ACTIVITY_ACTIONS, required: true },
  message: { type: String, required: true, trim: true, maxlength: 300 },
  changes: { type: mongoose.Schema.Types.Mixed, default: null },
  createdAt: { type: Date, default: Date.now },
}, { versionKey: false, timestamps: false });

activityLogSchema.index({ issue: 1, createdAt: 1, _id: 1 });

export const ActivityLog = mongoose.models.ActivityLog ?? mongoose.model('ActivityLog', activityLogSchema);
