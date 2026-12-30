# Component motion

## Goal

Animate the state changes the components already have. Until now every change was instant.

## Requirements

- Three durations and one easing, as tokens: `--cc-motion-fast` (100ms, hover and press), `--cc-motion-base` (150ms, toggles and selection), `--cc-motion-slow` (300ms, opening, closing, resizing), `--cc-motion-ease` (ease-out). `--cc-motion-blur` (2px) sets the icon blur.
- All durations are 0ms under `prefers-reduced-motion`.
- Checkbox and Radio crossfade between their two icons with a 2px blur.
- No change to any public attribute, event, slot or accessible name.

## Approaches

- **Shared motion tokens (chosen).** Consistent, and reduced motion is handled in one place.
- **Copy Figma's values.** Rejected: similar hovers run at 100ms, 150ms, 300ms or instantly there, and most look like Figma defaults.
- **A JavaScript animation library.** Rejected: extra weight for effects CSS covers.

## Steps taken

- The tokens are added in `packages/tokens/scripts/build-modes.mjs`, because Figma has no variables for them.
- Hover and press: `transition` on colours, shadows and opacity.
- Chip, Text Input and Text Area: the hover overlay moved from a gradient, which cannot transition, to an inset `box-shadow`.
- Link: the underline is always laid out and changes opacity.
- Checkbox and Radio: both icons are rendered and stacked; the focus ring moved to their container so it stays sharp.
- Switch: the thumb moves with `margin-inline-start` instead of `justify-content`.
- Accordion: `::details-content` is a grid whose row animates between `0fr` and `1fr`. `interpolate-size` was tried first, but Firefox does not support it. Content is clipped only while it moves.
- Dialog: fades with `@starting-style` and discrete transitions. It ignores the pointer while it fades out, and `close` still fires immediately.
- Navigation Drawer: the width animates. While it expands, its content is laid out at full width so labels do not wrap.

- Storybook: a Foundations/Motion page with a playground. The tokens README explains overriding.

## Verification

- The browser tests run with reduced motion, so they read final styles. `shared/motion.test.ts` sets real durations and checks the animations themselves.
- Accordion, Dialog, Checkbox, Switch and Navigation Drawer were measured frame by frame in Chromium 158, Firefox 159 and WebKit 27.2. All animate in all three, except:
  - Dialog closes instantly in Firefox and WebKit (it still fades in).
  - Accordion closes instantly in WebKit (it still opens smoothly).

## Left out

- Tooltip, Alert entry and exit, calendar month changes, and opening groups inside the Navigation Drawer.

## Designer questions

- Button and Tab hovers are 100ms here and 300ms in Figma. Is that fine?
- Switch, Link, List Item and Dialog animate here but not in Figma. Should Figma follow?
