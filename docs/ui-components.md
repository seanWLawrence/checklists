# Checklists UI components

The app uses the shadcn **Mira** style with **UI SDK** as the React primitive library. Local registry components live in `src/components/ui`. The shadcn configuration lives in `components.json`; use the existing aliases rather than adding another styling utility.

- Use the shared app Button, LinkButton and SubmitButton when working on existing screens. They preserve Next link navigation and native button/form behavior; `primary` maps to shadcn's default variant.
- Use the local Input, Textarea, Label and Fieldset for form styling. Keep native date, select, radio, and file elements where we rely on mobile pickers or browser form serialization. Journal ratings use the UI SDK slider (with a native range input for accessibility and a hidden named field for form serialization); the 1–5 slider positions also have static CSS fallbacks for the production CSP. Do not switch a field to a different primitive without checking the submitted value and its accessible name.
- Checklist checkboxes use the UI SDK checkbox with a real form field behind it. Checked checklist items must continue to submit `"on"` under their original `item__...` names, including completed items hidden by the page filter.
- The generic action panel is a popover, not a menu of menuitems: it can hold links, buttons and real forms. Give new icon-only triggers a descriptive label.
- The journal audio and file privacy switches change their existing state only; they don't submit a form. The opt-in remains device-specific.
- Use the shared Mira large-button size for prominent actions (smaller on pointer-fine desktop, 44px on touch). Keep editable mobile fields at 16px to avoid iOS focus zoom, and retain the larger touch sizing for default and icon buttons.
- Keep the `ui-sdk` cascade layer before Tailwind and preserve the existing dark/system theme storage. UI SDK does not need a provider. Preserve the mobile bottom bar; the desktop shell uses a centered content frame with visible primary navigation and responsive category cards.

The light/dark theme uses shadcn preset `bdvxZFpo` (Mira, zinc base, emerald theme, zinc charts, default radius, subtle menu accent, Lucide and Nunito Sans). Nunito Sans is self-hosted through Fontsource. The existing UI SDK primitives and mobile behavior are preserved; use the official preset theme values without replacing the local components. Dark-mode links use the brighter emerald accent for contrast.

The local registry source is maintained in the repo. For a future component, preview the changes with `npx shadcn add <component> --dry-run` before applying them. UI SDK is pinned to matching prerelease versions of `@ui-sdk/core` and `@ui-sdk/react`; update them together and run `npm run build` before deploying.

UI regression tests cover checklist form values and the autosave callback, non-submitting buttons, popover actions, and the journal audio opt-in. After deploying, also check the navigation, checklist autosave, and audio entry flow on the installed iPhone app.
