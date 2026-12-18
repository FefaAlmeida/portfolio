export function configuredContact() {
  return {
    email: process.env.PORTFOLIO_CONTACT_EMAIL?.trim(),
    linkedin: process.env.PORTFOLIO_LINKEDIN_URL?.trim(),
    whatsapp: process.env.PORTFOLIO_WHATSAPP_NUMBER?.trim(),
  };
}
