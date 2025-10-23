// routes/supervisorRoutes.js
const express = require('express');
const router = express.Router();
const {
  getRequests,
  getRequestById,
  resolveRequest,
  unresolveRequest,
  getDashboardStats
} = require('../controllers/supervisorController');

// Get all help requests (with optional filtering)
router.get('/requests', getRequests);

// Get single request by ID
router.get('/requests/:id', getRequestById);

// Resolve a request
router.post('/requests/:id/resolve', resolveRequest);

// Mark as unresolved
router.post('/requests/:id/unresolve', unresolveRequest);

// Supervisor dashboard stats
router.get('/dashboard', getDashboardStats);

module.exports = router;
