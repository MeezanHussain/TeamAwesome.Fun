import { useState, useEffect } from 'react';
import api from '../../../utils/api';
import styles from './LikeButton.module.css';

const LikeButton = ({ 
  projectId, 
  initialLikesCount = 0, 
  initialIsLiked = false, 
  onLikeChange = null,
  size = 'medium', // 'small', 'medium', 'large'
  variant = 'default' // 'default', 'compact', 'minimal'
}) => {
  const [isLiked, setIsLiked] = useState(initialIsLiked);
  const [likesCount, setLikesCount] = useState(initialLikesCount);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Update state when props change
  useEffect(() => {
    setIsLiked(initialIsLiked);
    setLikesCount(initialLikesCount);
  }, [initialIsLiked, initialLikesCount]);

  const handleLike = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (isLoading) return;

    try {
      setIsLoading(true);
      setError('');
      
      const response = await api.post(`/projects/${projectId}/like`);
      const { liked } = response.data;
      
      // Update local state
      setIsLiked(liked);
      setLikesCount(prev => liked ? prev + 1 : Math.max(0, prev - 1));
      
      // Notify parent component if callback provided
      if (onLikeChange) {
        onLikeChange({
          projectId,
          isLiked: liked,
          likesCount: liked ? likesCount + 1 : Math.max(0, likesCount - 1)
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update like');
      console.error('Like error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const getSizeClass = () => {
    switch (size) {
      case 'small': return styles.small;
      case 'large': return styles.large;
      default: return styles.medium;
    }
  };

  const getVariantClass = () => {
    switch (variant) {
      case 'compact': return styles.compact;
      case 'minimal': return styles.minimal;
      default: return styles.default;
    }
  };

  return (
    <div className={styles.likeButtonContainer}>
      <button
        className={`${styles.likeButton} ${getSizeClass()} ${getVariantClass()} ${isLiked ? styles.liked : ''} ${isLoading ? styles.loading : ''}`}
        onClick={handleLike}
        disabled={isLoading}
        title={isLiked ? 'Unlike this project' : 'Like this project'}
      >
        <span className={styles.likeIcon}>
          {isLiked ? '❤️' : '🤍'}
        </span>
        <span className={styles.likeCount}>
          {likesCount}
        </span>
        {isLoading && <span className={styles.loadingSpinner}>⟳</span>}
      </button>
      
      {error && (
        <div className={styles.errorMessage}>
          {error}
        </div>
      )}
    </div>
  );
};

export default LikeButton;
