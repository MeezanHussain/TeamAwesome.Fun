import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../../utils/api";
import { getCookie } from "../../../utils/cookie";
import styles from "./ProjectGallery.module.css";
import default_profile_picture from "../../assets/default-profile-picture.jpeg";
import ProjectDetailModal from "./ProjectDetailModal";
import LikeButton from "../Common/LikeButton";

const ProjectGallery = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [currentUserId, setCurrentUserId] = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Check authentication status and get user info
    const token = getCookie("token");
    setIsAuthenticated(!!token);
    
    if (token) {
      fetchCurrentUser();
    }
    
    fetchProjects();
  }, []);

  const fetchCurrentUser = async () => {
    try {
      const response = await api.get("/profile/me");
      setCurrentUserId(response.data.data.profile.id);
    } catch (err) {
      console.error("Failed to fetch current user:", err);
    }
  };

  const fetchProjects = async (pageNum = 1, append = false) => {
    try {
      setLoadingMore(pageNum > 1);
      const response = await api.get(`/projects/gallery?page=${pageNum}&limit=10`);
      
      const newProjects = response.data.projects;
      
      if (append) {
        setProjects(prev => [...prev, ...newProjects]);
      } else {
        setProjects(newProjects);
      }
      
      setHasMore(response.data.pagination.hasMore);
      setPage(pageNum);
    } catch (err) {
      if (err.response?.status === 401) {
        // For gallery, don't redirect to login, just show error
        setError("Please log in to view the full gallery");
      } else {
        setError(err.response?.data?.message || "Failed to load projects");
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  const loadMore = () => {
    if (!loadingMore && hasMore) {
      fetchProjects(page + 1, true);
    }
  };

  const handleLikeChange = ({ projectId, isLiked, likesCount }) => {
    setProjects(prev => 
      prev.map(project => 
        project.id === projectId 
          ? { 
              ...project, 
              is_liked: isLiked,
              likes_count: likesCount
            }
          : project
      )
    );
  };

  const handleUserClick = (userName) => {
    navigate(`/${userName}`);
  };

  const handleProjectClick = (project) => {
    setSelectedProject(project);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedProject(null);
  };

  const handleJoinProject = async (projectId) => {
    // TODO: Implement join project functionality
    console.log('Join project:', projectId);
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

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return "1 day ago";
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    return `${Math.floor(diffDays / 365)} years ago`;
  };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingSpinner}></div>
        <p>Loading projects...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.errorContainer}>
        <p className={styles.errorMessage}>{error}</p>
        <button 
          className={styles.retryButton}
          onClick={() => fetchProjects(1)}
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>Project Gallery</h1>
        <p>Discover amazing projects from the community</p>
        {!isAuthenticated && (
          <div className={styles.loginPrompt}>
            <p>Want to like and interact with projects?</p>
            <button
              className={styles.loginButton}
              onClick={() => navigate("/login")}
            >
              Log In
            </button>
          </div>
        )}
      </div>

      <div className={styles.projectsFeed}>
        {projects.length > 0 ? (
          projects.map((project) => (
            <div key={project.id} className={styles.projectCard}>
              <div className={styles.projectHeader}>
                <div 
                  className={styles.userInfo}
                  onClick={() => handleUserClick(project.user_name)}
                >
                  <img
                    src={project.profile_picture_url || default_profile_picture}
                    alt="Profile"
                    className={styles.userAvatar}
                  />
                  <div className={styles.userDetails}>
                    <h3 className={styles.userName}>
                      {project.first_name} {project.last_name}
                    </h3>
                    <span className={styles.projectDate}>
                      {formatDate(project.created_at)}
                    </span>
                  </div>
                </div>
                
                {/* Swinburne Project Badge */}
                {project.swinburne_project_id && (
                  <div className={styles.swinburneBadge}>
                    🎓 Swinburne Project
                  </div>
                )}
              </div>

              <div 
                className={styles.projectContent}
                onClick={() => handleProjectClick(project)}
                style={{ cursor: 'pointer' }}
              >
                <h2 className={styles.projectTitle}>{project.title}</h2>
                
                {/* Swinburne Project Quick Info */}
                {project.swinburne_project_id && (
                  <div className={styles.swinburneQuickInfo}>
                    <div className={styles.quickInfoItem}>
                      <span className={styles.quickInfoLabel}>Unit:</span>
                      <span className={styles.quickInfoValue}>{project.unit_code}</span>
                    </div>
                    <div className={styles.quickInfoItem}>
                      <span className={styles.quickInfoLabel}>Campus:</span>
                      <span className={styles.quickInfoValue}>{project.campus}</span>
                    </div>
                    <div className={styles.quickInfoItem}>
                      <span className={styles.quickInfoLabel}>Status:</span>
                      <span className={styles.quickInfoValue}>{project.project_status}</span>
                    </div>
                    <div className={styles.quickInfoItem}>
                      <span className={styles.quickInfoLabel}>Collaboration:</span>
                      <span className={styles.quickInfoValue}>{project.collaboration_status}</span>
                    </div>
                  </div>
                )}
                
                {project.description && (
                  <p className={styles.projectDescription}>
                    {project.description}
                  </p>
                )}
                
                {project.image_urls && project.image_urls.length > 0 && (
                  <div className={styles.projectImages}>
                    {project.image_urls.map((imageUrl, index) => (
                      <img
                        key={index}
                        src={imageUrl}
                        alt={`${project.title} ${index + 1}`}
                        className={styles.projectImage}
                        loading="lazy"
                      />
                    ))}
                  </div>
                )}
                
                {/* Click to view details hint */}
                <div className={styles.viewDetailsHint}>
                  Click to view full details →
                </div>
              </div>

              <div className={styles.projectActions}>
                {isAuthenticated ? (
                  <LikeButton
                    projectId={project.id}
                    initialLikesCount={project.likes_count || 0}
                    initialIsLiked={project.is_liked || false}
                    onLikeChange={handleLikeChange}
                    size="medium"
                    variant="default"
                  />
                ) : (
                  <button
                    className={styles.likeButton}
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate("/login");
                    }}
                    title="Log in to like projects"
                  >
                    <span className={styles.likeIcon}>🤍</span>
                    <span className={styles.likeCount}>
                      {project.likes_count || 0}
                    </span>
                  </button>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className={styles.noProjects}>
            <p>No projects found. Be the first to share your work!</p>
            <button
              className={styles.createButton}
              onClick={() => navigate("/project-upload")}
            >
              Create Your First Project
            </button>
          </div>
        )}
      </div>

      {hasMore && (
        <div className={styles.loadMoreContainer}>
          <button
            className={styles.loadMoreButton}
            onClick={loadMore}
            disabled={loadingMore}
          >
            {loadingMore ? "Loading..." : "Load More Projects"}
          </button>
        </div>
      )}

      {/* Project Detail Modal */}
      {selectedProject && (
        <ProjectDetailModal
          project={selectedProject}
          isOpen={isModalOpen}
          onClose={closeModal}
          onJoinProject={handleJoinProject}
          currentUserId={currentUserId}
          isOwner={currentUserId && selectedProject.user_id === currentUserId}
          onProjectUpdate={handleProjectUpdate}
        />
      )}
    </div>
  );
};

export default ProjectGallery;
