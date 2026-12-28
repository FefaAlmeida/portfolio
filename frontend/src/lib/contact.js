export function configuredContact() {
  return {
    email: process.env.PORTFOLIO_CONTACT_EMAIL?.trim(),
    linkedin: process.env.PORTFOLIO_LINKEDIN_URL?.trim(),
    whatsapp: process.env.PORTFOLIO_WHATSAPP_NUMBER?.trim(),
  };
}

export function contactChannels(content, defaults) {
  const email = content.contactEmail ?? defaults.email;
  const whatsapp = (content.contactWhatsapp ?? defaults.whatsapp)?.replace(
    /[\s()+.-]/g,
    "",
  );
  return {
    email,
    emailUrl:
      email && /^[^\s@?#]+@[^\s@?#]+\.[^\s@?#]+$/.test(email)
        ? `mailto:${email}`
        : null,
    whatsappUrl:
      whatsapp && /^[1-9]\d{7,14}$/.test(whatsapp)
        ? `https://wa.me/${whatsapp}`
        : null,
  };
}
