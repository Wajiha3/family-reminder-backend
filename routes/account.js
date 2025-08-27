const express = require('express');
const router = express.Router();
const accountController = require('../controllers/accountController');

router.post('/change-password', accountController.changePassword);
router.post('/update', accountController.updateAccount);

module.exports = router;
