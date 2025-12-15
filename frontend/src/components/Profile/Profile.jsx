import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../../utils/api";
import styles from "./Profile.module.css";
import default_profile_picture from "../../assets/default-profile-picture.jpeg";
import InvitationManager from "./InvitationManager";
import CollaborationProjects from "./CollaborationProjects";
import LikeButton from "../Common/LikeButton";

const Profile = () => {
  const [profile, setProfile] = useState({
    firstName: "",
    lastName: "",
    userName: "",
    email: "",
    bio: "",
    isProfilePublic: false,
    profilePictureUrl: "",
    followersCount: 0,
    followingCount: 0,
    isVerified: false, // Add verification status
  });
  const [links, setLinks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [skills, setSkills] = useState([]);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [showFollowers, setShowFollowers] = useState(false);
  const [showFollowing, setShowFollowing] = useState(false);
  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProfileData = async () => {
      try {
        const profileRes = await api.get("/profile");
        const profileData = profileRes.data.data.profile;
        const userId = profileData.id;

        // Fetch projects
        const projectsRes = await api.get(`/projects/user/${userId}`);
        
        // Fetch skills
        const skillsRes = await api.get(`/profile/skills/${profileData.userName}`);
        
        // Fetch followers and following counts
        const followersRes = await api.get("/profile/followers");
        const followingRes = await api.get("/profile/following");

        setProfile({
          ...profileData,
          followersCount: followersRes.data.data.count,
          followingCount: followingRes.data.data.count,
          isVerified: profileData.isVerified || false, // Default to false if not set
        });
        setLinks(profileData.links || []);
        setProjects(projectsRes.data.projects || []);
        setSkills(skillsRes.data.data.skills || []);
        setFollowers(followersRes.data.data.followers || []);
        setFollowing(followingRes.data.data.following || []);
      } catch (err) {
        if (err.response?.status === 401) {
          navigate("/login");
        } else {
          setError(err.response?.data?.error?.message || "Failed to load data");
        }
      }
    };

    fetchProfileData();
  }, [navigate]);

  const handleShare = (username) => {
    navigator.clipboard.writeText(`${window.location.origin}/${username}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDeleteProject = async (projectId) => {
    const confirm = window.confirm(
      "Are you sure you want to delete this project?"
    );
    if (!confirm) return;

    try {
      await api.delete(`/projects/${projectId}`);
      setProjects((prev) => prev.filter((proj) => proj.id !== projectId));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete project");
    }
  };


  // Handle followers/following display
  const handleShowFollowers = () => {
    setShowFollowers(true);
    setShowFollowing(false);
  };

  const handleShowFollowing = () => {
    setShowFollowing(true);
    setShowFollowers(false);
  };

  const handleCloseLists = () => {
    setShowFollowers(false);
    setShowFollowing(false);
  };

  // Real-time update function
  const refreshFollowData = async () => {
    try {
      const followersRes = await api.get("/profile/followers");
      const followingRes = await api.get("/profile/following");
      
      setProfile(prev => ({
        ...prev,
        followersCount: followersRes.data.data.count,
        followingCount: followingRes.data.data.count,
      }));
      setFollowers(followersRes.data.data.followers || []);
      setFollowing(followingRes.data.data.following || []);
    } catch (err) {
      console.error("Failed to refresh follow data:", err);
    }
  };

  // Set up real-time updates using polling (can be replaced with WebSocket later)
  useEffect(() => {
    const interval = setInterval(() => {
      refreshFollowData();
    }, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, []);

  return (
    <div className={styles.wrapper}>
      <aside className={styles.sidebar}>
        <img
          src={profile.profilePictureUrl || default_profile_picture}
          alt="Profile"
          className={styles.avatar}
        />
        
        {/* Username with verification badge */}
        <div className={styles.usernameSection}>
          <h2 className={styles.username}>
            @{profile.userName}
            {profile.isVerified && (
              <span className={styles.verifiedBadge} title="Verified Account">
                ✓
              </span>
            )}
          </h2>
          <h3 className={styles.fullName}>
            {profile.firstName} {profile.lastName}
          </h3>
        </div>

        {/* Profile Status */}
        <div className={styles.profileStatus}>
          <span className={`${styles.statusBadge} ${profile.isProfilePublic ? styles.public : styles.private}`}>
            {profile.isProfilePublic ? "Public" : "Private"}
          </span>
        </div>

        {/* Followers/Following Stats */}
        <div className={styles.statsSection}>
          <div className={styles.statItem} onClick={handleShowFollowers}>
            <span className={styles.statNumber}>{profile.followersCount}</span>
            <span className={styles.statLabel}>Followers</span>
          </div>
          <div className={styles.statItem} onClick={handleShowFollowing}>
            <span className={styles.statNumber}>{profile.followingCount}</span>
            <span className={styles.statLabel}>Following</span>
          </div>
        </div>

        <p className={styles.bio}>
          {profile.bio ? (
            <i>{profile.bio}</i>
          ) : (
            <i>Write something about yourself..</i>
          )}
        </p>

        {/* Skills Section */}
        {skills.length > 0 && (
          <div className={styles.skillsSection}>
            <h3 className={styles.skillsHeader}>Skills</h3>
            <div className={styles.skillsList}>
              {skills.map((skill) => (
                <span key={skill.id} className={styles.skillTag}>
                  {skill.skill}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className={styles.actions}>
          <button
            className={styles.button}
            onClick={() => navigate("/edit-profile")}
          >
            Edit Profile
          </button>
          <button className={styles.button} onClick={() => handleShare(profile.userName)}>
            {copied ? "Copied!" : "Share Profile"}
          </button>
        </div>

        {/* Links Section */}
        {links.length > 0 && (
          <>
            <h3 className={styles.linksHeader}>Links</h3>
            <ul className={styles.linkList}>
              {links.map((link) => (
                <li key={link.id}>
                  <a href={link.url} target="_blank" rel="noopener noreferrer">
                    {link.title}
                  </a>
                </li>
              ))}
            </ul>
          </>
        )}
      </aside>

      <main className={styles.mainContent}>
        {error && (
          <div className={styles.errorMessage}>
            {error}
          </div>
        )}

        {/* Followers/Following Modals */}
        {showFollowers && (
          <div className={styles.modalOverlay} onClick={handleCloseLists}>
            <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
              <div className={styles.modalHeader}>
                <h3>Followers</h3>
                <button className={styles.closeButton} onClick={handleCloseLists}>×</button>
              </div>
              <div className={styles.modalContent}>
                {followers.length > 0 ? (
                  <div className={styles.userList}>
                    {followers.map((follower) => (
                      <div key={follower.id} className={styles.userItem}>
                        <img
                          src={follower.profilePictureUrl || default_profile_picture}
                          alt={follower.firstName}
                          className={styles.userAvatar}
                        />
                        <div className={styles.userInfo}>
                          <h4>{follower.firstName} {follower.lastName}</h4>
                          <p>@{follower.userName}</p>
                        </div>
                        <button
                          className={styles.viewProfileButton}
                          onClick={() => navigate(`/${follower.userName}`)}
                        >
                          View Profile
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className={styles.noUsers}>No followers yet</p>
                )}
              </div>
            </div>
          </div>
        )}

        {showFollowing && (
          <div className={styles.modalOverlay} onClick={handleCloseLists}>
            <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
              <div className={styles.modalHeader}>
                <h3>Following</h3>
                <button className={styles.closeButton} onClick={handleCloseLists}>×</button>
              </div>
              <div className={styles.modalContent}>
                {following.length > 0 ? (
                  <div className={styles.userList}>
                    {following.map((user) => (
                      <div key={user.id} className={styles.userItem}>
                        <img
                          src={user.profilePictureUrl || default_profile_picture}
                          alt={user.firstName}
                          className={styles.userAvatar}
                        />
                        <div className={styles.userInfo}>
                          <h4>{user.firstName} {user.lastName}</h4>
                          <p>@{user.userName}</p>
                        </div>
                        <button
                          className={styles.viewProfileButton}
                          onClick={() => navigate(`/${user.userName}`)}
                        >
                          View Profile
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className={styles.noUsers}>Not following anyone yet</p>
                )}
              </div>
            </div>
          </div>
        )}
        
        {/* Invitation Manager */}
        <InvitationManager />
        
        {/* Collaboration Projects */}
        <CollaborationProjects />
        
        <div className={styles.projectsHeader}>
          <h2>My Projects</h2>
          <div className={styles.projectActions}>
            <button
              className={styles.galleryButton}
              onClick={() => navigate("/project-gallery")}
            >
              View Gallery
            </button>
            <button
              className={styles.createButton}
              onClick={() => navigate("/template-select")}
            >
              Create Project
            </button>
          </div>
        </div>

        {projects.length > 0 ? (
          <div className={styles.projectsGrid}>
            {projects.map((project) => (
              <div key={project.id} className={styles.projectCard}>
                {project.image_urls?.length > 0 && (
                  <div className={styles.projectImages}>
                    {project.image_urls.map((imageUrl, index) => (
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
                  <h3>{project.title}</h3>
                  <p className={styles.projectDescription}>
                    {project.description || "No description"}
                  </p>
                  <div className={styles.projectMeta}>
                    <span>
                      {new Date(project.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  
                 
                  
                  <button
                    className={styles.deleteProjectButton}
                    onClick={() => handleDeleteProject(project.id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className={styles.noProjects}>
            <p>You haven't created any projects yet.</p>
            <button
              className={styles.createButton}
              onClick={() => navigate("/project-upload")}
            >
              Create Your First Project
            </button>
          </div>
        )}
      </main>
    </div>
  );
};

export default Profile;
