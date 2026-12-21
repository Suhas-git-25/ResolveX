import { commentSchema, interactionIdSchema, interactionPageSchema } from '../interactions/schemas.js';
import { createComment, deleteComment, getVoteState, listActivity, listComments, toggleVote } from '../interactions/service.js';

function parse(schema, value) {
  const parsed = schema.safeParse(value);
  if (!parsed.success) throw Object.assign(new Error(parsed.error.issues[0]?.message || 'Request validation failed'), { statusCode: 400 });
  return parsed.data;
}

function notFound(message) {
  return Object.assign(new Error(message), { statusCode: 404 });
}

export async function getVotesController(request, response) {
  const issueId = parse(interactionIdSchema, request.params.id);
  const state = await getVoteState(issueId, request.user._id);
  if (!state) throw notFound('Issue not found');
  response.json({ success: true, data: state });
}

export async function toggleVoteController(request, response) {
  const issueId = parse(interactionIdSchema, request.params.id);
  const result = await toggleVote(issueId, request.user._id);
  if (result.kind === 'missing') throw notFound('Issue not found');
  response.json({ success: true, data: { count: result.count, voted: result.voted } });
}

export async function listCommentsController(request, response) {
  const issueId = parse(interactionIdSchema, request.params.id);
  const result = await listComments(issueId, parse(interactionPageSchema, request.query));
  if (!result) throw notFound('Issue not found');
  response.json({ success: true, data: result });
}

export async function createCommentController(request, response) {
  const issueId = parse(interactionIdSchema, request.params.id);
  const { body } = parse(commentSchema, request.body);
  const comment = await createComment(issueId, request.user._id, body);
  if (!comment) throw notFound('Issue not found');
  response.status(201).json({ success: true, message: 'Comment added', data: { comment } });
}

export async function deleteCommentController(request, response) {
  const commentId = parse(interactionIdSchema, request.params.commentId);
  const result = await deleteComment(commentId, request.user);
  if (result === 'missing') throw notFound('Comment not found');
  if (result === 'forbidden') throw Object.assign(new Error('You are not allowed to delete this comment'), { statusCode: 403 });
  response.json({ success: true, message: 'Comment deleted' });
}

export async function listActivityController(request, response) {
  const issueId = parse(interactionIdSchema, request.params.id);
  const result = await listActivity(issueId, parse(interactionPageSchema, request.query));
  if (!result) throw notFound('Issue not found');
  response.json({ success: true, data: result });
}
