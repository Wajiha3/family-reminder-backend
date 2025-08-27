const express = require('express');
const router = express.Router();
const reminderController = require('../controllers/reminderController');

// Example middleware for authentication (optional)
// const auth = require('../middleware/auth');

// router.use(auth);


router.get('/', reminderController.getReminders);
router.get('/weekly-insights', reminderController.getWeeklyFamilyInsights);
router.post('/', reminderController.createReminder);
router.post('/:id/complete', reminderController.completeReminder);

module.exports = router;