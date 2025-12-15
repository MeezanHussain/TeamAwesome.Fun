const express = require("express");
const router = express.Router();
const collaborationController = require("../controllers/collaborationController");
const auth = require("../middleware/auth");

// All routes require authentication
router.use(auth);

// Join a project
router.post("/projects/:projectId/join", collaborationController.joinProject);

// Leave a project
router.post("/projects/:projectId/leave", collaborationController.leaveProject);

// Get project collaborators
router.get("/projects/:projectId/collaborators", collaborationController.getProjectCollaborators);

// Check membership status for current user
router.get("/projects/:projectId/membership-status", collaborationController.checkMembershipStatus);

// Update collaboration status (owner only)
router.put("/projects/:projectId/collaboration-status", collaborationController.updateCollaborationStatus);

// Remove collaborator (owner only)
router.delete("/projects/:projectId/collaborators/:collaboratorId", collaborationController.removeCollaborator);

// Send invitation to a user (owner only)
router.post("/projects/:projectId/invite", collaborationController.sendInvitation);

// Search users for invitation
router.get("/search-users", collaborationController.searchUsers);

// Get user's pending invitations
router.get("/invitations", auth, collaborationController.getPendingInvitations);

// Accept invitation
router.post("/invitations/:invitationId/accept", auth, collaborationController.acceptInvitation);

// Reject invitation
router.post("/invitations/:invitationId/reject", auth, collaborationController.rejectInvitation);

// Get pending invitations for a specific project (owner only)
router.get("/projects/:projectId/pending-invitations", auth, collaborationController.getProjectPendingInvitations);

// Get user's collaboration projects
router.get("/projects", auth, collaborationController.getCollaborationProjects);

module.exports = router;
