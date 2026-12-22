export const NAVJIVAN_URL = 'https://navjivaninfotech.vercel.app/';

export interface PublicContactInfo {
  public_contact_name: string;
  public_whatsapp_phone: string;
  public_whatsapp_phone_2: string;
  public_website_label: string;
  office_address: string;
  office_map_url: string;
  show_web_app_category: boolean;
}

export const DEFAULT_PUBLIC_CONTACT: PublicContactInfo = {
  public_contact_name: 'નકુમ રાજેશકુમાર એમ. (Rajesh bhai LIC)',
  public_whatsapp_phone: '9925630556',
  public_whatsapp_phone_2: '7990965976',
  public_website_label: 'harvi.com',
  office_address:
    'મધુસુદન કોમ્પ્લેક્ષ, શોપ નં. ૨૦૯, બીજો માળ, જકાતનાકા પાસે, રડાર રોડ, ગોકુલનગર, જામનગર.',
  office_map_url:
    'https://www.google.com/maps/search/?api=1&query=Madhusudan+Complex+Jakatnaka+Radar+Road+Gokulnagar+Jamnagar+Gujarat',
  show_web_app_category: true,
};

const CONTACT_CACHE_KEY = 'harvi_public_contact_cache';

export function setCachedPublicContact(partial?: Partial<PublicContactInfo> | null) {
  if (!partial || typeof window === 'undefined') return;
  const merged: PublicContactInfo = {
    public_contact_name:
      partial.public_contact_name?.trim() || DEFAULT_PUBLIC_CONTACT.public_contact_name,
    public_whatsapp_phone:
      partial.public_whatsapp_phone?.trim() || DEFAULT_PUBLIC_CONTACT.public_whatsapp_phone,
    public_whatsapp_phone_2:
      partial.public_whatsapp_phone_2?.trim() || DEFAULT_PUBLIC_CONTACT.public_whatsapp_phone_2,
    public_website_label:
      partial.public_website_label?.trim() || DEFAULT_PUBLIC_CONTACT.public_website_label,
    office_address: partial.office_address?.trim() || DEFAULT_PUBLIC_CONTACT.office_address,
    office_map_url: partial.office_map_url?.trim() || DEFAULT_PUBLIC_CONTACT.office_map_url,
    show_web_app_category:
      partial.show_web_app_category !== undefined
        ? Boolean(partial.show_web_app_category)
        : DEFAULT_PUBLIC_CONTACT.show_web_app_category,
  };
  try {
    localStorage.setItem(CONTACT_CACHE_KEY, JSON.stringify(merged));
  } catch {
    // ignore storage errors
  }
}

export function getCachedPublicContact(): PublicContactInfo {
  if (typeof window === 'undefined') return DEFAULT_PUBLIC_CONTACT;
  try {
    const raw = localStorage.getItem(CONTACT_CACHE_KEY);
    if (!raw) return DEFAULT_PUBLIC_CONTACT;
    const parsed = JSON.parse(raw);
    return {
      public_contact_name:
        parsed?.public_contact_name?.trim() || DEFAULT_PUBLIC_CONTACT.public_contact_name,
      public_whatsapp_phone:
        parsed?.public_whatsapp_phone?.trim() || DEFAULT_PUBLIC_CONTACT.public_whatsapp_phone,
      public_whatsapp_phone_2:
        parsed?.public_whatsapp_phone_2?.trim() || DEFAULT_PUBLIC_CONTACT.public_whatsapp_phone_2,
      public_website_label:
        parsed?.public_website_label?.trim() || DEFAULT_PUBLIC_CONTACT.public_website_label,
      office_address: parsed?.office_address?.trim() || DEFAULT_PUBLIC_CONTACT.office_address,
      office_map_url: parsed?.office_map_url?.trim() || DEFAULT_PUBLIC_CONTACT.office_map_url,
      show_web_app_category:
        parsed?.show_web_app_category !== undefined
          ? Boolean(parsed.show_web_app_category)
          : DEFAULT_PUBLIC_CONTACT.show_web_app_category,
    };
  } catch {
    return DEFAULT_PUBLIC_CONTACT;
  }
}

export function formatWhatsAppSignature(contact?: Partial<PublicContactInfo>): string {
  const c = contact
    ? {
        public_contact_name:
          contact.public_contact_name?.trim() || DEFAULT_PUBLIC_CONTACT.public_contact_name,
        public_whatsapp_phone:
          contact.public_whatsapp_phone?.trim() || DEFAULT_PUBLIC_CONTACT.public_whatsapp_phone,
        public_website_label:
          contact.public_website_label?.trim() || DEFAULT_PUBLIC_CONTACT.public_website_label,
      }
    : getCachedPublicContact();

  return `Contact by: ${c.public_website_label}\n${c.public_contact_name} : ${c.public_whatsapp_phone}\n\nPowered by:\n${NAVJIVAN_URL}`;
}

export const WHATSAPP_POWERED_BY = `Powered by:\n${NAVJIVAN_URL}`;

/**
 * Appends Contact by + Rajesh bhai LIC + Powered by Navjivan Infotech signature to a WhatsApp message.
 */
export function appendWhatsAppFooter(
  message: string,
  contact?: Partial<PublicContactInfo>
): string {
  const trimmed = message.trim();
  const signature = formatWhatsAppSignature(contact);
  return trimmed ? `${trimmed}\n\n${signature}` : signature;
}
