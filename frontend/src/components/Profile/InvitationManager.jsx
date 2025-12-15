import { useState, useEffect } from "react";
import api from "../../../utils/api";
import styles from "./InvitationManager.module.css";

const InvitationManager = () => {
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [processing, setProcessing] = useState({});

  useEffect(() => {
    fetchInvitations();
  }, []);

  const fetchInvitations = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await api.get("/collaboration/invitations");
      setInvitations(response.data.invitations);
    } catch (err) {
      setError("Failed to fetch invitations");
      console.error("Error fetching invitations:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptInvitation = async (invitationId) => {
    try {
      setProcessing(prev => ({ ...prev, [invitationId]: 'accepting' }));
      setError("");
      
      await api.post(`/collaboration/invitations/${invitationId}/accept`);
      
      // Remove the accepted invitation from the list
      setInvitations(prev => prev.filter(inv => inv.id !== invitationId));
      
      // Trigger a page refresh to show the new collaboration project
      window.location.reload();
      
    } catch (err) {
      setError(err.response?.data?.message || "Failed to accept invitation");
    } finally {
      setProcessing(prev => ({ ...prev, [invitationId]: false }));
    }
  };

  const handleRejectInvitation = async (invitationId) => {
    try {
      setProcessing(prev => ({ ...prev, [invitationId]: 'rejecting' }));
      setError("");
      
      await api.post(`/collaboration/invitations/${invitationId}/reject`);
      
      // Remove the rejected invitation from the list
      setInvitations(prev => prev.filter(inv => inv.id !== invitationId));
      
    } catch (err) {
      setError(err.response?.data?.message || "Failed to reject invitation");
    } finally {
      setProcessing(prev => ({ ...prev, [invitationId]: false }));
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-AU', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loadingContainer}>
          <div className={styles.loadingSpinner}></div>
          <p>Loading invitations...</p>
        </div>
      </div>
    );
  }

  if (invitations.length === 0) {
    return (
      <div className={styles.container}>
        <h3 className={styles.title}>Project Invitations</h3>
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>📧</div>
          <h4>No pending invitations</h4>
          <p>You don't have any pending project invitations at the moment.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <h3 className={styles.title}>Project Invitations ({invitations.length})</h3>
      
      {error && (
        <div className={styles.errorMessage}>
          {error}
        </div>
      )}

      <div className={styles.invitationsList}>
        {invitations.map((invitation) => (
          <div key={invitation.id} className={styles.invitationCard}>
            <div className={styles.invitationHeader}>
              <div className={styles.inviterInfo}>
                <img
                  src={invitation.inviterProfilePicture || '/default-profile-picture.jpeg'}
                  alt="Inviter"
                  className={styles.inviterAvatar}
                />
                <div className={styles.inviterDetails}>
                  <h4 className={styles.inviterName}>{invitation.inviterName}</h4>
                  <p className={styles.inviterUsername}>@{invitation.inviterUsername}</p>
                </div>
              </div>
              <div className={styles.invitationDate}>
                {formatDate(invitation.invitedAt)}
              </div>
            </div>

            <div className={styles.projectInfo}>
              <h5 className={styles.projectTitle}>{invitation.projectTitle}</h5>
              <p className={styles.projectDescription}>{invitation.projectDescription}</p>
              
              {invitation.unitCode && (
                <div className={styles.projectDetails}>
                  <span className={styles.detailItem}>
                    <strong>Unit:</strong> {invitation.unitCode} - {invitation.unitName}
                  </span>
                  {invitation.campus && (
                    <span className={styles.detailItem}>
                      <strong>Campus:</strong> {invitation.campus}
                    </span>
                  )}
                  {invitation.projectType && (
                    <span className={styles.detailItem}>
                      <strong>Type:</strong> {invitation.projectType}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className={styles.invitationActions}>
              <button
                className={styles.acceptButton}
                onClick={() => handleAcceptInvitation(invitation.id)}
                disabled={processing[invitation.id]}
              >
                {processing[invitation.id] === 'accepting' ? 'Accepting...' : 'Accept Invitation'}
              </button>
              <button
                className={styles.rejectButton}
                onClick={() => handleRejectInvitation(invitation.id)}
                disabled={processing[invitation.id]}
              >
                {processing[invitation.id] === 'rejecting' ? 'Rejecting...' : 'Reject'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default InvitationManager;
