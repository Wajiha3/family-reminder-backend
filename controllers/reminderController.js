// Get weekly family insights (tasks completed and points per member)
exports.getWeeklyFamilyInsights = async (req, res) => {
  try {
    const User = require('../models/User');
    const Reminder = require('../models/Reminder');
    const familyId = req.query.familyId;
    if (!familyId) return res.status(400).json({ error: 'familyId required' });

    // Get all members of the family
    const members = await User.find({ familyId });

    // Get the first and last day of this week (Monday-Sunday)
    const now = new Date();
    const first = new Date(now.setDate(now.getDate() - now.getDay() + 1));
    first.setHours(0,0,0,0);
    const last = new Date(first);
    last.setDate(first.getDate() + 6);
    last.setHours(23,59,59,999);

    // Get all reminders completed this week for this family
    const reminders = await Reminder.find({
      user: { $in: members.map(m => m._id) },
      completed: true,
      updatedAt: { $gte: first, $lte: last }
    });

    // Calculate stats per member
    const insights = members.map(m => {
      const done = reminders.filter(r => r.user.toString() === m._id.toString());
      // 1 point per completed task
      return {
        id: m._id,
        name: m.name,
        email: m.email,
        completed: done.length,
        points: done.length
      };
    });
    res.json({ members: insights });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
// Mark a reminder as completed
exports.completeReminder = async (req, res) => {
  try {
    const ReminderModel = require('../models/Reminder');
    const Notification = require('../models/Notification');
    const User = require('../models/User');
    const reminder = await ReminderModel.findById(req.params.id);
    if (!reminder) return res.status(404).json({ error: 'Reminder not found' });
    reminder.completed = true;
    await reminder.save();

    // Notify only heads of the relevant family
    const user = await User.findById(reminder.user);
    const heads = await User.find({ role: 'head', familyId: user.familyId });
    await Promise.all(heads.map(head => Notification.create({
      user: head._id,
      message: `Task "${reminder.text}" was completed by user ${reminder.user}`,
      type: 'task-completed'
    })));

    // Log activity for heads of the relevant family
    await Promise.all(heads.map(head => Notification.create({
      user: head._id,
      message: `Activity: Task "${reminder.text}" completed by user ${reminder.user}`,
      type: 'activity-log'
    })));

    res.json(reminder);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};
const Reminder = require('../models/Reminder');

// Get all reminders for a user
exports.getReminders = async (req, res) => {
  try {
    if (!req.user || !req.user.id) {
      // Not authenticated, return empty array
      return res.status(200).json([]);
    }
    const reminders = await Reminder.find({ user: req.user.id });
    res.json(reminders);
  } catch (err) {
    // Always return an array on error for frontend safety
    res.status(200).json([]);
  }
};

// Create a new reminder
exports.createReminder = async (req, res) => {
  try {
    const ReminderModel = require('../models/Reminder');
    const Notification = require('../models/Notification');
    const User = require('../models/User');
    const reminder = new ReminderModel({ ...req.body });
    await reminder.save();

    // Notify assigned member
    await Notification.create({
      user: reminder.user,
      message: `You have been assigned a new task: ${reminder.text}`,
      type: 'task-assigned'
    });

    // Log activity for heads of the relevant family
    const assignedUser = await User.findById(reminder.user);
    const heads = await User.find({ role: 'head', familyId: assignedUser.familyId });
    await Promise.all(heads.map(head => Notification.create({
      user: head._id,
      message: `Task "${reminder.text}" assigned to user ${reminder.user}`,
      type: 'activity-log'
    })));

    res.status(201).json(reminder);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};