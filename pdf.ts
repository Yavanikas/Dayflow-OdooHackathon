import jsPDF from 'jspdf';
import { PayrollRecord } from '../types';

export function generatePayslipPDF(record: PayrollRecord) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const primaryColor = [15, 23, 42]; // Slate-900
  const secondaryColor = [71, 85, 105]; // Slate-600
  const accentColor = [14, 116, 144]; // Cyan-700
  const lightBg = [248, 250, 252]; // Slate-50

  // Header Background Accent
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 38, 'F');

  // Company Brand Title
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont('helvetica', 'bold');
  doc.text('DAYFLOW HRMS', 15, 18);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(203, 213, 225);
  doc.text('Enterprise People Operations & Payroll Services', 15, 25);
  doc.text('100 Market St, Suite 400, San Francisco, CA | payroll@dayflow.io', 15, 30);

  // Payslip Badge
  doc.setFillColor(30, 41, 59);
  doc.roundedRect(140, 10, 55, 20, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('OFFICIAL PAYSLIP', 145, 18);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text(`Period: ${record.month}`, 145, 24);

  // Summary Card / Employee Details Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(15, 46, 180, 42, 3, 3, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('EMPLOYEE DETAILS', 20, 54);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);

  // Left Column
  doc.text('Employee Name:', 20, 62);
  doc.text('Employee ID:', 20, 70);
  doc.text('Department:', 20, 78);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.text(record.employee_name, 55, 62);
  doc.text(record.employee_id, 55, 70);
  doc.text(record.department, 55, 78);

  // Right Column
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('Designation:', 110, 62);
  doc.text('Pay Period:', 110, 70);
  doc.text('Payment Status:', 110, 78);

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.text(record.designation, 145, 62);
  doc.text(record.month, 145, 70);

  doc.setTextColor(16, 185, 129); // Green status
  doc.text(record.payment_status, 145, 78);

  // Earnings & Deductions Table
  const startY = 96;

  // Table Headers
  doc.setFillColor(241, 245, 249);
  doc.rect(15, startY, 90, 8, 'F');
  doc.rect(105, startY, 90, 8, 'F');

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text('EARNINGS', 20, startY + 5.5);
  doc.text('AMOUNT ($)', 80, startY + 5.5);

  doc.text('DEDUCTIONS & ADJUSTMENTS', 110, startY + 5.5);
  doc.text('AMOUNT ($)', 170, startY + 5.5);

  // Table Row 1
  let rowY = startY + 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);

  doc.text('Base Monthly Salary', 20, rowY);
  doc.text(`$${record.base_salary.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 80, rowY);

  doc.text(`Unpaid Leave Deduction (${record.unpaid_leaves_approved} days)`, 110, rowY);
  doc.setTextColor(225, 29, 72); // Rose/Red
  doc.text(`-$${record.leave_deduction.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 170, rowY);

  // Table Row 2
  rowY += 9;
  doc.setTextColor(51, 65, 85);
  doc.text('Performance / Standard Allowance', 20, rowY);
  doc.text(`$${record.allowances.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 80, rowY);

  doc.text('Statutory Tax Withholding (5%)', 110, rowY);
  doc.setTextColor(225, 29, 72);
  doc.text(`-$${record.tax_deduction.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 170, rowY);

  // Table Subtotals / Divider
  rowY += 12;
  doc.setDrawColor(226, 232, 240);
  doc.line(15, rowY, 195, rowY);

  rowY += 7;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text('Total Earnings:', 20, rowY);
  doc.text(`$${(record.base_salary + record.allowances).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 80, rowY);

  doc.text('Total Deductions:', 110, rowY);
  doc.setTextColor(225, 29, 72);
  doc.text(`-$${(record.leave_deduction + record.tax_deduction).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 170, rowY);

  // Net Salary Callout Box
  const netBoxY = rowY + 14;
  doc.setFillColor(240, 253, 244); // Green-50
  doc.setDrawColor(187, 247, 208); // Green-200
  doc.roundedRect(15, netBoxY, 180, 24, 3, 3, 'FD');

  doc.setTextColor(22, 101, 52); // Green-800
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('NET SALARY PAYABLE', 22, netBoxY + 10);

  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(74, 222, 128);
  doc.text('Formula: Base Salary - ((Base Salary / 30) x Unpaid Leaves Approved)', 22, netBoxY + 17);

  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(21, 128, 61);
  doc.text(`$${record.net_salary.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`, 145, netBoxY + 14);

  // Salary Formula Explanatory Notes
  const notesY = netBoxY + 34;
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(15, notesY, 180, 28, 2, 2, 'F');

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(51, 65, 85);
  doc.text('HRMS Payroll Computation Notes & Policy:', 20, notesY + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`* Per-day salary rate evaluated at: $${(record.base_salary / 30).toFixed(2)}/day (standard 30-day corporate basis).`, 20, notesY + 12);
  doc.text(`* Approved Unpaid Leave Days this cycle: ${record.unpaid_leaves_approved} days.`, 20, notesY + 17);
  doc.text('* This payslip is computer-generated by Dayflow HRMS and is officially certified.', 20, notesY + 22);

  // Signatures & Stamp
  const sigY = notesY + 40;
  doc.setDrawColor(203, 213, 225);
  doc.line(20, sigY + 15, 80, sigY + 15);
  doc.line(130, sigY + 15, 190, sigY + 15);

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('Employee Signature', 35, sigY + 20);
  doc.text('Authorized HR Signatory', 142, sigY + 20);

  // Verification Seal
  doc.setDrawColor(14, 116, 144);
  doc.setLineWidth(0.5);
  doc.circle(105, sigY + 10, 8, 'S');
  doc.setFontSize(6);
  doc.setTextColor(14, 116, 144);
  doc.setFont('helvetica', 'bold');
  doc.text('DAYFLOW', 98, sigY + 9);
  doc.text('VERIFIED', 98, sigY + 12);

  // Footer
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(148, 163, 184);
  doc.text(`Generated on ${record.generated_at} | Dayflow Human Resource Management System v1.0`, 15, 285);
  doc.text('Page 1 of 1', 185, 285);

  // Save/Download PDF
  doc.save(`Dayflow_Payslip_${record.employee_id}_${record.month.replace(' ', '_')}.pdf`);
}
