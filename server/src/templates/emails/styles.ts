// Kept from the journal API's base email look: a coloured header band, a white card, one button, a quiet footer.
// The Wallecta brand colour (comms brief). Change it here and in BRAND_TINT only.
export const BRAND_COLOR = '#2f2fe4';
// A pale tint of BRAND_COLOR for the code box.
export const BRAND_TINT = '#eeeefd';

export const emailStyles = `
body { margin: 0; padding: 20px; background: #f4f5f7; font-family: system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif; line-height: 1.55; color: #1f2933; }
.wrap { max-width: 560px; margin: 0 auto; }
.header { background: ${BRAND_COLOR}; color: #ffffff; padding: 20px 16px; text-align: center; font-size: 20px; font-weight: 700; border-radius: 6px 6px 0 0; }
.content { background: #ffffff; padding: 24px 20px; border-radius: 0 0 6px 6px; box-shadow: 0 2px 5px rgba(0,0,0,0.08); }
.code { font-size: 32px; letter-spacing: 6px; font-weight: 700; text-align: center; color: ${BRAND_COLOR}; background: ${BRAND_TINT}; border-left: 3px solid ${BRAND_COLOR}; padding: 14px; margin: 18px 0; }
.button { display: inline-block; padding: 11px 22px; background: ${BRAND_COLOR}; color: #ffffff !important; text-decoration: none; border-radius: 4px; font-weight: 700; }
.footer { padding: 16px; text-align: center; font-size: 13px; color: #6b7280; }
`;
