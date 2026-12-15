---
name: Food Exploria
description: A guide map to local kitchens. Every restaurant is its own flat-coloured land on cream water.
colors:
  water: "#f5f1e4"
  water-deep: "#ebe5d0"
  shell: "#fbf9f2"
  field: "#fffdf6"
  ink: "#2c2e2a"
  ink-soft: "#55584f"
  land: "#8ed462"
  land-deep: "#5fa83a"
  sun: "#f5e211"
  coral: "#ff705d"
  pond: "#2ba0ff"
  lilac: "#ebc1ff"
  alarm: "#c4321f"
  land-hover: "#9ee072"
  sun-hover: "#fff03a"
  coral-hover: "#ff8676"
  alarm-hover: "#a82614"
  tint-error: "#ffe1db"
  tint-info: "#dcefff"
  tint-success: "#e1f4d3"
  tint-warning: "#fbf2a6"
  tint-fresh: "#ffe9e5"
typography:
  display-hero:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(3.5rem, 11vw, 8rem)"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.045em"
  display:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.045em"
  headline:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 800
    lineHeight: 0.95
    letterSpacing: "-0.045em"
  title:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 800
    lineHeight: 1.25
  body-lead:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 500
    lineHeight: 1.55
  body:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.5
    fontFeature: "tnum"
  label:
    fontFamily: "Bricolage Grotesque, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 800
    lineHeight: 1.43
rounded:
  capsule: "999px"
  panel: "32px"
  plate: "28px"
  row: "26px"
  tile: "24px"
  alert: "22px"
  inset: "20px"
spacing:
  gutter: "16px"
  stack-sm: "12px"
  stack-md: "24px"
  stack-lg: "32px"
  section: "56px"
  container: "1152px"
components:
  button-primary:
    backgroundColor: "{colors.land}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.capsule}"
    padding: "0 24px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.land-hover}"
  button-sun:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.ink}"
    rounded: "{rounded.capsule}"
    padding: "0 24px"
    height: "48px"
  button-sun-hover:
    backgroundColor: "{colors.sun-hover}"
  button-coral:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.capsule}"
    padding: "0 24px"
    height: "48px"
  button-ink:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.water}"
    rounded: "{rounded.capsule}"
    padding: "0 28px"
    height: "56px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.capsule}"
    padding: "0 24px"
    height: "48px"
  button-danger-solid:
    backgroundColor: "{colors.alarm}"
    textColor: "#ffffff"
    rounded: "{rounded.capsule}"
    height: "48px"
  button-chip:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.water}"
    rounded: "{rounded.capsule}"
    size: "32px"
  input:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    rounded: "{rounded.capsule}"
    padding: "0 20px"
    height: "48px"
  textarea:
    backgroundColor: "{colors.field}"
    textColor: "{colors.ink}"
    rounded: "{rounded.alert}"
    padding: "12px 20px"
  card:
    backgroundColor: "{colors.shell}"
    textColor: "{colors.ink}"
    rounded: "{rounded.plate}"
  form-panel:
    backgroundColor: "{colors.shell}"
    rounded: "{rounded.panel}"
    padding: "24px"
  dish-row:
    backgroundColor: "{colors.water}"
    rounded: "{rounded.row}"
    padding: "12px"
  cart-capsule:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.ink}"
    rounded: "{rounded.capsule}"
    height: "44px"
  cart-bar:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.capsule}"
    height: "64px"
  nav-link-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.water}"
    rounded: "{rounded.capsule}"
    height: "44px"
  quantity-stepper:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.ink}"
    rounded: "{rounded.capsule}"
    height: "48px"
  demo-ribbon:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.water}"
    padding: "8px 16px"
  alert-error:
    backgroundColor: "{colors.tint-error}"
    textColor: "{colors.ink}"
    rounded: "{rounded.alert}"
    padding: "16px 20px"
---

# Design System: Food Exploria

## Overview

**Creative North Star: "The Garden Map"**

Food Exploria reads like the printed guide map handed out at a zoo or botanical garden: a cream sea of water, and on it flat, unmodulated lands, each one a place you can walk to. Here the places are kitchens. Every restaurant owns one land colour and keeps it everywhere it appears (its Food Zone section, its capsule in the jump strip, its tile on the home page, its order ticket in My orders and the manager panel). The cart is the visitor's route across those lands, and it is always on screen.

