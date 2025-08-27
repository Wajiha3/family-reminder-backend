const Notification = require('../models/Notification');

const User = require('../models/User');
const nodemailer = require('nodemailer');

exports.getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ user: req.query.userId }).sort({ createdAt: -1 });
    res.json(notifications);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

exports.createNotification = async (req, res) => {
  try {
    const { user, message, type } = req.body;
    const notification = new Notification({ user, message, type });
    await notification.save();

    // Send email notification if user has email
    const userDoc = await User.findById(user);
    if (userDoc && userDoc.email) {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: process.env.SMTP_PORT,
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });
      await transporter.sendMail({
        to: userDoc.email,
        subject: 'Family App Notification',
        text: message,
        html: `<p>${message}</p>`
      });
    }

    res.status(201).json(notification);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

exports.markAllRead = async (req, res) => {
  try {
    await Notification.updateMany({ user: req.body.userId }, { read: true });
    res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
