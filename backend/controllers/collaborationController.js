const db = require("../db/db");

const schema =
  process.env.NODE_ENV === "production"
    ? process.env.DB_SCHEMA
    : (process.env.DEV_SCHEMA || 'public');

// Join a project (request to join)
const joinProject = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const userId = req.user.id;

    // Check if project exists and is open for collaboration
    const projectQuery = `
      SELECT sp.id, sp.collaboration_status, sp.visibility, p.user_id as owner_id
      FROM ${schema}.swinburne_projects sp
      JOIN ${schema}.projects p ON sp.base_project_id = p.id
      WHERE sp.id = $1
    `;
    const projectResult = await db.query(projectQuery, [projectId]);

    if (projectResult.rows.length === 0) {
      const error = new Error("Project not found");
      error.status = 404;
      error.code = "PROJECT_NOT_FOUND";
      return next(error);
    }

    const project = projectResult.rows[0];

    // Check if user is the owner
    if (project.owner_id === userId) {
      const error = new Error("Cannot join your own project");
      error.status = 400;
      error.code = "CANNOT_JOIN_OWN_PROJECT";
      return next(error);
    }

    // Check if project is open for collaboration
    if (project.collaboration_status !== 'Open') {
      const error = new Error("Project is not open for collaboration");
      error.status = 400;
      error.code = "PROJECT_NOT_OPEN";
      return next(error);
    }

    // Check if user is already a collaborator
    const existingCollaboratorQuery = `
      SELECT id, status FROM ${schema}.project_collaborators
      WHERE project_id = $1 AND user_id = $2
    `;
    const existingResult = await db.query(existingCollaboratorQuery, [projectId, userId]);

    if (existingResult.rows.length > 0) {
      const collaborator = existingResult.rows[0];
      if (collaborator.status === 'Accepted') {
        const error = new Error("Already a member of this project");
        error.status = 400;
        error.code = "ALREADY_MEMBER";
        return next(error);
      } else if (collaborator.status === 'Pending') {
        const error = new Error("Join request already pending");
        error.status = 400;
        error.code = "REQUEST_PENDING";
        return next(error);
      } else {
        // If user has any other status (e.g., 'Rejected', 'Removed'), update to Accepted
        const updateQuery = `
          UPDATE ${schema}.project_collaborators 
          SET status = 'Accepted', role = 'Member'
          WHERE project_id = $1 AND user_id = $2
          RETURNING id
        `;
        const updateResult = await db.query(updateQuery, [projectId, userId]);
        
        return res.status(200).json({
          success: true,
          message: "Successfully rejoined the project",
          collaborator: {
            id: updateResult.rows[0].id,
            project_id: projectId,
            user_id: userId,
            role: 'Member',
            status: 'Accepted'
          }
        });
      }
    }

    // Add user as collaborator
    try {
      const insertQuery = `
        INSERT INTO ${schema}.project_collaborators (project_id, user_id, invited_by, role, status)
        VALUES ($1, $2, $2, 'Member', 'Accepted')
        RETURNING id
      `;

      const result = await db.query(insertQuery, [projectId, userId]);

      res.status(201).json({
        success: true,
        message: "Successfully joined the project",
        collaboration: {
          id: result.rows[0].id,
          projectId,
          userId,
          role: 'Member',
          status: 'Accepted'
        }
      });
    } catch (insertError) {
      // Handle duplicate key error gracefully
      if (insertError.code === '23505') {
        const error = new Error("Already a member of this project");
        error.status = 400;
        error.code = "ALREADY_MEMBER";
        return next(error);
      }
      throw insertError; // Re-throw if it's a different error
    }

  } catch (error) {
    next(error);
  }
};

// Leave a project
const leaveProject = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const userId = req.user.id;

    // Check if user is a collaborator
    const collaboratorQuery = `
      SELECT id, role FROM ${schema}.project_collaborators
      WHERE project_id = $1 AND user_id = $2 AND status = 'Accepted'
    `;
    const collaboratorResult = await db.query(collaboratorQuery, [projectId, userId]);

    if (collaboratorResult.rows.length === 0) {
      const error = new Error("Not a member of this project");
      error.status = 404;
      error.code = "NOT_MEMBER";
      return next(error);
    }

    const collaborator = collaboratorResult.rows[0];

    // Check if user is the owner (can't leave own project)
    const projectQuery = `
      SELECT p.user_id as owner_id FROM ${schema}.swinburne_projects sp
      JOIN ${schema}.projects p ON sp.base_project_id = p.id
      WHERE sp.id = $1
    `;
    const projectResult = await db.query(projectQuery, [projectId]);
    
    if (projectResult.rows[0].owner_id === userId) {
      const error = new Error("Project owner cannot leave the project");
      error.status = 400;
      error.code = "OWNER_CANNOT_LEAVE";
      return next(error);
    }

    // Update collaborator status to 'Removed'
    const updateQuery = `
      UPDATE ${schema}.project_collaborators
      SET status = 'Removed', responded_at = CURRENT_TIMESTAMP
      WHERE id = $1
    `;
    await db.query(updateQuery, [collaborator.id]);

    res.json({
      success: true,
      message: "Successfully left the project"
    });

  } catch (error) {
    next(error);
  }
};

