/**
 * WhatsApp Service for EduFlow Pro
 * Handles generating WhatsApp links for students and staff.
 */

export const sendWhatsAppMessage = (phone: string, message: string) => {
  // Clean phone number (remove non-digits)
  const cleanPhone = phone.replace(/\D/g, '');
  
  // Add country code if missing (assuming India +91 by default if 10 digits)
  const finalPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
  
  const encodedMessage = encodeURIComponent(message);
  const url = `https://wa.me/${finalPhone}?text=${encodedMessage}`;
  
  window.open(url, '_blank');
};

export const getProcessMessage = (studentName: string, nextStep: string) => {
  return `Hello ${studentName}, this is EduFlow Pro. Your next step in the admission process is: ${nextStep}. Please contact us for further details.`;
};

export const getStaffAlertMessage = (deptName: string, pendingCount: number) => {
  return `ALERT: Department ${deptName} has ${pendingCount} pending tasks. Please clear the queue to maintain the flow.`;
};
