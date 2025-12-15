import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
// eslint-disable-next-line no-unused-vars
import { motion } from "framer-motion";
import { 
  Users, 
  Code, 
  Heart, 
  Star, 
  ArrowRight, 
  Sparkles, 
  Globe, 
  Zap,
  Rocket
} from "lucide-react";
import { getCookie } from "../../../utils/cookie";
import styles from "./WelcomeLanding.module.css";

const WelcomeLanding = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Check authentication status
    const token = getCookie("token");
    setIsAuthenticated(!!token);
  }, []);


  return (
    <div className={styles.container}>
      {/* Hero Welcome Section */}
      <motion.div 
        className={styles.heroSection}
        initial={{ opacity: 0, y: 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
      >
        <div className={styles.heroBackground}>
          <div className={styles.gradientOverlay}></div>
          <div className={styles.floatingShapes}>
            <motion.div 
              className={styles.shape1}
              animate={{ 
                y: [0, -20, 0],
                rotate: [0, 180, 360]
              }}
              transition={{ 
                duration: 8, 
                repeat: Infinity, 
                ease: "easeInOut" 
              }}
            />
            <motion.div 
              className={styles.shape2}
              animate={{ 
                y: [0, 20, 0],
                rotate: [360, 180, 0]
              }}
              transition={{ 
                duration: 10, 
                repeat: Infinity, 
                ease: "easeInOut" 
              }}
            />
            <motion.div 
              className={styles.shape3}
              animate={{ 
                x: [0, 15, 0],
                scale: [1, 1.2, 1]
              }}
              transition={{ 
                duration: 6, 
                repeat: Infinity, 
                ease: "easeInOut" 
              }}
            />
          </div>
        </div>

        <div className={styles.heroContent}>
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className={styles.logoContainer}
          >
            <div className={styles.logo}>
              <Rocket className={styles.rocketIcon} />
              <span className={styles.logoText}>TeamAwesome</span>
            </div>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className={styles.heroTitle}
          >
            Welcome to the Future of
            <span className={styles.highlight}> Student Networking</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className={styles.heroSubtitle}
          >
            Connect, collaborate, and showcase your projects in the most innovative 
            student social media platform. Where creativity meets opportunity.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className={styles.heroStats}
          >
            <div className={styles.statItem}>
              <Users className={styles.statIcon} />
              <span className={styles.statNumber}>500+</span>
              <span className={styles.statLabel}>Students</span>
            </div>
            <div className={styles.statItem}>
              <Code className={styles.statIcon} />
              <span className={styles.statNumber}>1000+</span>
              <span className={styles.statLabel}>Projects</span>
            </div>
            <div className={styles.statItem}>
              <Heart className={styles.statIcon} />
              <span className={styles.statNumber}>5000+</span>
              <span className={styles.statLabel}>Connections</span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1.0 }}
            className={styles.heroActions}
          >
            {!isAuthenticated ? (
              <>
                <button 
                  className={styles.primaryButton}
                  onClick={() => navigate("/signup")}
                >
                  <Sparkles className={styles.buttonIcon} />
                  Get Started Free
                </button>
                <button 
                  className={styles.secondaryButton}
                  onClick={() => navigate("/login")}
                >
                  <Globe className={styles.buttonIcon} />
                  Sign In
                </button>
              </>
            ) : (
              <button 
                className={styles.primaryButton}
                onClick={() => navigate("/profile")}
              >
                <Zap className={styles.buttonIcon} />
                Go to My Profile
              </button>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 1.5 }}
            className={styles.scrollIndicator}
          >
          </motion.div>
        </div>
      </motion.div>

      {/* Features Section */}
      <motion.section 
        className={styles.featuresSection}
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        viewport={{ once: true }}
      >
        <div className={styles.featuresContainer}>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className={styles.featuresTitle}
          >
            Why Choose TeamAwesome?
          </motion.h2>
          
          <div className={styles.featuresGrid}>
            {[
              {
                icon: <Users className={styles.featureIcon} />,
                title: "Student-Focused",
                description: "Built specifically for students to showcase their academic and personal projects"
              },
              {
                icon: <Code className={styles.featureIcon} />,
                title: "Project Showcase",
                description: "Display your work with beautiful galleries and detailed descriptions"
              },
              {
                icon: <Heart className={styles.featureIcon} />,
                title: "Smart Networking",
                description: "Connect with like-minded students and industry professionals"
              },
              {
                icon: <Star className={styles.featureIcon} />,
                title: "Recognition",
                description: "Get feedback, likes, and recognition for your innovative projects"
              }
            ].map((feature, index) => (
              <motion.div
                key={index}
                className={styles.featureCard}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: index * 0.1 }}
                viewport={{ once: true }}
                whileHover={{ y: -10, scale: 1.05 }}
              >
                <div className={styles.featureIconContainer}>
                  {feature.icon}
                </div>
                <h3 className={styles.featureTitle}>{feature.title}</h3>
                <p className={styles.featureDescription}>{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.section>


      {/* CTA Section */}
      <motion.section 
        className={styles.ctaSection}
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        viewport={{ once: true }}
      >
        <div className={styles.ctaContainer}>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className={styles.ctaTitle}
          >
            Ready to Showcase Your Projects?
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            viewport={{ once: true }}
            className={styles.ctaDescription}
          >
            Join thousands of students who are already building their professional network 
            and showcasing their amazing work on TeamAwesome.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
            viewport={{ once: true }}
            className={styles.ctaActions}
          >
            {!isAuthenticated ? (
              <>
                <button 
                  className={styles.ctaPrimaryButton}
                  onClick={() => navigate("/signup")}
                >
                  <ArrowRight className={styles.buttonIcon} />
                  Start Building Your Portfolio
                </button>
                <button 
                  className={styles.ctaSecondaryButton}
                  onClick={() => navigate("/login")}
                >
                  Already have an account? Sign In
                </button>
              </>
            ) : (
              <button 
                className={styles.ctaPrimaryButton}
                onClick={() => navigate("/project-upload")}
              >
                <Rocket className={styles.buttonIcon} />
                Upload Your Next Project
              </button>
            )}
          </motion.div>
        </div>
      </motion.section>
    </div>
  );
};

export default WelcomeLanding;