The map is drawn with very few materials: flat colour fields with swelling SVG coastlines, one ink line weight, capsule-shaped controls, and food photographs cropped to soft lobes that keep their own colour. There is no grain, no gradient fill, no drop shadow and no second typeface. Bricolage Grotesque does all the talking, extra bold and tightly set for display, medium weight for reading. The result is confident and warm without turning into a toy: shapes are organic but quiet, motion is one easing curve, and nothing bounces.

The world deliberately rejects the delivery-app default of white cards, orange accents and a search bar on top, and it rejects anything cartoonish or gamified: no mascots, no badges, no confetti, no tilted stickers.

**Key Characteristics:**
- Cream water ground, flat land colours, ink for every word.
- One land colour per restaurant, assigned by `landFor()` and never reassigned.
- Capsules for every control; the round ink chip crosses to the leading edge when the control is live.
- Coastlines (SVG paths) divide sections instead of rules, boxes or shadows.
- Photographs cropped to lobes, never to rectangles.
- One grotesk, two working weights: 500 to read, 800 to act and to title.

## Colors

A cream-and-ink map printed with five flat, high-key land inks; no colour ever carries a gradient or a texture.

### Primary
- **Ink** (#2c2e2a): all text on every surface, the button chip, the active nav capsule, the demo ribbon, focus rings, and the one line weight used for outlines. Ink is the only text colour that sits on a land.
- **Cream Water** (#f5f1e4): the page ground, the sea the lands float in. Also text on ink.

### Secondary (the lands)
- **Garden Land** (#8ed462): the default land and primary button, the home hero and Food Zone headland, the footer coast, the first restaurant's colour, and the focus halo on fields.
- **Sun** (#f5e211): the commerce colour. The cart capsule, the Add button, the quantity stepper, the demo-accounts plate, text selection, and focus on ink.
- **Coral** (#ff705d): the "go to cart" bar on the Food Zone, the new-order count chip, held-highlighted fresh orders, and a restaurant land.
- **Pond** (#2ba0ff): a restaurant land and the demo-payment panel.
- **Lilac** (#ebc1ff): a restaurant land and the home page promise band.

### Neutral
- **Shell** (#fbf9f2): a lighter island on the water for cards, form panels and order tickets. Used through arbitrary values today, not a theme token.
- **Field** (#fffdf6): the fill of inputs, selects and textareas.
- **Deep Water** (#ebe5d0): scrollbar track.
- **Ink Soft** (#55584f): secondary text, hints, descriptions (6.4:1 on water).
- **Alarm** (#c4321f): errors, field error text and borders, destructive actions. Never a land.
- **Alert tints** (error #ffe1db, info #dcefff, success #e1f4d3, warning #fbf2a6): the only pale fills, reserved for `Alert` tones; ink text on all of them.

### Named Rules
**The One Land Rule.** A restaurant's colour comes from `landFor(restaurantId)` (land, pond, coral, lilac, sun, cycling by id) and is used for that restaurant wherever it appears. Never hand-pick a colour for a restaurant, and never use a land colour to mean a restaurant that does not own it.

**The Ink-on-Land Rule.** Text on a land is always ink, never white (about 4.9:1 on pond and coral, higher on the rest). White text appears only on alarm.

**The Flat Ink Rule.** Colour is flat and unmodulated. No gradient fills, no grain, no tints of lands as backgrounds outside the alert and fresh-order tints.

## Typography

**Display, Body and Label Font:** Bricolage Grotesque (self-hosted variable woff2, weights 200 to 800, Latin and Latin Extended subsets), falling back to `ui-sans-serif, system-ui, sans-serif`. A grotesk with ink traps and a slightly hand-cut warmth; at weight 800 and tight tracking it reads like map lettering.

Body is set at weight 500 with tabular figures on by default, so prices and counts line up. `h1` to `h3` use `text-wrap: balance`; paragraphs and list items use `pretty`.

### Hierarchy
- **Display Hero** (800, clamp(3.5rem, 11vw, 7rem) on Home; clamp(4.25rem, 15vw, 8rem) for "Food Zone"; 0.95 line height; -0.045em): the one huge title per landing view, always on or beside a land.
- **Display** (800, 3rem rising to 3.75rem at sm; 0.95; -0.045em): page titles via `PageHeader`.
- **Headline** (800, 2.25rem rising to 3rem or 3.75rem; 0.95; -0.045em): section titles and restaurant names on their lands. All three display roles use the `display` utility.
- **Title** (800, 1.5rem; 1.25): card, step and ticket headings. Dish names drop to 1.125rem to 1.25rem.
- **Body Lead** (500, 1.125rem): subtitles and intro paragraphs, usually ink-soft, max 65ch.
- **Body** (500, 1rem): running text, rows, field values.
- **Label** (800, 0.875rem): field labels, the demo line, meta under a heading. Sentence case, normal tracking.

**The Two Weights Rule.** Only 500 and 800 appear. Anything that acts or names (buttons, labels, titles, prices) is 800; anything you read is 500.

## Layout

- **Container:** centred, max width 1152px (`max-w-6xl`), 16px side gutter at every size. Forms and detail panels narrow to 768px (`max-w-3xl`); reading text to 65ch.
- **Vertical rhythm:** pages open with 40px top padding (56px from sm); home sections run at 56px; inner stacks step 12px, 24px, 32px, 40px.
- **Header:** sticky, 68px tall, cream at 95% with a light backdrop blur and a 2px ink/10 bottom line. A full-width ink demo ribbon sits above it on every page.
- **Breakpoints:** Tailwind defaults (sm 640px, md 768px, lg 1024px). Phone first: navigation collapses to a menu button below md; dish rows go two-up at lg; the manager section strip scrolls sideways on phones and keeps the current tab in view.
- **Fixed phone furniture:** the coral cart bar is fixed to the bottom with safe-area padding; Back to top and toasts lift to clear it (112px and 96px).
- **Touch targets:** 44px minimum (h-11), 48px for primary controls.

## Elevation & Depth

The map is flat. There are no box shadows anywhere (toasts explicitly drop theirs). Depth comes from three things only: the water-to-land colour step, the water-to-shell step for panels, and coastlines that overlap the next band. The sticky header and restaurant strip separate by a 95% cream with a light backdrop blur, not a shadow.

**Shadow Vocabulary:** none. Outlines use an inset 2px ring in ink (or ink at 12 to 15% for resting panels), 3px for emphasis.

**The No Lift Rule.** Nothing floats above the map. If a surface needs separation, give it a coast, a shell fill or an ink ring, never a shadow.

## Shapes

- **Capsules** (999px) for every button, link chip, input, select, nav item, cart control, stepper, badge and toast action.
- **Panels** step down by size: form and feature panels 32px, cards and order tickets 28px, dish rows 26px, selectable tiles 24px, alerts and textareas 22px, insets 20px.
- **Lobes:** `lobe` (46% 54% 42% 58% / 55% 45% 55% 45%) crops every food photo and draws the restaurant mark, home kitchen tiles and decorative land blobs.
- **Plates:** `plate` (14% 22% 16% 24% / 18% 26% 20% 28%) gives a feature panel an organic coast while its corners keep room for text (login demo accounts, contact details).
- **Coastlines:** inline SVG paths with `preserveAspectRatio="none"` form the top and bottom edges of lands (Food Zone sections, Food Zone headland, home hero, footer). The edge is the divider.
- **Borders:** one weight, 2px, in ink or ink at reduced opacity.

## Components

### Buttons
Capsules of flat colour with ink text and an optional round ink chip.
- **Shape:** fully round; 48px default (24px padding, 1rem), 44px small, 56px large; icon-only 48px circle. Weight 800, 10px gap.
- **Variants:** land (default), sun, coral, ink (water text), secondary (transparent with 2px inset ink ring), ghost, danger (alarm ring, fills alarm on hover), danger-solid, link (underlined ink, land-deep decoration on hover).
- **Chip:** a 32px ink circle with a water icon (28px small, 40px large), tucked -12px into the trailing padding. When `live`, it moves to the leading edge. On hover it nudges 2px forward on the expo curve.
- **States:** hover shifts to the lighter hover hex of the same land (or ink at 6 to 8% on transparent variants); active drops 1px; disabled 45% opacity, no pointer events; focus is the global 3px ink outline at 3px offset.

### Cart capsule
The signature commerce control in the header, visible to customers on every screen size: a 44px sun capsule with basket icon, "Cart · ₹total" from sm, and a round ink count chip that pops (scale 0.6 to 1) when the count changes. On the cart page it reverses so the chip leads and gains a 2px ink ring: the world's "you are here".

### Cart bar
On the Food Zone, once the cart has items: a 64px coral capsule fixed to the bottom, ink 2px ring, reading "n items · n orders · ₹total", with an ink "View cart" capsule inside it.

### Restaurant land (signature)
Each restaurant section on the Food Zone stands on its own land colour with a wavy SVG coast above and below. The top coast rises (scaleY 0.15 to 1 from the bottom) as the section scrolls into view, using a scroll-driven `view()` timeline; browsers without support and reduced-motion users get the settled coast. The restaurant name is a headline in ink, followed by "n dishes · a separate order".

### Dish row
A cream-water row (26px radius) on the land: lobe-cropped square photo (88px, 120px from sm), dish name, two-line description in ink-soft, price at 1.25rem 800, and a sun "Add" button with a plus chip. Once in the cart it carries a 2px ink ring and the Add button becomes the quantity stepper.

### Quantity stepper
A 48px sun capsule with 48px round minus and plus buttons (hover ink/10, disabled 35%) around a typed number. Focus inside gives the whole capsule a 3px ink ring.

### Cards and panels
- **Card:** shell fill, 2px ink/12 border, 28px radius. Order tickets use it with a land-coloured header strip for their restaurant.
- **Form panel:** the same shell and border at 32px radius, 24px padding rising to 36 or 40px.
- **Feature panel:** a land fill with `plate` or 32px radius and no border (demo accounts on sun, contact on pond, My restaurant and demo payment on their land).

### Inputs
Field-fill capsules (48px, 20px padding) with a 2px ink/35 border; hover ink/60; focus ink border plus a 4px land/60 halo; invalid alarm border with a coral halo; disabled 60%. Textareas use 22px radius. `Field` puts an 800 label above, a hint in ink-soft below, and replaces the hint with an 800 alarm error.

### Navigation
- **Main nav:** 44px quiet capsules; the current page fills ink with a small land dot on its leading edge. Account menus open as a cream panel with a 2px ink border and 26px radius whose items highlight land.
- **Manager tabs:** 48px capsules on ink/6; the current tab fills ink with its icon in land. Orders carries a coral count chip for unseen orders.
- **Restaurant jump strip:** sticky beneath the header, a sideways-scrolling row of 44px capsules, each in its restaurant's land.

### Demo ribbon
A full-width ink band above the header on every page: "Portfolio demo." in sun 800, the honest disclaimer in water, and a link to the demo accounts.

### Alerts and loading
Alerts are 22px rounded tinted panels with an 800 title (alarm for errors) and an optional recovery capsule; `LoadError` always offers an ink "Try again". The loader is three 12px dots in land, sun and coral, each rising 6px in turn on the expo curve, with an 800 label.

## Do's and Don'ts

### Do:
- **Do** take every restaurant's colour from `landFor()` and use the same land for it on every screen.
- **Do** set all text in ink (#2c2e2a) on lands and water; use ink-soft (#55584f) only for secondary text on water or shell.
- **Do** make every control a capsule (999px) with a minimum height of 44px, and 48px for primary actions.
- **Do** use the ink chip to point forward, and move it to the leading edge only for the live or current state.
- **Do** crop food photos to the `lobe` shape and let them keep their own colour.
- **Do** divide bands with an SVG coastline rather than a rule, border or shadow.
- **Do** keep display type at weight 800, 0.95 line height and -0.045em tracking via the `display` utility.
- **Do** label demo data and demo payment wherever they appear, starting with the ink demo ribbon.
- **Do** gate motion behind `prefers-reduced-motion: no-preference` and use `--ease-out-expo` for it.

### Don't:
- **Don't** use box shadows, hard offset shadows, gradient fills, grain or glassy blur as decoration. The one permitted gradient is the cream-to-transparent edge fade that marks a sideways-scrolling strip on phones; the one permitted blur is the light backdrop blur on the sticky header and restaurant strip.
- **Don't** use white cards with orange accents, or a search bar on top: the delivery-app default this world replaces.
- **Don't** add mascots, badges, points, confetti, tilted stickers or bouncing motion; the product must not feel cartoonish or gamified.
- **Don't** put white text on a land colour; white is for alarm only.
- **Don't** add a second typeface or weights other than 500 and 800.
- **Don't** use small uppercase tracked labels (eyebrows or kickers) above headings.
- **Don't** crop photos into rectangles or plain circles.
- **Don't** invent ratings, testimonials, order counts or delivery times.
