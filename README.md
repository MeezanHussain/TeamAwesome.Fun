# 🚀 TeamAwesome.Fun – Student Social Media Platform

A comprehensive full-stack student networking platform with **React (Vite)** frontend, **Node.js + Express** backend, **PostgreSQL** database, and **AWS S3 mock via LocalStack**, all containerized using Docker.

## ✨ Key Features

- 🎓 **Swinburne University Integration**: Academic project management with unit codes, semesters, and collaboration features
- 👥 **Student Networking**: Connect with peers, follow users, and build professional relationships
- 📁 **Project Showcase**: Upload and display projects with rich media support
- 🤝 **Collaboration System**: Join projects, manage teams, and track progress
- 📊 **Project Management**: Status tracking, progress monitoring, and milestone management
- 📄 **PDF Export**: Generate detailed project reports and summaries
- ❤️ **Social Features**: Like projects, follow users, and engage with content
- 🔐 **Authentication**: Secure login/signup with JWT tokens
- 📱 **Responsive Design**: Mobile-first design with beautiful animations

---

## 🆕 Recent Updates & Features

### Latest Improvements (2024)
- ✅ **PDF Export System**: Generate detailed project reports with jsPDF integration
- ✅ **Project Status Management**: Interactive status and progress tracking for collaboration projects
- ✅ **Real-time Synchronization**: Project updates sync across all views (Gallery, Profile, etc.)
- ✅ **Enhanced UI/UX**: Removed pencil icons, made status/progress directly clickable
- ✅ **Reusable Components**: Unified LikeButton component used across the platform
- ✅ **Permission System**: Robust access control for project owners and members
- ✅ **Data Validation**: Comprehensive backend validation for all project updates
- ✅ **Error Handling**: Improved error messages and user feedback throughout the app

### Key Technical Achievements
- 🔄 **State Synchronization**: Implemented callback system for real-time data updates
- 🎨 **Component Architecture**: Created reusable, maintainable React components
- 🔐 **Security Enhancements**: Strengthened permission checks and data validation
- 📱 **Responsive Design**: Optimized for all screen sizes and devices
- ⚡ **Performance**: Optimized API calls and reduced unnecessary re-renders

---

## ⚙️ Prerequisites before setup

Ensure the following are installed:

- [Docker Desktop](https://www.docker.com/products/docker-desktop)
- [Git](https://git-scm.com/)
- (Optional) [Node.js >=16.x](https://nodejs.org/) — only required if running outside Docker

---

## 📦 Setup Instructions

1. **Clone the Repository**

   ```bash
   git clone https://github.com/BusyBitsRocks/teamawesome.fun_t4.git
   cd teamawesome.fun_t4
   ```

2. **Create Environment File**

   ```bash
   cp backend/.env.example backend/.env
   ```

3. **Update `.env` (if needed)**  
   The provided `.env` is pre-configured for development using Docker + LocalStack.  
   AWS credentials and S3 bucket are emulated using LocalStack.

4. **Start All Services**
   ```bash
   docker-compose up --build
   ```

---

## 🔗 Application URLs

| Service     | URL                             | Description                  |
| ----------- | ------------------------------- | ---------------------------- |
| Frontend    | http://localhost:5173           | React (Vite) Frontend        |
| Backend API | http://localhost:3000           | Node.js + Express API        |
| LocalStack  | http://localhost:4566           | AWS S3 Mock (via LocalStack) |
| PostgreSQL  | Host: `localhost`, Port: `5432` | PostgreSQL DB (Docker only)  |

---

## 📂 Project Structure

```
teamawesome.fun_t4/
├── backend/                    # Express API Server
│   ├── controllers/           # API route handlers
│   │   ├── authController.js  # Authentication logic
│   │   ├── projectController.js # Project management
│   │   ├── swinburneProjectController.js # Academic projects
│   │   ├── collaborationController.js # Team collaboration
│   │   └── profileController.js # User profiles
│   ├── db/                    # Database configuration
│   │   ├── db.js             # Database connection
│   │   ├── schema.sql        # Main database schema
│   │   └── swinburne_schema.sql # Academic project schema
│   ├── middleware/            # Express middleware
│   ├── routes/               # API routes
│   ├── utils/                # Utility functions
│   └── .env                  # Environment configuration
├── frontend/                  # React Frontend (Vite)
│   ├── src/
│   │   ├── components/       # React components
│   │   │   ├── Auth/         # Authentication components
│   │   │   ├── Profile/      # User profile components
│   │   │   ├── SwinburneProject/ # Academic project components
│   │   │   ├── Common/       # Reusable components
│   │   │   └── Landing/      # Landing page components
│   │   ├── services/         # API services
│   │   │   └── pdfService.js # PDF generation service
│   │   ├── utils/            # Frontend utilities
│   │   └── assets/           # Static assets
│   └── package.json          # Frontend dependencies
├── docker-compose.yml        # Docker Compose configuration
└── README.md                 # Project documentation
```

---

## 🐳 Useful Docker Commands

```bash
# 🛑 Stop and remove containers + volumes
docker-compose down -v

# 🧹 Remove all unused Docker volumes
docker volume prune -f

# 🚀 Rebuild and start everything
docker-compose up --build

# 🔁 Start in background (detached mode)
docker-compose up -d

# 🧼 Remove stopped containers/images/networks/volumes (careful!)
docker system prune -a

# 🐚 Open a shell inside a container (e.g., backend)
docker exec -it teamawesomefun_t4-backend-1 sh
```

---

## 🧪 LocalStack Notes

- **LocalStack** emulates AWS S3 for development and testing.
- The following environment variables are used to interface with LocalStack:
  ```env
  DEV_S3_ENDPOINT=http://localstack:4566
  DEV_S3_BUCKET_NAME=teamawesome-bucket
  AWS_ACCESS_KEY_ID=test
  AWS_SECRET_ACCESS_KEY=test
  AWS_REGION=us-east-1
  ```

✅ This setup does **not** require a real AWS account during development.

---

## 🎯 Core Functionality

### Authentication & User Management
- **JWT-based Authentication**: Secure login/signup with token-based sessions
- **User Profiles**: Complete profile management with bio, skills, and social links
- **Follow System**: Follow/unfollow users to build your network
- **Profile Customization**: Upload profile pictures and customize your presence

### Project Management
- **Regular Projects**: Create and showcase personal projects with images
- **Swinburne Academic Projects**: Specialized project type for university coursework
- **Project Collaboration**: Join projects, manage teams, and track contributions
- **Status Tracking**: Monitor project progress with visual progress bars
- **PDF Export**: Generate comprehensive project reports and summaries

### Social Features
- **Project Gallery**: Browse and discover projects from the community
- **Like System**: Show appreciation for projects with a unified like system
- **Comments & Feedback**: Engage with project creators and collaborators
- **Search & Discovery**: Find projects and users based on interests and skills

### Academic Integration
- **Unit Code Management**: Link projects to specific university units
- **Semester Tracking**: Organize projects by academic periods
- **Campus Support**: Multi-campus project visibility (Hawthorn, Sarawak, Online)
- **Instructor Integration**: Connect with course instructors and teaching staff

---

## 🧠 Development Tips

- **Hot Reload**: Backend code hot-reloads using `npm start` with volume binding
- **Frontend Dev Server**: Vite dev server accessible at `http://localhost:5173`
- **LocalStack S3**: Simulates AWS S3 access — use `aws-sdk` or Postman to verify uploads
- **Database Access**: Connect to PostgreSQL using `localhost:5432` from host machine
- **API Testing**: Use Postman or curl to test API endpoints at `http://localhost:3000`

---

## 🔧 Technology Stack

### Frontend
- **React 18** with Vite for fast development
- **Framer Motion** for smooth animations
- **CSS Modules** for component styling
- **React Router** for navigation
- **jsPDF** for PDF generation

### Backend
- **Node.js** with Express.js framework
- **PostgreSQL** for data persistence
- **JWT** for authentication
- **bcrypt** for password hashing
- **Multer** for file uploads

### Infrastructure
- **Docker** for containerization
- **Docker Compose** for multi-service orchestration
- **LocalStack** for AWS S3 emulation
- **Nginx** for reverse proxy (production)

---

## 📋 API Endpoints

### Authentication
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/verify` - Token verification

### Projects
- `GET /api/projects/gallery` - Get project gallery
- `POST /api/projects` - Create new project
- `GET /api/projects/:id` - Get project details
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project

### Swinburne Projects
- `GET /api/swinburne-projects` - Get academic projects
- `POST /api/swinburne-projects` - Create academic project
- `PUT /api/swinburne-projects/:id` - Update academic project
- `GET /api/swinburne-projects/team-finder` - Find team members

### Collaboration
- `POST /api/collaboration/projects/:id/join` - Join project
- `DELETE /api/collaboration/projects/:id/leave` - Leave project
- `GET /api/collaboration/projects` - Get user's collaborations

### Social Features
- `POST /api/projects/:id/like` - Like/unlike project
- `POST /api/profile/:username/follow` - Follow/unfollow user
- `GET /api/profile/followers` - Get followers
- `GET /api/profile/following` - Get following

---
