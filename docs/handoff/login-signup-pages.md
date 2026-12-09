# Handoff: Login (`/login`) and Signup (`/signup`)

Source: Figma file `QOO2CoD2JYMiHX3jEChfoX`, nodes `46:1126` (login) and `46:4084` (signup). Read `client/CONVENTIONS.md` first.
Code: `client/src/components/auth/`, `client/src/components/ui/{button,input,label,checkbox,field-error,password-input}.tsx`,
`client/src/lib/validations/auth.ts`, `client/src/services/auth.ts`.

## Done
- Both pages share `AuthShell` (form column left, brand panel right from `lg`). Each page passes its own artwork (`login-art.tsx`, `signup-art.tsx`).
- Login: Google/Apple buttons, "or" divider, name, email, password, terms checkbox, submit. Signup: four icon buttons (Google, Apple, Facebook, X), name, email, password and confirm (show/hide toggles), submit.
- zod validation, inline errors with `aria-describedby`, focus on the first invalid field, loading label on submit.
- Measured in a headless browser at 1440 x 1024 against both frames: the panel, every artwork layer, the form column (x=170), every field, button, divider and the signup social row (x=170/308/446/584, radius 8) are at the exact Figma positions. A first version of the shell was 14px too far left and its divider 4px too tall; both were found this way and fixed.

## Remaining
- Assets: `./fetch-auth-assets.sh` and `./fetch-landing-assets.sh` (see `client/public/images/ASSETS.md`). Layout was checked with placeholder art, so compare with the frames once the real files are in.
- Backend: `login()` posts to `/auth/login` and `signup()` to `/auth/register` on a server that does not exist yet. Social buttons only show a "coming soon" toast. Post-success redirects are TODOs.
- `/forgot-password` and `/terms` do not exist yet; the links point at them.

## Confirm with the designer
- The login frame has a **Name** field. Probably a slip. It is rendered, optional, and not sent to the API.
- Signup has no "I agree to Terms" checkbox, login does. Intended?
- The copyright line is 18px left of the form's centre in both frames; reproduced as is.
- The Google icon sits 2px right of centre in its button; I centred it.
- Only the "eye-off" icon exists in the design; there is no "eye" for the visible state.

## Differences from Figma
- Copyright text: `{year} Wallecta, All Rights Reserved.` (the frame has `2026 Wallecta , All Rights Reserved.`; the stray space is removed and the year is dynamic).
- Password toggle icons are lucide `EyeOff` / `Eye` (stroke 1.5, `#141B34` at 40%, 17px from the edge), not the Figma export.
- Hover, focus ring, error colour (`#D92D20`), loading labels and toast copy are not in the design.
- The divider lines are CSS 1px rules in the border colour.
- Below `sm` the social buttons stack (login) or share the row (signup) and the heading shrinks to 28px; there is no mobile frame. The panel is hidden below `lg`.
- Signup panel: the two coins are the shared coin files at 752 and 773 px; `image 21` carries its Figma drop shadow as a CSS `drop-shadow`.
