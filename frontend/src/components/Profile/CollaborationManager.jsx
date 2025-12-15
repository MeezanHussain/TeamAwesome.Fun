import { useState, useEffect, useCallback } from "react";
import api from "../../../utils/api";
import styles from "./CollaborationManager.module.css";

const CollaborationManager = ({ projectId, isOwner, onStatusChange }) => {
  const [collaborators, setCollaborators] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [collaborationStatus, setCollaborationStatus] = useState("Open");
  const [updating, setUpdating] = useState(false);
  const [inviteUsername, setInviteUsername] = useState("");
  const [inviting, setInviting] = useState(false);
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  // const [invitationStatus, setInvitationStatus] = useState({});
  const [successMessage, setSuccessMessage] = useState("");
  const [pendingInvitations, setPendingInvitations] = useState([]);

  const fetchCollaborators = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get(`/collaboration/projects/${projectId}/collaborators`);
      setCollaborators(response.data.collaborators);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load collaborators");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  const fetchPendingInvitations = useCallback(async () => {
    try {
      const response = await api.get(`/collaboration/projects/${projectId}/pending-invitations`);
      setPendingInvitations(response.data.invitations || []);
    } catch (err) {
      console.error("Failed to fetch pending invitations:", err);
    }
  }, [projectId]);

  useEffect(() => {
    if (projectId) {
      fetchCollaborators();
      if (isOwner) {
        fetchPendingInvitations();
      }
    }
  }, [projectId, isOwner, fetchCollaborators, fetchPendingInvitations]);

  const handleStatusChange = async (newStatus) => {
    try {
      setUpdating(true);
      await api.put(`/collaboration/projects/${projectId}/collaboration-status`, {
        collaboration_status: newStatus
      });
      setCollaborationStatus(newStatus);
      if (onStatusChange) {
        onStatusChange(newStatus);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update status");
    } finally {
      setUpdating(false);
    }
  };

  const handleRemoveCollaborator = async (collaboratorId, collaboratorName) => {
    if (!window.confirm(`Are you sure you want to remove ${collaboratorName} from this project?`)) {
      return;
    }

    try {
      await api.delete(`/collaboration/projects/${projectId}/collaborators/${collaboratorId}`);
      setCollaborators(prev => prev.filter(c => c.id !== collaboratorId));
    } catch (err) {
      setError(err.response?.data?.message || "Failed to remove collaborator");
    }
  };

  const searchUsers = async (query) => {
    if (query.length < 2) {
      setSearchResults([]);
      setShowSuggestions(false);
      return;
    }

    try {
      setSearching(true);
      const response = await api.get(`/collaboration/search-users?query=${encodeURIComponent(query)}`);
      setSearchResults(response.data.users);
      setShowSuggestions(true);
    } catch (err) {
      console.error("Search failed:", err);
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleUsernameChange = (e) => {
    const value = e.target.value;
    setInviteUsername(value);
    searchUsers(value);
  };

  const handleUserSelect = (user) => {
    setInviteUsername(`@${user.userName}`);
    setShowSuggestions(false);
    setSearchResults([]);
  };

  const handleSendInvitation = async (e) => {
    e.preventDefault();
    if (!inviteUsername.trim()) return;

    const username = inviteUsername.trim();
    // const cleanUsername = username.startsWith('@') ? username.slice(1) : username;

    try {
      setInviting(true);
      setError("");
      setSuccessMessage("");
      
      const response = await api.post(`/collaboration/projects/${projectId}/invite`, {
        username: username
      });
      
      // Show success message
      setSuccessMessage(response.data.message || "Invitation sent successfully!");
      
      // Update invitation status
      // setInvitationStatus(prev => ({
      //   ...prev,
      //   [cleanUsername]: 'sent'
      // }));
      
      setInviteUsername("");
      setShowInviteForm(false);
      setShowSuggestions(false);
      setSearchResults([]);
      fetchCollaborators(); // Refresh the list
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (err) {
      let errorMessage = "Failed to send invitation";
      
      // Handle specific error cases with better messages
      if (err.response?.data?.code === 'INVITATION_PENDING') {
        errorMessage = "Invitation already sent to this user";
      } else if (err.response?.data?.code === 'ALREADY_MEMBER') {
        errorMessage = "User is already a member of this project";
      } else if (err.response?.data?.code === 'USER_NOT_FOUND') {
        errorMessage = "User not found. Please check the username and try again";
      } else if (err.response?.data?.message) {
        errorMessage = err.response.data.message;
      }
      
      setError(errorMessage);
    } finally {
      setInviting(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Open': return '#10b981';
      case 'Closed': return '#ef4444';
      case 'Invite Only': return '#f59e0b';
      default: return '#6b7280';
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'Owner': return '#1e40af';
      case 'Admin': return '#7c3aed';
      case 'Member': return '#059669';
      case 'Viewer': return '#6b7280';
      default: return '#6b7280';
    }
  };

  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className={styles.loadingSpinner}></div>
        <p>Loading collaborators...</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <h3 className={styles.title}>Collaboration Management</h3>
      
        {error && (
          <div className={styles.errorMessage}>
            {error}
          </div>
        )}
        
        {successMessage && (
          <div className={styles.successMessage}>
            {successMessage}
          </div>
        )}

      {/* Collaboration Status Control */}
      {isOwner && (
        <div className={styles.statusSection}>
          <h4>Collaboration Status</h4>
          <div className={styles.statusControls}>
            {['Open', 'Closed', 'Invite Only'].map((status) => (
              <button
                key={status}
                className={`${styles.statusButton} ${
                  collaborationStatus === status ? styles.active : ''
                }`}
                onClick={() => handleStatusChange(status)}
                disabled={updating}
                style={{
                  backgroundColor: collaborationStatus === status 
                    ? getStatusColor(status) 
                    : '#f3f4f6',
                  color: collaborationStatus === status ? 'white' : '#374151'
                }}
              >
                {status}
              </button>
            ))}
          </div>
          <p className={styles.statusDescription}>
            {collaborationStatus === 'Open' && "Anyone can join this project"}
            {collaborationStatus === 'Closed' && "No new members can join this project"}
            {collaborationStatus === 'Invite Only' && "Only invited users can join this project"}
          </p>
        </div>
      )}

      {/* Collaborators List */}
      <div className={styles.collaboratorsSection}>
        <h4>Team Members ({collaborators.length})</h4>
        
        {collaborators.length > 0 ? (
          <div className={styles.collaboratorsList}>
            {collaborators.map((collaborator) => (
              <div key={collaborator.id} className={styles.collaboratorItem}>
                <div className={styles.collaboratorInfo}>
                  <img
                    src={collaborator.profile_picture_url || '/default-profile-picture.jpeg'}
                    alt="Profile"
                    className={styles.collaboratorAvatar}
                  />
                  <div className={styles.collaboratorDetails}>
                    <h5 className={styles.collaboratorName}>
                      {collaborator.first_name} {collaborator.last_name}
                    </h5>
                    <p className={styles.collaboratorUsername}>
                      @{collaborator.user_name}
                    </p>
                    <span 
                      className={styles.roleBadge}
                      style={{ backgroundColor: getRoleColor(collaborator.role) }}
                    >
                      {collaborator.role}
                    </span>
                  </div>
                </div>
                
                <div className={styles.collaboratorActions}>
                  <span className={styles.joinedDate}>
                    Joined {new Date(collaborator.joined_at).toLocaleDateString()}
                  </span>
                  
                  {isOwner && collaborator.role !== 'Owner' && (
                    <button
                      className={styles.removeButton}
                      onClick={() => handleRemoveCollaborator(
                        collaborator.id, 
                        `${collaborator.first_name} ${collaborator.last_name}`
                      )}
                      title="Remove from project"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className={styles.noCollaborators}>
            <p>No collaborators yet</p>
          </div>
        )}

        {/* Pending Invitations */}
        {isOwner && pendingInvitations.length > 0 && (
          <div className={styles.pendingInvitationsSection}>
            <h4>Pending Invitations ({pendingInvitations.length})</h4>
            <div className={styles.pendingInvitationsList}>
              {pendingInvitations.map((invitation) => (
                <div key={invitation.id} className={styles.pendingInvitationItem}>
                  <img
                    src={invitation.profilePictureUrl || '/default-profile-picture.jpeg'}
                    alt="User"
                    className={styles.pendingInvitationAvatar}
                  />
                  <div className={styles.pendingInvitationInfo}>
                    <div className={styles.pendingInvitationName}>
                      {invitation.firstName} {invitation.lastName}
                    </div>
                    <div className={styles.pendingInvitationUsername}>
                      @{invitation.userName}
                    </div>
                  </div>
                  <div className={styles.pendingInvitationStatus}>
                    Pending
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Invite Form */}
        {isOwner && (collaborationStatus === 'Invite Only' || collaborationStatus === 'Open') && (
          <div className={styles.inviteSection}>
            <h4>Invite Users</h4>
            {!showInviteForm ? (
              <button
                className={styles.inviteButton}
                onClick={() => setShowInviteForm(true)}
              >
                + Invite User
              </button>
            ) : (
              <form onSubmit={handleSendInvitation} className={styles.inviteForm}>
                <div className={styles.inviteInputGroup}>
                  <div className={styles.searchContainer}>
                    <input
                      type="text"
                      placeholder="Search users by name or username..."
                      value={inviteUsername}
                      onChange={handleUsernameChange}
                      className={styles.inviteInput}
                      required
                      autoComplete="off"
                    />
                    {searching && (
                      <div className={styles.searchingIndicator}>
                        <div className={styles.spinner}></div>
                      </div>
                    )}
                    {showSuggestions && searchResults.length > 0 && (
                      <div className={styles.suggestions}>
                        {searchResults.map((user) => (
                          <div
                            key={user.id}
                            className={styles.suggestionItem}
                            onClick={() => handleUserSelect(user)}
                          >
                            <img
                              src={user.profilePictureUrl || '/default-profile-picture.jpeg'}
                              alt="Profile"
                              className={styles.suggestionAvatar}
                            />
                            <div className={styles.suggestionInfo}>
                              <div className={styles.suggestionName}>
                                {user.firstName} {user.lastName}
                              </div>
                              <div className={styles.suggestionUsername}>
                                @{user.userName}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  <button
                    type="submit"
                    className={styles.sendInviteButton}
                    disabled={inviting || !inviteUsername.trim()}
                  >
                    {inviting ? 'Sending...' : 'Send Invite'}
                  </button>
                  <button
                    type="button"
                    className={styles.cancelInviteButton}
                    onClick={() => {
                      setShowInviteForm(false);
                      setInviteUsername("");
                      setShowSuggestions(false);
                      setSearchResults([]);
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default CollaborationManager;