// Get project collaborators
const getProjectCollaborators = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const userId = req.user.id;

    // Check if user has access to view collaborators
    const accessQuery = `
      SELECT pc.role, sp.visibility, p.user_id as owner_id
      FROM ${schema}.project_collaborators pc
      JOIN ${schema}.swinburne_projects sp ON pc.project_id = sp.id
      JOIN ${schema}.projects p ON sp.base_project_id = p.id
      WHERE pc.project_id = $1 AND pc.user_id = $2 AND pc.status = 'Active'
    `;
    const accessResult = await db.query(accessQuery, [projectId, userId]);

    // Allow access if user is owner, collaborator, or project is public
    const projectQuery = `
      SELECT sp.visibility, p.user_id as owner_id
      FROM ${schema}.swinburne_projects sp
      JOIN ${schema}.projects p ON sp.base_project_id = p.id
      WHERE sp.id = $1
    `;
    const projectResult = await db.query(projectQuery, [projectId]);

    if (projectResult.rows.length === 0) {
      const error = new Error("Project not found");
      error.status = 404;
      error.code = "PROJECT_NOT_FOUND";
      return next(error);
    }

    const project = projectResult.rows[0];
    const hasAccess = accessResult.rows.length > 0 || 
                     project.owner_id === userId || 
                     project.visibility === 'Public';

    if (!hasAccess) {
      const error = new Error("Access denied to view collaborators");
      error.status = 403;
      error.code = "ACCESS_DENIED";
      return next(error);
    }

    // Get collaborators
    const collaboratorsQuery = `
      SELECT 
        pc.id,
        pc.role,
        pc.status,
        pc.invited_at as joined_at,
        u.id as user_id,
        u.first_name,
        u.last_name,
        u.user_name,
        u.profile_picture_url
      FROM ${schema}.project_collaborators pc
      JOIN ${schema}.users u ON pc.user_id = u.id
      WHERE pc.project_id = $1 AND pc.status = 'Accepted'
      ORDER BY 
        CASE WHEN pc.role = 'Owner' THEN 0 ELSE 1 END,
        pc.invited_at ASC
    `;

    const collaboratorsResult = await db.query(collaboratorsQuery, [projectId]);

    res.json({
      success: true,
      collaborators: collaboratorsResult.rows
    });

  } catch (error) {
    next(error);
  }
};

// Update collaboration status (owner only)
const updateCollaborationStatus = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const { collaboration_status } = req.body;
    const userId = req.user.id;

    // Check if user is the project owner
    const ownerQuery = `
      SELECT sp.id FROM ${schema}.swinburne_projects sp
      JOIN ${schema}.projects p ON sp.base_project_id = p.id
      WHERE sp.id = $1 AND p.user_id = $2
    `;
    const ownerResult = await db.query(ownerQuery, [projectId, userId]);

    if (ownerResult.rows.length === 0) {
      const error = new Error("Only project owners can update collaboration status");
      error.status = 403;
      error.code = "ACCESS_DENIED";
      return next(error);
    }

    // Validate collaboration status
    if (!['Open', 'Closed', 'Invite Only'].includes(collaboration_status)) {
      const error = new Error("Invalid collaboration status");
      error.status = 400;
      error.code = "INVALID_STATUS";
      return next(error);
    }

    // Update collaboration status
    const updateQuery = `
      UPDATE ${schema}.swinburne_projects
      SET collaboration_status = $1, updated_at = CURRENT_TIMESTAMP
      WHERE id = $2
      RETURNING collaboration_status
    `;

    const result = await db.query(updateQuery, [collaboration_status, projectId]);

    res.json({
      success: true,
      message: "Collaboration status updated successfully",
      collaboration_status: result.rows[0].collaboration_status
    });

  } catch (error) {
    next(error);
  }
};

