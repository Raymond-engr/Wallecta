# Handoff: Profile page (`/profile`)

Source: Figma file `QOO2CoD2JYMiHX3jEChfoX`, node `37:579`. Read `CONTINUE.md` first. Uses the shared `(app)` shell (the "Profile" nav item lights up by itself).

## Done
- Page, 5 components in `client/src/components/profile/`, responsive layout.
- No new image assets: the avatar is an initials circle and icons are lucide.
- Tabs follow the ARIA tabs pattern (arrow keys, Home/End).
- Checked in a headless browser at 1440, 1280, 1024 and 390 px with fallback fonts: no horizontal overflow, and the page is 1024px tall at 1440, like the frame. A pixel comparison with the real Sora font is still open.

## Remaining
- Edit Profile button does nothing yet (the chevron is in the design, nothing opens from it).
- All values are hardcoded sample data. The header name and the name here come from different places; share one user object when the API exists.
- Avatar initials are hardcoded as "VV"; derive them from the name.
- Security and Activity tabs have no design. They show an invented "Coming soon." placeholder.

## Differences from Figma
- lucide icons instead of the Figma icons.
- Fixed: "Proflie" to "Profile", "Date  of Birth" (double space).
- The detail rows are an even 48px each. In Figma the date-of-birth value sits 8px above its label.
- The row divider lines in Figma have 0% opacity, so none are drawn.
- Below `xl` the status panel and verification list stack under the main content.
- The frame background is `#f7f8ff`; the shared shell uses `#fafbff`. Left to the shell.
- The header search border (10% black here, 36% on the dashboard) and the sidebar text colour (navy here, black on the dashboard) differ between frames. The shell has one version.

## Confirm with the designer
- The summary card shows `vivian.verem@gmail.com` and `+234 906 523 9846`; the Personal Information tab shows `vivianverem@gmail.com` and `+2349056239846`. Copied as designed.
- Detail labels: the first three are upper case, "Date of Birth" and "Country" are not. The full name value is upper case.
