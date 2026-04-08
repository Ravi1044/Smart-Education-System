const express = require('express');
const { auth, adminAuth } = require('../middleware/auth');
const {
  getCampusCarnivalEvents,
  createCampusCarnivalEvent,
  updateCampusCarnivalEvent,
  deleteCampusCarnivalEvent,
  summarizeCampusCarnivalEvent
} = require('../controllers/campusCarnivalController');

const router = express.Router();

router.get('/', auth, getCampusCarnivalEvents);
router.post('/', adminAuth, createCampusCarnivalEvent);
router.put('/:id', adminAuth, updateCampusCarnivalEvent);
router.delete('/:id', adminAuth, deleteCampusCarnivalEvent);
router.post('/:id/summary', adminAuth, summarizeCampusCarnivalEvent);

module.exports = router;