// Remove collaborator (owner only)
const removeCollaborator = async (req, res, next) => {
  try {
    const { projectId, collaboratorId } = req.params;
    const userId = req.user.id;

    // Check if user is the project owner
    const ownerQuery = `
      SELECT sp.id FROM ${schema}.swinburne_projects sp
      JOIN ${schema}.projects p ON sp.base_project_id = p.id
      WHERE sp.id = $1 AND p.user_id = $2
    `;
    const ownerResult = await db.query(ownerQuery, [projectId, userId]);

    if (ownerResult.rows.length === 0) {
      const error = new Error("Only project owners can remove collaborators");
      error.status = 403;
      error.code = "ACCESS_DENIED";
      return next(error);
    }

    // Check if collaborator exists and is not the owner
    const collaboratorQuery = `
      SELECT pc.id, pc.role, u.first_name, u.last_name
      FROM ${schema}.project_collaborators pc
      JOIN ${schema}.users u ON pc.user_id = u.id
      WHERE pc.id = $1 AND pc.project_id = $2 AND pc.status = 'Accepted'
    `;
    const collaboratorResult = await db.query(collaboratorQuery, [collaboratorId, projectId]);

    if (collaboratorResult.rows.length === 0) {
      const error = new Error("Collaborator not found");
      error.status = 404;
      error.code = "COLLABORATOR_NOT_FOUND";
      return next(error);
    }

    const collaborator = collaboratorResult.rows[0];

    if (collaborator.role === 'Owner') {
      const error = new Error("Cannot remove project owner");
      error.status = 400;
      error.code = "CANNOT_REMOVE_OWNER";
      return next(error);
    }

    // Remove collaborator
    const removeQuery = `
      UPDATE ${schema}.project_collaborators
      SET status = 'Removed', responded_at = CURRENT_TIMESTAMP
      WHERE id = $1
    `;
    await db.query(removeQuery, [collaboratorId]);

    res.json({
      success: true,
      message: `Successfully removed ${collaborator.first_name} ${collaborator.last_name} from the project`
    });

  } catch (error) {
    next(error);
  }
};

// Send invitation to a user
const sendInvitation = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const { username } = req.body;
    const userId = req.user.id;

    // Check if user is the project owner
    const ownerQuery = `
      SELECT sp.id FROM ${schema}.swinburne_projects sp
      JOIN ${schema}.projects p ON sp.base_project_id = p.id
      WHERE sp.id = $1 AND p.user_id = $2
    `;
    const ownerResult = await db.query(ownerQuery, [projectId, userId]);

    if (ownerResult.rows.length === 0) {
      const error = new Error("Only project owners can send invitations");
      error.status = 403;
      error.code = "ACCESS_DENIED";
      return next(error);
    }

    // Find the user to invite (handle @ symbol)
    const cleanUsername = username.startsWith('@') ? username.slice(1) : username;
    const userQuery = `
      SELECT id, first_name, last_name, user_name FROM ${schema}.users
      WHERE user_name = $1
    `;
    const userResult = await db.query(userQuery, [cleanUsername]);

    if (userResult.rows.length === 0) {
      const error = new Error("User not found");
      error.status = 404;
      error.code = "USER_NOT_FOUND";
      return next(error);
    }

    const invitedUser = userResult.rows[0];

    // Check if user is already a collaborator
    const existingQuery = `
      SELECT id, status FROM ${schema}.project_collaborators
      WHERE project_id = $1 AND user_id = $2
    `;
    const existingResult = await db.query(existingQuery, [projectId, invitedUser.id]);

    if (existingResult.rows.length > 0) {
      const collaborator = existingResult.rows[0];
      if (collaborator.status === 'Accepted') {
        const error = new Error("User is already a member of this project");
        error.status = 400;
        error.code = "ALREADY_MEMBER";
        return next(error);
      } else if (collaborator.status === 'Pending') {
        const error = new Error("Invitation already sent to this user");
        error.status = 400;
        error.code = "INVITATION_PENDING";
        return next(error);
      } else {
        // If user has 'Rejected' or 'Removed' status, update to 'Pending'
        const updateQuery = `
          UPDATE ${schema}.project_collaborators 
          SET status = 'Pending', invited_by = $3, invited_at = CURRENT_TIMESTAMP
          WHERE project_id = $1 AND user_id = $2
          RETURNING id
        `;
        const updateResult = await db.query(updateQuery, [projectId, invitedUser.id, userId]);
        
        return res.status(200).json({
          success: true,
          message: `Invitation resent to ${invitedUser.first_name} ${invitedUser.last_name}`,
          invitation: {
            id: updateResult.rows[0].id,
            project_id: projectId,
            user_id: invitedUser.id,
            invited_by: userId,
            role: 'Member',
            status: 'Pending'
          }
        });
      }
    }

    // Send invitation
    const inviteQuery = `
      INSERT INTO ${schema}.project_collaborators (project_id, user_id, invited_by, role, status)
      VALUES ($1, $2, $3, 'Member', 'Pending')
      RETURNING id
    `;
    const inviteResult = await db.query(inviteQuery, [projectId, invitedUser.id, userId]);

    res.status(201).json({
      success: true,
      message: `Invitation sent to ${invitedUser.first_name} ${invitedUser.last_name}`,
      invitation: {
        id: inviteResult.rows[0].id,
        project_id: projectId,
        user_id: invitedUser.id,
        invited_by: userId,
        role: 'Member',
        status: 'Pending'
      }
    });

  } catch (error) {
    next(error);
  }
};

