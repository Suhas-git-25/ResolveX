import bcrypt from 'bcryptjs';
import { pathToFileURL } from 'node:url';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { env } from '../src/config/env.js';
import { User } from '../src/models/User.js';
import { Issue } from '../src/models/Issue.js';
import { Comment } from '../src/models/Comment.js';
import { IssueVote } from '../src/models/IssueVote.js';
import { ActivityLog } from '../src/models/ActivityLog.js';

async function ensureUser({ name, email, password, role }) {
  const normalized = email.toLowerCase();
  const existing = await User.findOne({ email: normalized });
  if (existing) return { user: existing, created: false };
  const user = await User.create({
    name,
    email: normalized,
    passwordHash: await bcrypt.hash(password, 12),
    role,
  });
  return { user, created: true };
}

export async function seedDemo() {
  const adminEmail = env.adminEmail || 'admin@resolvex.demo';
  const adminPassword = env.adminPassword || 'AdminDemo123!';

  const [{ user: admin }, { user: maya }, { user: arjun }] = await Promise.all([
    ensureUser({ name: 'ResolveX Admin', email: adminEmail, password: adminPassword, role: 'admin' }),
    ensureUser({ name: 'Maya Patel', email: 'maya@resolvex.demo', password: 'UserDemo123!', role: 'user' }),
    ensureUser({ name: 'Arjun Nair', email: 'arjun@resolvex.demo', password: 'UserDemo123!', role: 'user' }),
  ]);

  const now = Date.now();
  const daysAgo = days => new Date(now - days * 24 * 60 * 60 * 1000);

  const demoIssues = [
    {
      title: 'Wi-Fi dropping repeatedly on Library 2nd floor',
      description: 'Students and residents have lost wireless connectivity several times per hour in the east reading wing since Tuesday morning.',
      category: 'network',
      location: 'Central Library, 2nd Floor',
      status: 'in_progress',
      priority: 'high',
      reporter: maya._id,
      assignedTo: admin._id,
      department: 'IT Support',
      createdAt: daysAgo(6),
      comments: [
        { author: arjun._id, body: 'Happened to me twice during a video call yesterday afternoon.' },
        { author: admin._id, body: 'Access point diagnostics started. Replacing the faulty PoE switch port today.' },
      ],
      voters: [maya._id, arjun._id, admin._id],
      activities: [
        { actor: maya._id, action: 'created', message: 'Issue reported', createdAt: daysAgo(6) },
        { actor: admin._id, action: 'status_changed', message: 'Status changed from open to under review', changes: { status: { from: 'open', to: 'under_review' } }, createdAt: daysAgo(5) },
        { actor: admin._id, action: 'priority_changed', message: 'Priority changed from medium to high', changes: { priority: { from: 'medium', to: 'high' } }, createdAt: daysAgo(5) },
        { actor: admin._id, action: 'assigned', message: 'Assigned to ResolveX Admin. Department set to IT Support', changes: { assignee: { from: 'Unassigned', to: 'ResolveX Admin' }, department: { from: 'Unassigned', to: 'IT Support' } }, createdAt: daysAgo(4) },
        { actor: admin._id, action: 'status_changed', message: 'Status changed from under review to in progress', changes: { status: { from: 'under_review', to: 'in_progress' } }, createdAt: daysAgo(3) },
      ],
    },
    {
      title: 'Broken streetlights along Riverside Park walkway',
      description: 'Three consecutive lamp posts near the south bridge are completely dark after 6:30 PM, creating poor visibility for pedestrians.',
      category: 'safety',
      location: 'Riverside Park South Path',
      status: 'open',
      priority: 'urgent',
      reporter: arjun._id,
      assignedTo: null,
      department: 'Electrical',
      createdAt: daysAgo(1),
      comments: [
        { author: maya._id, body: 'Very dark near the steps—please prioritize this before the weekend.' },
      ],
      voters: [arjun._id, maya._id],
      activities: [
        { actor: arjun._id, action: 'created', message: 'Issue reported', createdAt: daysAgo(1) },
        { actor: admin._id, action: 'priority_changed', message: 'Priority changed from medium to urgent', changes: { priority: { from: 'medium', to: 'urgent' } }, createdAt: daysAgo(0.5) },
      ],
    },
    {
      title: 'Deep pothole forming near Oak Street crosswalk',
      description: 'Rainwater has widened a pothole right beside the bus stop crosswalk. Cyclists and cars are swerving into the opposite lane to avoid it.',
      category: 'infrastructure',
      location: 'Oak Street Bus Stop',
      status: 'under_review',
      priority: 'high',
      reporter: maya._id,
      assignedTo: admin._id,
      department: 'Public Works',
      createdAt: daysAgo(4),
      comments: [
        { author: admin._id, body: 'Site inspection scheduled with Public Works crew for tomorrow morning.' },
      ],
      voters: [maya._id, arjun._id],
      activities: [
        { actor: maya._id, action: 'created', message: 'Issue reported', createdAt: daysAgo(4) },
        { actor: admin._id, action: 'status_changed', message: 'Status changed from open to under review', changes: { status: { from: 'open', to: 'under_review' } }, createdAt: daysAgo(3) },
        { actor: admin._id, action: 'assigned', message: 'Assigned to ResolveX Admin. Department set to Public Works', changes: { assignee: { from: 'Unassigned', to: 'ResolveX Admin' }, department: { from: 'Unassigned', to: 'Public Works' } }, createdAt: daysAgo(3) },
      ],
    },
    {
      title: 'Overflowing recycling bins at Market Square',
      description: 'All three recycling bins on the north corner have been overflowing since Friday evening and loose cartons are blowing onto the sidewalk.',
      category: 'cleanliness',
      location: 'Market Square North Corner',
      status: 'resolved',
      priority: 'medium',
      reporter: arjun._id,
      assignedTo: admin._id,
      department: 'Sanitation',
      createdAt: daysAgo(10),
      resolvedAt: daysAgo(7),
      comments: [
        { author: admin._id, body: 'Bins were emptied and an extra mid-week pickup has been added.' },
      ],
      voters: [arjun._id, maya._id, admin._id],
      activities: [
        { actor: arjun._id, action: 'created', message: 'Issue reported', createdAt: daysAgo(10) },
        { actor: admin._id, action: 'status_changed', message: 'Status changed from open to under review', changes: { status: { from: 'open', to: 'under_review' } }, createdAt: daysAgo(9) },
        { actor: admin._id, action: 'status_changed', message: 'Status changed from under review to in progress', changes: { status: { from: 'under_review', to: 'in_progress' } }, createdAt: daysAgo(8) },
        { actor: admin._id, action: 'status_changed', message: 'Status changed from in progress to resolved', changes: { status: { from: 'in_progress', to: 'resolved' } }, createdAt: daysAgo(7) },
      ],
    },
    {
      title: 'Leaking pipe inside Block B ground restroom',
      description: 'Steady water drip beneath the left sink valve has created a wet puddle across the tiled walkway and wastes water continuously.',
      category: 'water',
      location: 'Block B Ground Floor Restroom',
      status: 'in_progress',
      priority: 'medium',
      reporter: maya._id,
      assignedTo: null,
      department: 'Facilities',
      createdAt: daysAgo(3),
      comments: [],
      voters: [maya._id],
      activities: [
        { actor: maya._id, action: 'created', message: 'Issue reported', createdAt: daysAgo(3) },
        { actor: admin._id, action: 'status_changed', message: 'Status changed from open to under review', changes: { status: { from: 'open', to: 'under_review' } }, createdAt: daysAgo(2) },
        { actor: admin._id, action: 'status_changed', message: 'Status changed from under review to in progress', changes: { status: { from: 'under_review', to: 'in_progress' } }, createdAt: daysAgo(1) },
      ],
    },
    {
      title: 'Flickering corridor lights in Engineering Wing',
      description: 'Overhead fluorescent tubes near room 304 flicker continuously throughout the day and make studying uncomfortable.',
      category: 'electrical',
      location: 'Engineering Wing, 3rd Floor',
      status: 'resolved',
      priority: 'low',
      reporter: arjun._id,
      assignedTo: admin._id,
      department: 'Electrical',
      createdAt: daysAgo(14),
      resolvedAt: daysAgo(11),
      comments: [
        { author: arjun._id, body: 'Thank you, much brighter and steady now!' },
      ],
      voters: [arjun._id],
      activities: [
        { actor: arjun._id, action: 'created', message: 'Issue reported', createdAt: daysAgo(14) },
        { actor: admin._id, action: 'status_changed', message: 'Status changed from open to under review', changes: { status: { from: 'open', to: 'under_review' } }, createdAt: daysAgo(13) },
        { actor: admin._id, action: 'status_changed', message: 'Status changed from under review to in progress', changes: { status: { from: 'under_review', to: 'in_progress' } }, createdAt: daysAgo(12) },
        { actor: admin._id, action: 'status_changed', message: 'Status changed from in progress to resolved', changes: { status: { from: 'in_progress', to: 'resolved' } }, createdAt: daysAgo(11) },
      ],
    },
    {
      title: 'Request to repaint faded visitor parking markings',
      description: 'Parking bay lines in the west visitor lot are worn down and drivers occasionally park too close to the exit lane.',
      category: 'other',
      location: 'West Visitor Parking Lot',
      status: 'open',
      priority: 'low',
      reporter: arjun._id,
      assignedTo: null,
      department: null,
      createdAt: daysAgo(2),
      comments: [],
      voters: [],
      activities: [
        { actor: arjun._id, action: 'created', message: 'Issue reported', createdAt: daysAgo(2) },
      ],
    },
    {
      title: 'Replace cafeteria menu board color theme',
      description: 'Suggesting changing the digital display board in the cafeteria from green to blue for aesthetic preference.',
      category: 'other',
      location: 'Main Cafeteria',
      status: 'rejected',
      priority: 'low',
      reporter: maya._id,
      assignedTo: null,
      department: 'Communications',
      createdAt: daysAgo(8),
      comments: [
        { author: admin._id, body: 'Closed as out of scope for maintenance reporting; current theme meets contrast standards.' },
      ],
      voters: [],
      activities: [
        { actor: maya._id, action: 'created', message: 'Issue reported', createdAt: daysAgo(8) },
        { actor: admin._id, action: 'status_changed', message: 'Status changed from open to rejected', changes: { status: { from: 'open', to: 'rejected' } }, createdAt: daysAgo(7) },
      ],
    },
  ];

  let createdIssues = 0;
  for (const item of demoIssues) {
    const exists = await Issue.exists({ title: item.title, isDeleted: false });
    if (exists) continue;

    const issue = await Issue.create({
      title: item.title,
      description: item.description,
      category: item.category,
      location: item.location,
      status: item.status,
      priority: item.priority,
      reporter: item.reporter,
      assignedTo: item.assignedTo,
      department: item.department,
      resolvedAt: item.resolvedAt ?? null,
      createdAt: item.createdAt,
      updatedAt: item.resolvedAt ?? item.createdAt,
    });

    for (const userId of item.voters) {
      await IssueVote.updateOne(
        { issue: issue._id, user: userId },
        { $setOnInsert: { issue: issue._id, user: userId } },
        { upsert: true },
      );
    }

    for (const comment of item.comments) {
      await Comment.create({
        issue: issue._id,
        author: comment.author,
        body: comment.body,
        visibility: 'public',
      });
    }

    for (const entry of item.activities) {
      await ActivityLog.create({
        issue: issue._id,
        actor: entry.actor,
        action: entry.action,
        message: entry.message,
        changes: entry.changes ?? null,
        createdAt: entry.createdAt,
      });
    }
    createdIssues += 1;
  }

  return {
    createdIssues,
    adminEmail,
    adminPasswordNote: env.adminPassword ? '(from server/.env ADMIN_PASSWORD)' : adminPassword,
    userAccounts: ['maya@resolvex.demo / UserDemo123!', 'arjun@resolvex.demo / UserDemo123!'],
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await connectDatabase();
  try {
    const summary = await seedDemo();
    console.log('Demo seed complete:', summary);
  } finally {
    await disconnectDatabase();
  }
}
