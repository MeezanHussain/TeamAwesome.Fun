import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../../utils/api";
import styles from "./CollaborationProjects.module.css";
import default_profile_picture from "../../assets/default-profile-picture.jpeg";
import ProjectDetailModal from "./ProjectDetailModal";
import LikeButton from "../Common/LikeButton";
import PDFService from "../../services/pdfService";

const CollaborationProjects = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedProject, setSelectedProject] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    fetchCollaborationProjects();
    fetchCurrentUser();
  }, []);

  const fetchCurrentUser = async () => {
    try {
      const response = await api.get("/profile/me");
      setCurrentUserId(response.data.data.profile.id);
    } catch (err) {
      console.error("Failed to fetch current user:", err);
    }
  };

  const fetchCollaborationProjects = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await api.get("/collaboration/projects");
      setProjects(response.data.projects);
    } catch (err) {
      setError("Failed to load collaboration projects");
      console.error("Error fetching collaboration projects:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleProjectUpdate = ({ projectId, updates }) => {
    setProjects(prev => 
      prev.map(project => {
        if (project.id === projectId) {
          return {
            ...project,
            ...updates
          };
        }
        return project;
      })
    );
  };

  const handleLeaveProject = async (projectId, projectTitle) => {
    const confirm = window.confirm(
      `Are you sure you want to leave "${projectTitle}"?`
    );
    if (!confirm) return;

    try {
      // Find the Swinburne project ID for this project
      const project = projects.find(p => p.id === projectId);
      if (!project || !project.swinburneProject?.id) {
        setError("Project not found");
        return;
      }

      await api.post(`/collaboration/projects/${project.swinburneProject.id}/leave`);
      setProjects(prev => prev.filter(p => p.id !== projectId));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to leave project");
    }
  };

  const handleOwnerClick = (ownerUsername) => {
    navigate(`/${ownerUsername}`);
  };

  const handleLikeChange = ({ projectId, isLiked, likesCount }) => {
    setProjects(prev => 
      prev.map(project => 
        project.id === projectId 
          ? { 
              ...project, 
              is_liked: isLiked,
              likesCount: likesCount
            }
          : project
      )
    );
  };

  const handleProjectClick = (project) => {
    // Convert the collaboration project format to match what ProjectDetailModal expects
    const modalProject = {
      id: project.id,
      title: project.title,
      description: project.description,
      image_urls: project.imageUrls || [],
      user_id: project.owner.id,
      first_name: project.owner.firstName,
      last_name: project.owner.lastName,
      user_name: project.owner.username,
      profile_picture_url: project.owner.profilePictureUrl,
      created_at: project.createdAt,
      likes_count: project.likesCount,
      is_liked: false, // We don't have this info in collaboration projects
      
      // Swinburne project details - map from swinburneProject object
      swinburne_project_id: project.swinburneProject?.id,
      unit_code: project.swinburneProject?.unitCode,
      unit_name: project.swinburneProject?.unitName,
      semester: project.swinburneProject?.semester,
      academic_year: project.swinburneProject?.academicYear,
      campus: project.swinburneProject?.campus,
      project_type: project.swinburneProject?.projectType,
      assessment_weight: project.swinburneProject?.assessmentWeight,
      due_date: project.swinburneProject?.dueDate,
      collaboration_status: project.swinburneProject?.collaborationStatus || 'Open',
      visibility: project.swinburneProject?.visibility || 'Public',
      instructor_code: project.swinburneProject?.instructorCode,
      tags: project.swinburneProject?.tags || [],
      status: project.swinburneProject?.status,
      progress_percentage: project.swinburneProject?.progressPercentage
    };
    
    setSelectedProject(modalProject);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedProject(null);
  };

  const handleExportProjectPDF = async (project) => {
    try {
      setError(""); // Clear any existing errors
      console.log("Exporting project PDF for:", project);
      
      await PDFService.downloadCollaborationProjectPDF(project);
      console.log("Project PDF exported successfully");
    } catch (err) {
      const errorMessage = err.message || "Failed to generate PDF report";
      setError(errorMessage);
      console.error("PDF export error:", err);
    }
  };

  const handleExportAllProjectsPDF = async () => {
    try {
      setError(""); // Clear any existing errors
      console.log("Exporting all projects PDF for:", projects.length, "projects");
      
      await PDFService.downloadMultipleProjectsPDF(projects);
      console.log("All projects PDF exported successfully");
    } catch (err) {
      const errorMessage = err.message || "Failed to generate PDF summary";
      setError(errorMessage);
      console.error("PDF export error:", err);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-AU', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'Admin': return '#8b5cf6';
      case 'Member': return '#3b82f6';
      case 'Viewer': return '#6b7280';
      default: return '#6b7280';
    }
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loadingContainer}>
          <div className={styles.loadingSpinner}></div>
          <p>Loading collaboration projects...</p>
        </div>
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div className={styles.container}>
        <h3 className={styles.title}>Collaboration Projects</h3>
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>🤝</div>
          <h4>No collaboration projects</h4>
          <p>You haven't joined any projects as a collaborator yet.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h3 className={styles.title}>Collaboration Projects ({projects.length})</h3>
        {projects.length > 0 && (
          <button
            className={styles.exportAllButton}
            onClick={handleExportAllProjectsPDF}
            title="Export all projects as PDF"
          >
            📄 Export All PDF
          </button>
        )}
      </div>
      
      {error && (
        <div className={styles.errorMessage}>
          {error}
        </div>
      )}

      <div className={styles.projectsGrid}>
        {projects.map((project) => (
          <div key={project.id} className={styles.projectCard}>
            {project.imageUrls?.length > 0 && (
              <div className={styles.projectImages}>
                {project.imageUrls.map((imageUrl, index) => (
                  <img
                    key={index}
                    src={imageUrl}
                    alt={`${project.title} ${index + 1}`}
                    className={styles.projectImage}
                  />
                ))}
              </div>
            )}
            
            <div className={styles.projectInfo}>
              <div className={styles.projectHeader}>
                <h4 className={styles.projectTitle}>{project.title}</h4>
                <div className={styles.collaboratorBadge}>
                  <span 
                    className={styles.roleBadge}
                    style={{ backgroundColor: getRoleColor(project.collaboratorRole) }}
                  >
                    {project.collaboratorRole}
                  </span>
                </div>
              </div>
              
              <p className={styles.projectDescription}>
                {project.description || "No description"}
              </p>

              {/* Owner Information */}
              <div className={styles.ownerInfo}>
                <span className={styles.ownerLabel}>Owner:</span>
                <div 
                  className={styles.ownerDetails}
                  onClick={() => handleOwnerClick(project.owner.username)}
                >
                  <img
                    src={project.owner.profilePictureUrl || default_profile_picture}
                    alt="Owner"
                    className={styles.ownerAvatar}
                  />
                  <span className={styles.ownerName}>
                    {project.owner.firstName} {project.owner.lastName}
                  </span>
                  <span className={styles.ownerUsername}>
                    @{project.owner.username}
                  </span>
                </div>
              </div>

              <div className={styles.projectMeta}>
                <div className={styles.metaItem}>
                  <span className={styles.metaLabel}>Likes:</span>
                  <span className={styles.metaValue}>{project.likesCount}</span>
                </div>
                <div className={styles.metaItem}>
                  <span className={styles.metaLabel}>Joined:</span>
                  <span className={styles.metaValue}>
                    {formatDate(project.joinedAt)}
                  </span>
                </div>
                <div className={styles.metaItem}>
                  <span className={styles.metaLabel}>Created:</span>
                  <span className={styles.metaValue}>
                    {formatDate(project.createdAt)}
                  </span>
                </div>
              </div>

              {/* Like Button */}
              <LikeButton
                projectId={project.id}
                initialLikesCount={project.likesCount || 0}
                initialIsLiked={project.is_liked || false}
                onLikeChange={handleLikeChange}
                size="medium"
                variant="default"
              />
              
              {/* Click to view details button */}
              <div className={styles.viewDetailsHint} onClick={() => handleProjectClick(project)}>
                Click to view full details →
              </div>

              {/* Action Buttons */}
              <div className={styles.actionButtons}>
                <button
                  className={styles.exportButton}
                  onClick={() => handleExportProjectPDF(project)}
                  title="Export project details as PDF"
                >
                  📄 Export PDF
                </button>
                
                <button
                  className={styles.leaveButton}
                  onClick={() => handleLeaveProject(project.id, project.title)}
                >
                  Leave Project
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Project Detail Modal */}
      {selectedProject && (
        <ProjectDetailModal
          project={selectedProject}
          isOpen={isModalOpen}
          onClose={closeModal}
          currentUserId={currentUserId}
          isOwner={currentUserId && selectedProject.user_id === currentUserId}
          onProjectUpdate={handleProjectUpdate}
        />
      )}
    </div>
  );
};

export default CollaborationProjects;
