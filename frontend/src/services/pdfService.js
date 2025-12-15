import jsPDF from 'jspdf';
import 'jspdf-autotable';

class PDFService {
  static generateCollaborationProjectPDF(project) {
    const doc = new jsPDF();
    
    // Set up fonts and colors
    const primaryColor = [102, 126, 234]; // #667eea
    const textColor = [45, 55, 72]; // #2d3748
    const lightGray = [113, 128, 150]; // #718096
    
    // Header
    doc.setFillColor(...primaryColor);
    doc.rect(0, 0, 210, 30, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('Team Awesome', 20, 20);
    
    doc.setFontSize(16);
    doc.setFont('helvetica', 'normal');
    doc.text('Collaboration Project Report', 20, 35);
    
    // Project Title
    doc.setTextColor(...textColor);
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text(project.title, 20, 55);
    
    // Project Description
    if (project.description && project.description !== 'No description') {
      doc.setFontSize(12);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...lightGray);
      
      const descriptionLines = doc.splitTextToSize(project.description, 170);
      doc.text(descriptionLines, 20, 70);
    }
    
    let yPosition = 90;
    
    // Owner Information
    doc.setFillColor(245, 247, 250);
    doc.rect(20, yPosition, 170, 25, 'F');
    
    doc.setTextColor(...textColor);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Project Owner', 25, yPosition + 10);
    
    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text(`${project.owner?.firstName || 'N/A'} ${project.owner?.lastName || 'N/A'}`, 25, yPosition + 20);
    doc.setTextColor(...lightGray);
    doc.text(`@${project.owner?.username || 'N/A'}`, 25, yPosition + 25);
    
    yPosition += 40;
    
    // Swinburne Project Details
    if (project.swinburneProject) {
      doc.setFillColor(254, 243, 199); // Light yellow background
      doc.rect(20, yPosition, 170, 60, 'F');
      
      doc.setTextColor(146, 64, 14); // Dark yellow text
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text('🎓 Academic Details', 25, yPosition + 15);
      
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(45, 55, 72);
      
      const academicDetails = [
        `Unit Code: ${project.swinburneProject.unitCode || 'N/A'}`,
        `Unit Name: ${project.swinburneProject.unitName || 'N/A'}`,
        `Semester: ${project.swinburneProject.semester || 'N/A'}`,
        `Academic Year: ${project.swinburneProject.academicYear || 'N/A'}`,
        `Campus: ${project.swinburneProject.campus || 'N/A'}`,
        `Project Type: ${project.swinburneProject.projectType || 'N/A'}`,
        `Assessment Weight: ${project.swinburneProject.assessmentWeight || 'N/A'}`,
        `Due Date: ${project.swinburneProject.dueDate ? new Date(project.swinburneProject.dueDate).toLocaleDateString() : 'N/A'}`
      ];
      
      academicDetails.forEach((detail, index) => {
        doc.text(detail, 25, yPosition + 25 + (index * 6));
      });
      
      yPosition += 80;
    }
    
    // Project Statistics
    doc.setFillColor(240, 253, 244); // Light green background
    doc.rect(20, yPosition, 170, 30, 'F');
    
    doc.setTextColor(22, 101, 52); // Dark green text
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Project Statistics', 25, yPosition + 10);
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(45, 55, 72);
    
    const stats = [
      `Likes: ${project.likesCount || 0}`,
      `Joined Date: ${project.joinedAt ? new Date(project.joinedAt).toLocaleDateString() : 'N/A'}`,
      `Created Date: ${project.createdAt ? new Date(project.createdAt).toLocaleDateString() : 'N/A'}`,
      `Collaborator Role: ${project.collaboratorRole || 'Member'}`
    ];
    
    stats.forEach((stat, index) => {
      doc.text(stat, 25, yPosition + 20 + (index * 6));
    });
    
    yPosition += 50;
    
    // Project Status
    if (project.swinburneProject) {
      doc.setFillColor(239, 246, 255); // Light blue background
      doc.rect(20, yPosition, 170, 30, 'F');
      
      doc.setTextColor(30, 64, 175); // Dark blue text
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Project Status', 25, yPosition + 10);
      
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(45, 55, 72);
      
      const statusDetails = [
        `Status: ${project.swinburneProject.status || 'Not Started'}`,
        `Progress: ${project.swinburneProject.progressPercentage || 0}%`,
        `Collaboration: ${project.swinburneProject.collaborationStatus || 'Open'}`,
        `Visibility: ${project.swinburneProject.visibility || 'Public'}`
      ];
      
      statusDetails.forEach((detail, index) => {
        doc.text(detail, 25, yPosition + 20 + (index * 6));
      });
      
      yPosition += 50;
    }
    
    // Tags
    if (project.swinburneProject && project.swinburneProject.tags && project.swinburneProject.tags.length > 0) {
      doc.setTextColor(...textColor);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Project Tags', 20, yPosition + 10);
      
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...lightGray);
      
      let tagX = 20;
      project.swinburneProject.tags.forEach((tag) => {
        const tagText = `#${tag}`;
        const tagWidth = doc.getTextWidth(tagText);
        
        if (tagX + tagWidth > 190) {
          yPosition += 10;
          tagX = 20;
        }
        
        doc.text(tagText, tagX, yPosition + 20);
        tagX += tagWidth + 5;
      });
      
      yPosition += 30;
    }
    
