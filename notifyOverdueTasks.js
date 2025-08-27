const mongoose = require('mongoose');
const Reminder = require('./models/Reminder');
const User = require('./models/User');
const Notification = require('./models/Notification');
require('dotenv').config();

// Connect to MongoDB if not already connected
if (mongoose.connection.readyState === 0) {
  mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
}

async function notifyOverdueTasks() {
  const now = new Date();
  // Find all overdue, incomplete reminders
  const overdueReminders = await Reminder.find({ completed: false, dueDate: { $lt: now } });
  for (const reminder of overdueReminders) {
    const user = await User.findById(reminder.user);
    if (!user) continue;
    // Find heads of the same family
    const heads = await User.find({ role: 'head', familyId: user.familyId });
    for (const head of heads) {
      // Check if notification already sent for this reminder
      const alreadyNotified = await Notification.findOne({ user: head._id, type: 'task-overdue', 'meta.reminderId': reminder._id });
      if (!alreadyNotified) {
        await Notification.create({
          user: head._id,
          message: `Task "${reminder.text}" assigned to ${user.name} is overdue!`,
          type: 'task-overdue',
          meta: { reminderId: reminder._id, memberId: user._id }
        });
      }
    }
  }
}

notifyOverdueTasks().then(() => {
  console.log('Overdue task notifications sent.');
  process.exit(0);
}).catch(err => {
  console.error(err);
  process.exit(1);
});
