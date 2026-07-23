import { jsPDF } from 'jspdf';
import { OrgChartNodeData } from '../components/org-chart/types';

export function downloadNodeProfilePDF(
  node: OrgChartNodeData,
  managerName?: string,
  reports: OrgChartNodeData[] = []
) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 20;

  // Header Banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 35, 'F');

  // Title in header
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text(node.name, 15, 18);

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(203, 213, 225); // slate-300
  doc.text(node.role || (node.type === 'department' ? 'Department' : 'Organization'), 15, 26);

  // Badge/Type on header right
  const typeText =
    node.type === 'person'
      ? 'PERSONNEL PROFILE'
      : node.type === 'department'
      ? 'DEPARTMENT PROFILE'
      : 'ORGANIZATION PROFILE';
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(129, 140, 248); // indigo-400
  doc.text(typeText, pageWidth - 15, 20, { align: 'right' });

  y = 48;

  // Basic Information Section
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(30, 41, 59); // slate-800
  doc.text('Overview & Details', 15, y);
  y += 3;

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.5);
  doc.line(15, y, pageWidth - 15, y);
  y += 8;

  doc.setFontSize(10);

  if (node.details?.email) {
    doc.setFont('helvetica', 'bold');
    doc.text('Email:', 15, y);
    doc.setFont('helvetica', 'normal');
    doc.text(node.details.email, 45, y);
    y += 6;
  }

  if (node.details?.phone) {
    doc.setFont('helvetica', 'bold');
    doc.text('Phone:', 15, y);
    doc.setFont('helvetica', 'normal');
    doc.text(node.details.phone, 45, y);
    y += 6;
  }

  if (node.details?.location) {
    doc.setFont('helvetica', 'bold');
    doc.text('Location:', 15, y);
    doc.setFont('helvetica', 'normal');
    doc.text(node.details.location, 45, y);
    y += 6;
  }

  if (node.details?.employeeCount) {
    doc.setFont('helvetica', 'bold');
    doc.text('Headcount:', 15, y);
    doc.setFont('helvetica', 'normal');
    doc.text(`${node.details.employeeCount} Members`, 45, y);
    y += 6;
  }

  if (node.details?.budget) {
    doc.setFont('helvetica', 'bold');
    doc.text('Budget:', 15, y);
    doc.setFont('helvetica', 'normal');
    doc.text(node.details.budget, 45, y);
    y += 6;
  }

  if (managerName) {
    doc.setFont('helvetica', 'bold');
    doc.text('Reports To:', 15, y);
    doc.setFont('helvetica', 'normal');
    doc.text(managerName, 45, y);
    y += 6;
  }

  y += 4;

  // Biography / Description
  if (node.details?.bio) {
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text('Biography / Summary', 15, y);
    y += 3;
    doc.line(15, y, pageWidth - 15, y);
    y += 8;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);

    const splitBio = doc.splitTextToSize(node.details.bio, pageWidth - 30);
    doc.text(splitBio, 15, y);
    y += splitBio.length * 5 + 6;
  }

  // Primary Skills
  if (node.details?.skills && node.details.skills.length > 0) {
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text('Primary Skills & Competencies', 15, y);
    y += 3;
    doc.line(15, y, pageWidth - 15, y);
    y += 8;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(node.details.skills.join(' • '), 15, y);
    y += 10;
  }

  // Direct Reports
  if (reports.length > 0) {
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text(`Direct Reports (${reports.length})`, 15, y);
    y += 3;
    doc.line(15, y, pageWidth - 15, y);
    y += 8;

    doc.setFontSize(10);
    reports.forEach((rep) => {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(15, 23, 42);
      doc.text(`• ${rep.name}`, 18, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text(`— ${rep.role}`, 18 + doc.getTextWidth(`• ${rep.name} `), y);
      y += 6;
      if (y > 270) {
        doc.addPage();
        y = 20;
      }
    });
    y += 4;
  }

  // Notes
  if (node.notes) {
    if (y > 240) {
      doc.addPage();
      y = 20;
    }
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    doc.text('Notes & Annotations', 15, y);
    y += 3;
    doc.line(15, y, pageWidth - 15, y);
    y += 8;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(71, 85, 105);
    const splitNotes = doc.splitTextToSize(node.notes, pageWidth - 30);
    doc.text(splitNotes, 15, y);
    y += splitNotes.length * 5 + 6;
  }

  // Footer
  const pageCount = (doc.internal as unknown as { getNumberOfPages: () => number }).getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Generated on ${new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })}`,
      15,
      287
    );
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 15, 287, { align: 'right' });
  }

  const safeFilename = node.name.replace(/[^a-z0-9]/gi, '_').toLowerCase();
  doc.save(`${safeFilename}_profile.pdf`);
}
