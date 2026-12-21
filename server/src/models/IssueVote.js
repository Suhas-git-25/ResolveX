import mongoose from 'mongoose';

const issueVoteSchema = new mongoose.Schema({
  issue: { type: mongoose.Schema.Types.ObjectId, ref: 'Issue', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now },
}, { versionKey: false });

issueVoteSchema.index({ issue: 1, user: 1 }, { unique: true });

export const IssueVote = mongoose.models.IssueVote ?? mongoose.model('IssueVote', issueVoteSchema);
