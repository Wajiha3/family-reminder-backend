
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Users API
const usersRoutes = require('./routes/users');
app.use('/api/users', usersRoutes);

// Account API
const accountRoutes = require('./routes/account');
app.use('/api/account', accountRoutes);
// Notifications API
const notificationRoutes = require('./routes/notifications');
app.use('/api/notifications', notificationRoutes);
// Profile API
const profileRoutes = require('./routes/profile');
app.use('/api/profile', profileRoutes);
app.use('/uploads', express.static(require('path').join(__dirname, 'uploads')));
// Invite API
const inviteRoutes = require('./routes/invite');
app.use('/api/invite', inviteRoutes);

// Categories API
const categoryRoutes = require('./routes/categories');
app.use('/api/categories', categoryRoutes);

// Auth API
const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);

// Reminders API
const reminderRoutes = require('./routes/reminders');
app.use('/api/reminders', reminderRoutes);

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => app.listen(5000, () => console.log('Server started on port 5000')))
  .catch(err => console.error(err));

  