// Search users for invitation
const searchUsers = async (req, res, next) => {
  try {
    const { query } = req.query;
    
    if (!query || query.trim().length < 2) {
      return res.status(400).json({
        success: false,
        error: {
          message: "Search query must be at least 2 characters long",
          code: "INVALID_QUERY"
        }
      });
    }

    const searchQuery = `
      SELECT id, first_name, last_name, user_name, profile_picture_url
      FROM ${schema}.users
      WHERE LOWER(user_name) LIKE LOWER($1) 
         OR LOWER(first_name) LIKE LOWER($1)
         OR LOWER(last_name) LIKE LOWER($1)
         OR LOWER(CONCAT(first_name, ' ', last_name)) LIKE LOWER($1)
      ORDER BY 
        CASE WHEN LOWER(user_name) LIKE LOWER($1) THEN 1 ELSE 2 END,
        first_name, last_name
      LIMIT 10
    `;
    
    const result = await db.query(searchQuery, [`%${query.trim()}%`]);
    
    res.json({
      success: true,
      users: result.rows.map(user => ({
        id: user.id,
        firstName: user.first_name,
        lastName: user.last_name,
        userName: user.user_name,
        profilePictureUrl: user.profile_picture_url
      }))
    });

  } catch (error) {
    next(error);
  }
};

// Get user's pending invitations
const getPendingInvitations = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const query = `
      SELECT 
        pc.id as invitation_id,
        pc.project_id,
        pc.invited_at,
        pc.role,
        p.title as project_title,
        p.description as project_description,
        p.image_urls,
        u.first_name as inviter_first_name,
        u.last_name as inviter_last_name,
        u.user_name as inviter_username,
        u.profile_picture_url as inviter_profile_picture,
        sp.unit_code,
        sp.unit_name,
        sp.campus,
        sp.project_type
      FROM ${schema}.project_collaborators pc
      JOIN ${schema}.swinburne_projects sp ON pc.project_id = sp.id
      JOIN ${schema}.projects p ON sp.base_project_id = p.id
      JOIN ${schema}.users u ON pc.invited_by = u.id
      WHERE pc.user_id = $1 AND pc.status = 'Pending'
      ORDER BY pc.invited_at DESC
    `;

    const result = await db.query(query, [userId]);

    res.json({
      success: true,
      invitations: result.rows.map(invitation => ({
        id: invitation.invitation_id,
        projectId: invitation.project_id,
        projectTitle: invitation.project_title,
        projectDescription: invitation.project_description,
        projectImages: invitation.image_urls,
        inviterName: `${invitation.inviter_first_name} ${invitation.inviter_last_name}`,
        inviterUsername: invitation.inviter_username,
        inviterProfilePicture: invitation.inviter_profile_picture,
        role: invitation.role,
        invitedAt: invitation.invited_at,
        unitCode: invitation.unit_code,
        unitName: invitation.unit_name,
        campus: invitation.campus,
        projectType: invitation.project_type
      }))
    });

  } catch (error) {
    next(error);
  }
};

