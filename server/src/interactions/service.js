import { ActivityLog } from '../models/ActivityLog.js';
import { Comment } from '../models/Comment.js';
import { Issue } from '../models/Issue.js';
import { IssueVote } from '../models/IssueVote.js';
import { appendActivity, withOptionalTransaction } from './activityService.js';

async function activeIssue(issueId, session) {
  const query = Issue.exists({ _id: issueId, isDeleted: false });
  if (session) query.session(session);
  return query;
}

async function voteState(issueId, userId, session) {
  const countQuery = IssueVote.countDocuments({ issue: issueId });
  const votedQuery = IssueVote.exists({ issue: issueId, user: userId });
  if (session) { countQuery.session(session); votedQuery.session(session); }
  const [count, voted] = await Promise.all([countQuery, votedQuery]);
  return { count, voted: Boolean(voted) };
}

export async function getVoteState(issueId, userId) {
  if (!(await activeIssue(issueId))) return null;
  return voteState(issueId, userId);
}

export async function toggleVote(issueId, userId) {
  try {
    return await withOptionalTransaction(async session => {
      if (!(await activeIssue(issueId, session))) return { kind: 'missing' };
      const filter = { issue: issueId, user: userId };
      const removed = await IssueVote.findOneAndDelete(filter, session ? { session } : undefined);
      if (removed) {
        try {
          await appendActivity({ issue: issueId, actor: userId, action: 'vote_removed', message: 'Vote removed' }, session);
        } catch (error) {
          if (!session) await IssueVote.create({ issue: issueId, user: userId, createdAt: removed.createdAt });
          throw error;
        }
        return { kind: 'toggled', action: 'vote_removed', ...await voteState(issueId, userId, session) };
      }
      try {
        if (session) await IssueVote.create([{ issue: issueId, user: userId }], { session });
        else await IssueVote.create({ issue: issueId, user: userId });
      } catch (error) {
        if (error.code === 11000) throw error;
        throw error;
      }
      try {
        await appendActivity({ issue: issueId, actor: userId, action: 'voted', message: 'Issue received a vote' }, session);
      } catch (error) {
        if (!session) await IssueVote.deleteOne({ issue: issueId, user: userId });
        throw error;
      }
      return { kind: 'toggled', action: 'voted', ...await voteState(issueId, userId, session) };
    });
  } catch (error) {
    if (error.code !== 11000) throw error;
    const state = await getVoteState(issueId, userId);
    return state ? { kind: 'race', ...state } : { kind: 'missing' };
  }
}

export async function listComments(issueId, { page, limit }) {
  if (!(await activeIssue(issueId))) return null;
  const filter = { issue: issueId, visibility: 'public' };
  const [comments, total] = await Promise.all([
    Comment.find(filter).sort({ createdAt: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).populate('author', 'name').lean(),
    Comment.countDocuments(filter),
  ]);
  return { comments, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}

export async function createComment(issueId, authorId, body) {
  return withOptionalTransaction(async session => {
    if (!(await activeIssue(issueId, session))) return null;
    const comment = new Comment({ issue: issueId, author: authorId, body, visibility: 'public' });
    await comment.save(session ? { session } : undefined);
    try {
      await appendActivity({ issue: issueId, actor: authorId, action: 'commented', message: 'Comment added' }, session);
    } catch (error) {
      if (!session) await Comment.deleteOne({ _id: comment._id });
      throw error;
    }
    const query = Comment.findById(comment.id).populate('author', 'name').lean();
    if (session) query.session(session);
    return query;
  });
}

export async function deleteComment(commentId, user) {
  const comment = await Comment.findById(commentId);
  if (!comment) return 'missing';
  if (String(comment.author) !== String(user._id) && user.role !== 'admin') return 'forbidden';
  await Comment.deleteOne({ _id: commentId });
  return 'deleted';
}

export async function listActivity(issueId, { page, limit }) {
  if (!(await activeIssue(issueId))) return null;
  const filter = { issue: issueId };
  const [activities, total] = await Promise.all([
    ActivityLog.find(filter).sort({ createdAt: 1, _id: 1 }).skip((page - 1) * limit).limit(limit).populate('actor', 'name').lean(),
    ActivityLog.countDocuments(filter),
  ]);
  return { activities, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
}
