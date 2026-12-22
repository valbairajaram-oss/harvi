export function WhatsAppIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <img
      src="/whatsapp-icon.png"
      alt="WhatsApp"
      className={`${className} rounded-[4px] object-cover shrink-0 inline-block`}
    />
  );
}