// Accept invitation
const acceptInvitation = async (req, res, next) => {
  try {
    const { invitationId } = req.params;
    const userId = req.user.id;

    // Check if invitation exists and belongs to user
    const invitationQuery = `
      SELECT pc.id, pc.project_id, pc.role
      FROM ${schema}.project_collaborators pc
      WHERE pc.id = $1 AND pc.user_id = $2 AND pc.status = 'Pending'
    `;
    const invitationResult = await db.query(invitationQuery, [invitationId, userId]);

    if (invitationResult.rows.length === 0) {
      const error = new Error("Invitation not found or already processed");
      error.status = 404;
      error.code = "INVITATION_NOT_FOUND";
      return next(error);
    }

    // Update invitation status to Accepted
    const updateQuery = `
      UPDATE ${schema}.project_collaborators 
      SET status = 'Accepted', responded_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id, project_id, role, status
    `;
    const updateResult = await db.query(updateQuery, [invitationId]);

    res.json({
      success: true,
      message: "Invitation accepted successfully",
      collaboration: {
        id: updateResult.rows[0].id,
        projectId: updateResult.rows[0].project_id,
        userId: userId,
        role: updateResult.rows[0].role,
        status: updateResult.rows[0].status
      }
    });

  } catch (error) {
    next(error);
  }
};

// Reject invitation
const rejectInvitation = async (req, res, next) => {
  try {
    const { invitationId } = req.params;
    const userId = req.user.id;

    // Check if invitation exists and belongs to user
    const invitationQuery = `
      SELECT pc.id, pc.project_id
      FROM ${schema}.project_collaborators pc
      WHERE pc.id = $1 AND pc.user_id = $2 AND pc.status = 'Pending'
    `;
    const invitationResult = await db.query(invitationQuery, [invitationId, userId]);

    if (invitationResult.rows.length === 0) {
      const error = new Error("Invitation not found or already processed");
      error.status = 404;
      error.code = "INVITATION_NOT_FOUND";
      return next(error);
    }

    // Update invitation status to Rejected
    const updateQuery = `
      UPDATE ${schema}.project_collaborators 
      SET status = 'Rejected', responded_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING id, project_id, status
    `;
    const updateResult = await db.query(updateQuery, [invitationId]);

    res.json({
      success: true,
      message: "Invitation rejected",
      collaboration: {
        id: updateResult.rows[0].id,
        projectId: updateResult.rows[0].project_id,
        userId: userId,
        status: updateResult.rows[0].status
      }
    });

  } catch (error) {
    next(error);
  }
};

// Get pending invitations for a specific project (owner only)
const getProjectPendingInvitations = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const userId = req.user.id;

    // Check if user is the project owner
    const ownerQuery = `
      SELECT sp.id FROM ${schema}.swinburne_projects sp
      JOIN ${schema}.projects p ON sp.base_project_id = p.id
      WHERE sp.id = $1 AND p.user_id = $2
    `;
    const ownerResult = await db.query(ownerQuery, [projectId, userId]);

    if (ownerResult.rows.length === 0) {
      const error = new Error("Only project owners can view pending invitations");
      error.status = 403;
      error.code = "ACCESS_DENIED";
      return next(error);
    }

    const query = `
      SELECT 
        pc.id as invitation_id,
        pc.invited_at,
        pc.role,
        u.first_name,
        u.last_name,
        u.user_name,
        u.profile_picture_url
      FROM ${schema}.project_collaborators pc
      JOIN ${schema}.users u ON pc.user_id = u.id
      WHERE pc.project_id = $1 AND pc.status = 'Pending'
      ORDER BY pc.invited_at DESC
    `;

    const result = await db.query(query, [projectId]);

    res.json({
      success: true,
      invitations: result.rows.map(invitation => ({
        id: invitation.invitation_id,
        userName: invitation.user_name,
        firstName: invitation.first_name,
        lastName: invitation.last_name,
        profilePictureUrl: invitation.profile_picture_url,
        role: invitation.role,
        invitedAt: invitation.invited_at
      }))
    });

  } catch (error) {
    next(error);
  }
};

