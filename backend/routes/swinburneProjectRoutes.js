const express = require('express');
const router = express.Router();

// Import controllers
const swinburneProjectController = require('../controllers/swinburneProjectController');

// Import middleware
const auth = require('../middleware/auth');
const projectUpload = require('../middleware/projectUpload');

// Swinburne Project Routes
router.post('/create', auth, projectUpload.uploadProjectImages, swinburneProjectController.createSwinburneProject);
router.get('/my-projects', auth, swinburneProjectController.getUserSwinburneProjects);
router.get('/team-finder', swinburneProjectController.getSwinburneTeamFinder);
router.get('/units', swinburneProjectController.getSwinburneUnits);
router.get('/:projectId', auth, swinburneProjectController.getSwinburneProject);
router.put('/:projectId', auth, swinburneProjectController.updateSwinburneProject);
router.delete('/:projectId', auth, swinburneProjectController.deleteSwinburneProject);

// Collaboration Routes (moved to separate collaboration routes file)
// These routes are now handled by /api/collaboration/*

// Milestone Routes (temporarily disabled for basic functionality)
// TODO: Re-enable milestone routes when needed

module.exports = router;