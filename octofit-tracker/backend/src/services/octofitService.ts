import mongoose from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function asRecord(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw httpError(400, 'Request body must be an object');
  }
  return input as Record<string, unknown>;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  const body = asRecord(input);
  const { userId, teamId, type, minutes } = body;

  if (typeof userId !== 'string' || typeof teamId !== 'string') {
    throw httpError(400, 'userId and teamId are required');
  }
  if (!mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(teamId)) {
    throw httpError(400, 'userId and teamId must be valid IDs');
  }
  if (typeof type !== 'string' || !type.trim()) {
    throw httpError(400, 'type is required');
  }
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 1) {
    throw httpError(400, 'minutes must be a positive number');
  }

  const [user, team] = await Promise.all([
    User.findById(userId),
    Team.findById(teamId),
  ]);
  if (!user) throw httpError(404, 'User not found');
  if (!team) throw httpError(404, 'Team not found');

  return Activity.create({
    user: user._id,
    team: team._id,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  const body = asRecord(input);
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const mascot = typeof body.mascot === 'string' ? body.mascot.trim() : '';
  if (!name) throw httpError(400, 'Team name is required');

  const members = Array.isArray(body.members)
    ? body.members.filter((member): member is string => typeof member === 'string' && mongoose.isValidObjectId(member))
    : [];

  return Team.create({ name, mascot, members });
}

export async function getLeaderboard() {
  const teams = await Team.find().lean();
  const activities = await Activity.find().lean();
  const totals = new Map<string, number>();

  for (const activity of activities) {
    const teamId = activity.team.toString();
    totals.set(teamId, (totals.get(teamId) ?? 0) + activity.points);
  }

  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: totals.get(team._id.toString()) ?? 0,
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints || a.teamName.localeCompare(b.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) throw httpError(404, 'User not found');

  const recentActivity = await Activity.findOne({ user: user._id })
    .sort({ occurredAt: -1 })
    .lean();

  const activityFocus = recentActivity?.type === 'strength'
    ? 'strength'
    : recentActivity?.type === 'run' || recentActivity?.type === 'walk' || recentActivity?.type === 'cycle'
      ? 'endurance'
      : undefined;
  const focus = activityFocus ?? user.fitnessGoal;
  const workouts = await Workout.find().lean();
  const matching = workouts.find((workout) => workout.focus === focus);
  const selected = matching ?? workouts.find((workout) => workout.focus === user.fitnessGoal) ?? workouts[0];

  if (!selected) return [];

  const reason = recentActivity
    ? `Recommended for your recent ${recentActivity.type} activity and ${focus} focus.`
    : `Recommended to support your ${focus} fitness goal.`;
  return [{ ...selected, reason }];
}

export { User };
