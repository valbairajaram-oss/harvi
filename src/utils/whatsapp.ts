export const NAVJIVAN_URL = 'https://navjivaninfotech.vercel.app/';

export const WHATSAPP_POWERED_BY = `Powered by:\n${NAVJIVAN_URL}`;

/**
 * Appends the Powered by Navjivan Infotech signature and link to a WhatsApp message.
 */
export function appendWhatsAppFooter(message: string): string {
  const trimmed = message.trim();
  return trimmed ? `${trimmed}\n\n${WHATSAPP_POWERED_BY}` : WHATSAPP_POWERED_BY;
}
