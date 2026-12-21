import mongoose from 'mongoose';

const commentSchema = new mongoose.Schema({
  issue: { type: mongoose.Schema.Types.ObjectId, ref: 'Issue', required: true, index: true },
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  body: { type: String, required: true, trim: true, minlength: 1, maxlength: 800 },
  visibility: { type: String, enum: ['public', 'internal'], default: 'public', required: true },
}, { timestamps: true });

export const Comment = mongoose.models.Comment ?? mongoose.model('Comment', commentSchema);