    // Footer
    const pageHeight = doc.internal.pageSize.height;
    doc.setFillColor(249, 250, 251);
    doc.rect(0, pageHeight - 30, 210, 30, 'F');
    
    doc.setTextColor(...lightGray);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('Generated by Team Awesome', 20, pageHeight - 15);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 20, pageHeight - 10);
    
    // Add page number
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setTextColor(...lightGray);
      doc.setFontSize(10);
      doc.text(`Page ${i} of ${pageCount}`, 190, pageHeight - 10);
    }
    
    return doc;
  }
  
  static downloadCollaborationProjectPDF(project) {
    try {
      console.log('Starting PDF generation for project:', project);
      
      if (!project) {
        throw new Error('Project data is required');
      }
      
      if (!project.title) {
        throw new Error('Project title is required');
      }
      
      const doc = this.generateCollaborationProjectPDF(project);
      const fileName = `${project.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_collaboration_report.pdf`;
      
      console.log('PDF generated successfully, saving as:', fileName);
      doc.save(fileName);
      
      return true;
    } catch (error) {
      console.error('Error generating PDF:', error);
      console.error('Project data:', project);
      throw new Error(`Failed to generate PDF report: ${error.message}`);
    }
  }
  
  static generateMultipleProjectsPDF(projects) {
    const doc = new jsPDF();
    
    // Header
    doc.setFillColor(102, 126, 234);
    doc.rect(0, 0, 210, 30, 'F');
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text('Team Awesome', 20, 20);
    
    doc.setFontSize(16);
    doc.setFont('helvetica', 'normal');
    doc.text('Collaboration Projects Summary', 20, 35);
    
    let yPosition = 50;
    
    projects.forEach((project, index) => {
      // Check if we need a new page
      if (yPosition > 250) {
        doc.addPage();
        yPosition = 20;
      }
      
      // Project Title
      doc.setTextColor(45, 55, 72);
      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.text(`${index + 1}. ${project.title}`, 20, yPosition);
      
      yPosition += 15;
      
      // Project Details (simplified without autoTable)
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      
      const details = [
        `Owner: ${project.owner?.firstName || 'N/A'} ${project.owner?.lastName || 'N/A'} (@${project.owner?.username || 'N/A'})`,
        `Description: ${project.description || 'No description'}`,
        `Likes: ${project.likesCount || 0}`,
        `Joined: ${project.joinedAt ? new Date(project.joinedAt).toLocaleDateString() : 'N/A'}`,
        `Role: ${project.collaboratorRole || 'Member'}`
      ];
      
      if (project.swinburneProject) {
        details.push(
          `Unit Code: ${project.swinburneProject.unitCode || 'N/A'}`,
          `Campus: ${project.swinburneProject.campus || 'N/A'}`,
          `Status: ${project.swinburneProject.status || 'Not Started'}`
        );
      }
      
      details.forEach(detail => {
        if (yPosition > 280) {
          doc.addPage();
          yPosition = 20;
        }
        doc.text(detail, 20, yPosition);
        yPosition += 8;
      });
      
      yPosition += 10; // Space between projects
    });
    
    // Footer
    const pageHeight = doc.internal.pageSize.height;
    doc.setFillColor(249, 250, 251);
    doc.rect(0, pageHeight - 30, 210, 30, 'F');
    
    doc.setTextColor(113, 128, 150);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('Generated by Team Awesome', 20, pageHeight - 15);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 20, pageHeight - 10);
    
    return doc;
  }
  
  static downloadMultipleProjectsPDF(projects) {
    try {
      console.log('Starting multiple projects PDF generation for:', projects.length, 'projects');
      
      if (!projects || !Array.isArray(projects)) {
        throw new Error('Projects array is required');
      }
      
      if (projects.length === 0) {
        throw new Error('No projects to export');
      }
      
      const doc = this.generateMultipleProjectsPDF(projects);
      const fileName = `collaboration_projects_summary_${new Date().toISOString().split('T')[0]}.pdf`;
      
      console.log('Multiple projects PDF generated successfully, saving as:', fileName);
      doc.save(fileName);
      
      return true;
    } catch (error) {
      console.error('Error generating multiple projects PDF:', error);
      console.error('Projects data:', projects);
      throw new Error(`Failed to generate PDF summary: ${error.message}`);
    }
  }
}

export default PDFService;
