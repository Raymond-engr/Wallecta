export const isCompanion = process.env.NEXT_PUBLIC_APP_MODE === "companion";
export const appSurface: "web_main" | "companion" = isCompanion ? "companion" : "web_main";
