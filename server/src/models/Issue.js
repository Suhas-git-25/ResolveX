import mongoose from 'mongoose';

export const ISSUE_CATEGORIES = ['infrastructure', 'network', 'cleanliness', 'electrical', 'water', 'safety', 'other'];
export const ISSUE_STATUSES = ['open', 'under_review', 'in_progress', 'resolved', 'rejected'];
export const ISSUE_PRIORITIES = ['low', 'medium', 'high', 'urgent'];

const issueSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 8, maxlength: 120 },
  description: { type: String, required: true, trim: true, minlength: 20, maxlength: 2000 },
  category: { type: String, required: true, enum: ISSUE_CATEGORIES },
  location: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
  status: { type: String, enum: ISSUE_STATUSES, default: 'open', required: true },
  priority: { type: String, enum: ISSUE_PRIORITIES, default: 'medium', required: true },
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  department: { type: String, trim: true, maxlength: 100, default: null },
  resolvedAt: { type: Date, default: null },
  isDeleted: { type: Boolean, default: false, required: true },
  deletedAt: { type: Date, default: null },
}, { timestamps: true });

issueSchema.index({ createdAt: -1 });
issueSchema.index({ status: 1, priority: 1, createdAt: -1 });
issueSchema.index({ category: 1, status: 1 });
issueSchema.index({ resolvedAt: -1 });
issueSchema.index({ assignedTo: 1 });

export const Issue = mongoose.models.Issue ?? mongoose.model('Issue', issueSchema);
