import { useState, useEffect, useCallback } from "react";
import api from "../../../utils/api";
import styles from "./ProjectDetailModal.module.css";
import CollaborationManager from "./CollaborationManager";
import LikeButton from "../Common/LikeButton";

const ProjectDetailModal = ({ project, isOpen, onClose, onJoinProject, onLeaveProject, currentUserId, isOwner, onProjectUpdate }) => {
  const [isJoined, setIsJoined] = useState(false);
  const [joining, setJoining] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [error, setError] = useState("");
  const [showCollaborationManager, setShowCollaborationManager] = useState(false);
  const [isEditingStatus, setIsEditingStatus] = useState(false);
  const [isEditingProgress, setIsEditingProgress] = useState(false);
  const [editingStatus, setEditingStatus] = useState(project?.status || 'Not Started');
  const [editingProgress, setEditingProgress] = useState(project?.progress_percentage || 0);
  const [updating, setUpdating] = useState(false);

  // Define functions before useEffect
  const checkJoinStatus = useCallback(async () => {
    if (!project || !project.swinburne_project_id || !currentUserId) {
      setIsJoined(false);
      return;
    }

    try {
      // Use the new membership status endpoint
      const response = await api.get(`/collaboration/projects/${project.swinburne_project_id}/membership-status`);
      const { isMember } = response.data.data;
      
      // Set the joined status based on membership
      setIsJoined(isMember);
    } catch (err) {
      console.error('Failed to check membership status:', err);
      // If we can't check membership status, assume not joined
      setIsJoined(false);
    }
  }, [project, currentUserId]);

  const handleJoinProject = async () => {
    if (!project || !project.swinburne_project_id) return;
    
    try {
      setJoining(true);
      setError("");
      await api.post(`/collaboration/projects/${project.swinburne_project_id}/join`);
      setIsJoined(true);
      if (onJoinProject) {
        onJoinProject(project.swinburne_project_id);
      }
    } catch (err) {
      if (err.response?.data?.code === 'ALREADY_MEMBER') {
        // User is already a member, update the UI state
        setIsJoined(true);
        setError("You are already a member of this project");
      } else {
        setError(err.response?.data?.message || "Failed to join project");
      }
    } finally {
      setJoining(false);
    }
  };

  const handleLeaveProject = async () => {
    if (!project || !project.swinburne_project_id) return;
    
    try {
      setLeaving(true);
      setError("");
      await api.post(`/collaboration/projects/${project.swinburne_project_id}/leave`);
      setIsJoined(false);
      if (onLeaveProject) {
        onLeaveProject(project.swinburne_project_id);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to leave project");
    } finally {
      setLeaving(false);
    }
  };

  const handleStatusChange = (newStatus) => {
    // Update the project's collaboration status in the parent component
    if (project) {
      project.collaboration_status = newStatus;
    }
  };

  const handleLikeChange = ({ projectId, isLiked, likesCount }) => {
    // Update the project's like status
    if (project && project.id === projectId) {
      project.is_liked = isLiked;
      project.likes_count = likesCount;
    }
    
    // Force re-render by updating state
    setError(""); // Clear any existing errors
  };

  const handleStatusUpdate = async () => {
    if (!project || !project.swinburne_project_id) return;
    
    try {
      setUpdating(true);
      setError("");
      
      await api.put(`/swinburne-projects/${project.swinburne_project_id}`, {
        status: editingStatus
      });
      
      // Update the project object
      if (project) {
        project.status = editingStatus;
      }
      
      // Notify parent component of the update
      if (onProjectUpdate) {
        onProjectUpdate({
          projectId: project.id,
          swinburneProjectId: project.swinburne_project_id,
          updates: { status: editingStatus }
        });
      }
      
      setIsEditingStatus(false);
      console.log('Status updated successfully');
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update project status");
      console.error('Status update error:', err);
    } finally {
      setUpdating(false);
    }
  };

  const handleProgressUpdate = async () => {
    if (!project || !project.swinburne_project_id) return;
    
    try {
      setUpdating(true);
      setError("");
      
      await api.put(`/swinburne-projects/${project.swinburne_project_id}`, {
        progress_percentage: editingProgress
      });
      
      // Update the project object
      if (project) {
        project.progress_percentage = editingProgress;
      }
      
      // Notify parent component of the update
      if (onProjectUpdate) {
        onProjectUpdate({
          projectId: project.id,
          swinburneProjectId: project.swinburne_project_id,
          updates: { progress_percentage: editingProgress }
        });
      }
      
      setIsEditingProgress(false);
      console.log('Progress updated successfully');
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update project progress");
      console.error('Progress update error:', err);
    } finally {
      setUpdating(false);
    }
  };

  const canEditProject = isOwner || isJoined;

  // useEffect must be called before any conditional returns
  useEffect(() => {
    if (project && currentUserId) {
      checkJoinStatus();
    }
  }, [project, currentUserId, checkJoinStatus]);

  // Update editing state when project changes
  useEffect(() => {
    if (project) {
      setEditingStatus(project.status || 'Not Started');
      setEditingProgress(project.progress_percentage || 0);
    }
  }, [project]);

  // Early return after all hooks
  if (!isOpen || !project) {
    return null;
  }

  const isSwinburneProject = project?.swinburne_project_id;
  const canJoin = project?.collaboration_status === 'Open' && !isOwner && !isJoined;
  const canLeave = isJoined && !isOwner;

  const formatDate = (dateString) => {
    if (!dateString) return 'Not set';
    return new Date(dateString).toLocaleDateString('en-AU', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTags = (tags) => {
    if (!tags || !Array.isArray(tags)) return [];
    return tags;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Not Started': return '#f59e0b';
      case 'Planning': return '#3b82f6';
      case 'In Progress': return '#10b981';
      case 'Completed': return '#059669';
      case 'On Hold': return '#ef4444';
      default: return '#6b7280';
    }
  };

  const getCollaborationStatusColor = (status) => {
    switch (status) {
      case 'Open': return '#10b981';
      case 'Closed': return '#ef4444';
      case 'Invite Only': return '#f59e0b';
      default: return '#6b7280';
    }
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h2 className={styles.title}>{project.title}</h2>
          <button className={styles.closeButton} onClick={onClose}>
            ✕
          </button>
        </div>

        <div className={styles.content}>
          {/* Project Images */}
          {project.image_urls && project.image_urls.length > 0 && (
            <div className={styles.imageSection}>
              <div className={styles.imageGrid}>
                {project.image_urls.map((imageUrl, index) => (
                  <img
                    key={index}
                    src={imageUrl}
                    alt={`${project.title} ${index + 1}`}
                    className={styles.projectImage}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Basic Project Info */}
          <div className={styles.section}>
            <h3>Project Description</h3>
            <p className={styles.description}>
              {project.description || 'No description provided'}
            </p>
          </div>

          {/* Swinburne Project Details */}
          {isSwinburneProject && (
            <div className={styles.swinburneSection}>
              <h3 className={styles.swinburneTitle}>🎓 Academic Details</h3>
              
              <div className={styles.detailsGrid}>
                <div className={styles.detailItem}>
                  <span className={styles.label}>Unit Code:</span>
                  <span className={styles.value}>{project.unit_code}</span>
                </div>
                
                <div className={styles.detailItem}>
                  <span className={styles.label}>Unit Name:</span>
                  <span className={styles.value}>{project.unit_name}</span>
                </div>
                
                <div className={styles.detailItem}>
                  <span className={styles.label}>Semester:</span>
                  <span className={styles.value}>{project.semester}</span>
                </div>
                
                <div className={styles.detailItem}>
                  <span className={styles.label}>Academic Year:</span>
                  <span className={styles.value}>{project.academic_year}</span>
                </div>
                
                <div className={styles.detailItem}>
                  <span className={styles.label}>Campus:</span>
                  <span className={styles.value}>{project.campus}</span>
                </div>
                
                <div className={styles.detailItem}>
                  <span className={styles.label}>Project Type:</span>
                  <span className={styles.value}>{project.project_type}</span>
                </div>
                
                {project.assessment_weight && (
                  <div className={styles.detailItem}>
                    <span className={styles.label}>Assessment Weight:</span>
                    <span className={styles.value}>{project.assessment_weight}%</span>
                  </div>
                )}
                
                {project.due_date && (
                  <div className={styles.detailItem}>
                    <span className={styles.label}>Due Date:</span>
                    <span className={styles.value}>{formatDate(project.due_date)}</span>
                  </div>
                )}
                
                {project.instructor_code && (
                  <div className={styles.detailItem}>
                    <span className={styles.label}>Instructor:</span>
                    <span className={styles.value}>{project.instructor_code}</span>
                  </div>
                )}
              </div>

              {/* Project Status and Progress */}
              <div className={styles.statusSection}>
                <div className={styles.statusItem}>
                  <span className={styles.label}>Project Status:</span>
                  {canEditProject && isEditingStatus ? (
                    <div className={styles.editControls}>
                      <select
                        value={editingStatus}
                        onChange={(e) => setEditingStatus(e.target.value)}
                        className={styles.statusSelect}
                        disabled={updating}
                      >
                        <option value="Not Started">Not Started</option>
                        <option value="Planning">Planning</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Review">Review</option>
                        <option value="Completed">Completed</option>
                        <option value="Submitted">Submitted</option>
                      </select>
                      <div className={styles.editButtons}>
                        <button
                          className={styles.saveButton}
                          onClick={handleStatusUpdate}
                          disabled={updating}
                        >
                          {updating ? 'Saving...' : 'Save'}
                        </button>
                        <button
                          className={styles.cancelButton}
                          onClick={() => {
                            setIsEditingStatus(false);
                            setEditingStatus(project.status || 'Not Started');
                          }}
                          disabled={updating}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className={styles.statusDisplay}>
                      <button
                        className={styles.statusBadge}
                        style={{ backgroundColor: getStatusColor(project.status || 'Not Started') }}
                        onClick={canEditProject ? () => setIsEditingStatus(true) : undefined}
                        disabled={!canEditProject}
                        title={canEditProject ? "Click to edit project status" : "Project status"}
                      >
                        {project.status || 'Not Started'}
                      </button>
                    </div>
                  )}
                </div>
                
                <div className={styles.progressItem}>
                  <span className={styles.label}>Progress:</span>
                  {canEditProject && isEditingProgress ? (
                    <div className={styles.editControls}>
                      <div className={styles.progressInputGroup}>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={editingProgress}
                          onChange={(e) => setEditingProgress(parseInt(e.target.value))}
                          className={styles.progressSlider}
                          disabled={updating}
                        />
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={editingProgress}
                          onChange={(e) => setEditingProgress(parseInt(e.target.value) || 0)}
                          className={styles.progressInput}
                          disabled={updating}
                        />
                        <span className={styles.progressPercent}>%</span>
                      </div>
                      <div className={styles.editButtons}>
                        <button
                          className={styles.saveButton}
                          onClick={handleProgressUpdate}
                          disabled={updating}
                        >
                          {updating ? 'Saving...' : 'Save'}
                        </button>
                        <button
                          className={styles.cancelButton}
                          onClick={() => {
                            setIsEditingProgress(false);
                            setEditingProgress(project.progress_percentage || 0);
                          }}
                          disabled={updating}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className={styles.progressDisplay}>
                      <button
                        className={styles.progressBar}
                        onClick={canEditProject ? () => setIsEditingProgress(true) : undefined}
                        disabled={!canEditProject}
                        title={canEditProject ? "Click to edit project progress" : "Project progress"}
                      >
                        <div 
                          className={styles.progressFill}
                          style={{ width: `${project.progress_percentage || 0}%` }}
                        />
                        <span className={styles.progressText}>{project.progress_percentage || 0}%</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Collaboration Status */}
              <div className={styles.collaborationSection}>
                <div className={styles.collaborationItem}>
                  <span className={styles.label}>Collaboration:</span>
                  <span 
                    className={styles.collaborationBadge}
                    style={{ backgroundColor: getCollaborationStatusColor(project.collaboration_status) }}
                  >
                    {project.collaboration_status}
                  </span>
                </div>
                
                <div className={styles.collaborationItem}>
                  <span className={styles.label}>Visibility:</span>
                  <span className={styles.value}>{project.visibility}</span>
                </div>
              </div>

              {/* Tags */}
              {project.tags && project.tags.length > 0 && (
                <div className={styles.tagsSection}>
                  <span className={styles.label}>Tags:</span>
                  <div className={styles.tagsContainer}>
                    {formatTags(project.tags).map((tag, index) => (
                      <span key={index} className={styles.tag}>
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Project Stats */}
          <div className={styles.statsSection}>
            <div className={styles.statItem}>
              <span className={styles.statValue}>{project.likes_count || 0}</span>
              <span className={styles.statLabel}>Likes</span>
            </div>
            <div className={styles.statItem}>
              <span className={styles.statValue}>
                {new Date(project.created_at).toLocaleDateString()}
              </span>
              <span className={styles.statLabel}>Created</span>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className={styles.errorMessage}>
            {error}
          </div>
        )}

        {/* Collaboration Manager */}
        {isSwinburneProject && isOwner && (
          <div className={styles.collaborationSection}>
            <div className={styles.collaborationHeader}>
              <h3>Team Management</h3>
              <button
                className={styles.toggleButton}
                onClick={() => setShowCollaborationManager(!showCollaborationManager)}
              >
                {showCollaborationManager ? 'Hide' : 'Manage Team'}
              </button>
            </div>
            
            {showCollaborationManager && (
              <CollaborationManager
                projectId={project.swinburne_project_id}
                isOwner={isOwner}
                onStatusChange={handleStatusChange}
              />
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className={styles.actions}>
          {/* Like Button */}
          <LikeButton
            projectId={project.id}
            initialLikesCount={project.likes_count || 0}
            initialIsLiked={project.is_liked || false}
            onLikeChange={handleLikeChange}
            size="medium"
            variant="default"
          />
          
          {isSwinburneProject && canJoin && (
            <button 
              className={styles.joinButton}
              onClick={handleJoinProject}
              disabled={joining}
            >
              {joining ? 'Joining...' : 'Join Project'}
            </button>
          )}
          
          {isSwinburneProject && canLeave && (
            <button 
              className={styles.leaveButton}
              onClick={handleLeaveProject}
              disabled={leaving}
            >
              {leaving ? 'Leaving...' : 'Leave Project'}
            </button>
          )}
          
          <button className={styles.closeActionButton} onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProjectDetailModal;
