const express = require('express');
const { searchSchedules } = require('../controllers/scheduleController');

const router = express.Router();

router.get('/', searchSchedules);

module.exports = router;