// Get user's collaboration projects (where user is a collaborator, not owner)
const getCollaborationProjects = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const query = `
      SELECT 
        p.id,
        p.title,
        p.description,
        p.image_urls,
        p.created_at,
        p.user_id as owner_id,
        u.first_name as owner_first_name,
        u.last_name as owner_last_name,
        u.user_name as owner_username,
        u.profile_picture_url as owner_profile_picture,
        COUNT(pl.id) as likes_count,
        sp.id as swinburne_project_id,
        sp.unit_code,
        sp.unit_name,
        sp.semester,
        sp.academic_year,
        sp.campus,
        sp.project_type,
        sp.assessment_weight,
        sp.due_date,
        sp.collaboration_status,
        sp.visibility,
        sp.instructor_code,
        sp.tags,
        sp.status as project_status,
        sp.progress_percentage,
        pc.role as collaborator_role,
        pc.invited_at as joined_at
      FROM ${schema}.project_collaborators pc
      JOIN ${schema}.swinburne_projects sp ON pc.project_id = sp.id
      JOIN ${schema}.projects p ON sp.base_project_id = p.id
      JOIN ${schema}.users u ON p.user_id = u.id
      LEFT JOIN ${schema}.project_likes pl ON p.id = pl.project_id
      WHERE pc.user_id = $1 AND pc.status = 'Accepted'
      GROUP BY p.id, p.title, p.description, p.image_urls, p.created_at, p.user_id,
               u.first_name, u.last_name, u.user_name, u.profile_picture_url,
               sp.id, sp.unit_code, sp.unit_name, sp.semester, sp.academic_year,
               sp.campus, sp.project_type, sp.assessment_weight, sp.due_date,
               sp.collaboration_status, sp.visibility, sp.instructor_code, sp.tags,
               sp.status, sp.progress_percentage, pc.role, pc.invited_at
      ORDER BY pc.invited_at DESC
    `;

    const result = await db.query(query, [userId]);

    res.json({
      success: true,
      projects: result.rows.map(project => ({
        id: project.id,
        title: project.title,
        description: project.description,
        imageUrls: project.image_urls,
        createdAt: project.created_at,
        likesCount: parseInt(project.likes_count) || 0,
        owner: {
          id: project.owner_id,
          firstName: project.owner_first_name,
          lastName: project.owner_last_name,
          username: project.owner_username,
          profilePictureUrl: project.owner_profile_picture
        },
        swinburneProject: {
          id: project.swinburne_project_id,
          unitCode: project.unit_code,
          unitName: project.unit_name,
          semester: project.semester,
          academicYear: project.academic_year,
          campus: project.campus,
          projectType: project.project_type,
          assessmentWeight: project.assessment_weight,
          dueDate: project.due_date,
          collaborationStatus: project.collaboration_status,
          visibility: project.visibility,
          instructorCode: project.instructor_code,
          tags: project.tags,
          status: project.project_status,
          progressPercentage: project.progress_percentage
        },
        collaboratorRole: project.collaborator_role,
        joinedAt: project.joined_at
      }))
    });

  } catch (error) {
    next(error);
  }
};

// Check if current user is a member of a project
const checkMembershipStatus = async (req, res, next) => {
  try {
    const { projectId } = req.params;
    const userId = req.user.id;

    // Check if project exists
    const projectQuery = `
      SELECT sp.id, sp.collaboration_status, sp.visibility, p.user_id as owner_id
      FROM ${schema}.swinburne_projects sp
      JOIN ${schema}.projects p ON sp.base_project_id = p.id
      WHERE sp.id = $1
    `;
    const projectResult = await db.query(projectQuery, [projectId]);

    if (projectResult.rows.length === 0) {
      const error = new Error("Project not found");
      error.status = 404;
      error.code = "PROJECT_NOT_FOUND";
      return next(error);
    }

    const project = projectResult.rows[0];

    // Check if user is the owner
    const isOwner = project.owner_id === userId;

    // Check if user is a collaborator
    const collaboratorQuery = `
      SELECT id, status, role FROM ${schema}.project_collaborators
      WHERE project_id = $1 AND user_id = $2
    `;
    const collaboratorResult = await db.query(collaboratorQuery, [projectId, userId]);
    
    const isMember = collaboratorResult.rows.length > 0 && 
                    collaboratorResult.rows[0].status === 'Accepted';
    const isPending = collaboratorResult.rows.length > 0 && 
                     collaboratorResult.rows[0].status === 'Pending';

    res.json({
      success: true,
      data: {
        isOwner,
        isMember,
        isPending,
        canJoin: !isOwner && !isMember && !isPending && project.collaboration_status === 'Open',
        canLeave: isMember && !isOwner,
        collaborationStatus: project.collaboration_status,
        visibility: project.visibility
      }
    });
  } catch (error) {
    console.error("Check membership status error:", error);
    next(error);
  }
};

module.exports = {
  joinProject,
  leaveProject,
  getProjectCollaborators,
  updateCollaborationStatus,
  removeCollaborator,
  sendInvitation,
  searchUsers,
  getPendingInvitations,
  acceptInvitation,
  rejectInvitation,
  getProjectPendingInvitations,
  getCollaborationProjects,
  checkMembershipStatus
};