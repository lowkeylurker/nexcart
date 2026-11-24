# Design: NexCart Badminton (Sport)

The locked design system for the NexCart single-shop badminton platform (`nexcart-fe/` storefront and `nexcart-admin/` Ant Design operations portal), adopting Hallmark **Sport** (`sport`). Every Hallmark run reads this first; change it on purpose.

## System

- Genre: `editorial` (storefront `nexcart-fe/` — catalog, racket spec sheets, checkout) · `modern-minimal` (admin `nexcart-admin/` — app screen scope)
- Shape of the first page: `catalogue` (`nexcart-fe/` — Stage hero + ruled badminton spec sheet) · `app screen` (`nexcart-admin/`)
- Theme: `Sport` (`light/display-condensed/chromatic-volt`, `posture: restrained`)
- Axes: cool concrete light (`L=98, H=250`) / display-condensed (`Saira Condensed 800`, uppercase) / chromatic-volt (`H=120`) · posture: restrained (`volt` is always a fill under ink, `<= 5%` of viewport; never shadows, never gradients)

## Tokens

Source of truth for `nexcart-fe/` (`tokens.css` + mapped onto shadcn/ui variables in `nexcart-fe/src/app/globals.css`):

```css
:root {
  color-scheme: light;

  /* Sport Theme Roles */
  --color-paper: oklch(98% 0.005 250);
  --color-paper-2: oklch(95% 0.006 250);
  --color-paper-3: oklch(91.5% 0.007 250);
  --color-ink: oklch(16% 0.080 260);
  --color-ink-2: oklch(22% 0.060 258);
  --color-muted: oklch(50% 0.020 250);
  --color-rule: oklch(78% 0.008 250);
  --color-rule-2: oklch(36% 0.060 255);
  --color-accent: oklch(88% 0.200 120);      /* Volt fill only — ink text sits on it */
  --color-accent-ink: oklch(16% 0.080 260);  /* Deep blue-black ink on Volt */
  --color-accent-deep: oklch(58% 0.145 125); /* Hover underline & active link */
  --color-focus: oklch(58% 0.145 125);
  --color-slot: oklch(76% 0.07 258);
  --color-error: oklch(52% 0.19 27);
  --color-success: oklch(50% 0.12 150);

  /* Typography */
  --font-display: "Saira Condensed", sans-serif;
  --font-body: "Albert Sans", ui-sans-serif, sans-serif;
  --font-outlier: "JetBrains Mono", ui-monospace, monospace; /* Numeric specs, SKU & prices only */
  --tracking-display: -0.015em;
  --display-weight: 800;

  /* Geometry & Rules (Flat, zero shadows, no pills) */
  --radius-card: 4px;
  --radius-pill: 4px;
  --rule-hair: 1px;
  --rule-bar: 2px;
  --shadow-card: none;

  /* Timing & Layers */
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --dur-micro: 120ms;
  --dur-short: 220ms;
  --dur-long: 420ms;
  --container: 1440px;
  --gutter: 64px;
  --gap-columns: 32px;
}
```

### shadcn/ui & Tailwind v4 Mapping (`nexcart-fe/`)

Map shadcn variables directly onto Sport tokens (per Hallmark `export-formats.md`; omit `--color-accent` / `--color-muted` collision from `@theme inline` or alias `--color-signal`):

```css
:root {
  --radius: var(--radius-card);
  --background: var(--color-paper);
  --foreground: var(--color-ink);
  --card: var(--color-paper);
  --card-foreground: var(--color-ink);
  --popover: var(--color-paper);
  --popover-foreground: var(--color-ink);
  --primary: var(--color-accent);
  --primary-foreground: var(--color-accent-ink);
  --secondary: var(--color-paper-2);
  --secondary-foreground: var(--color-ink);
  --muted: var(--color-paper-2);
  --muted-foreground: var(--color-muted);
  --accent: var(--color-paper-2);
  --accent-foreground: var(--color-ink);
  --destructive: var(--color-error);
  --border: var(--color-rule);
  --input: var(--color-rule);
  --ring: var(--color-focus);
}
```

### Typography & Voice Rules (`Sport`)

- **Display (`h1, h2, h3`):** `Saira Condensed 800`, `text-transform: uppercase`, `letter-spacing: -0.015em`, `line-height: 1.02` minimum when wrapped, upright/roman (never italic/slanted).
- **Body (`Albert Sans` 400/500):** Sentence case, `16px+` body, `500` step-smaller untracked for labels, captions, nav links, and table headers.
- **Technical Specs & Prices (`JetBrains Mono` 500):** `font-variant-numeric: tabular-nums` for weights (`3u`, `4u`), string tensions (`28 lbs`, `11.5 kg`), SKU codes (lowercase/sentence-case at small sizes), and prices (`3.890.000đ`). Never use mono for headings or UI labels.

## Controls

- **Primary:** Volt fill (`--color-accent`) with deep blue-black ink (`--color-accent-ink`), `4px` radius (`--radius-card`), `36px–44px` hit target, `Saira Condensed 800` uppercase (on storefront), zero box-shadow.
- **Secondary:** Transparent fill with `2px` `--color-ink` border, `4px` radius, hover to `--color-paper-2`.
- **Inputs & Selects:** `4px` radius, `1px` `--color-rule` border, `--color-paper` background, `--color-focus` `2px` instant focus ring (`:focus-visible`).
- **Tables & Cards:** Prefer `1px` `--color-rule` hairline rows bounded top/bottom by `2px` `--color-rule-2` bar rules over boxed shadow cards; raised wells use `--color-paper-2`.

## Motion

- **Character:** `still` — only state feedback moves (deep-volt link underline on hover, `1px` `:active` press, row highlight to `--color-paper-2`). No scroll reveal, no parallax, no `transition: all`, full `prefers-reduced-motion: reduce` support.

## Variants

### Storefront (`nexcart-fe/`)

- Runs **Sport** in full (`tokens.css` + `base.css` rules imported right after `@import 'tailwindcss'`), replacing the legacy indigo/purple palette and `.loader` gradient.
- Photography follows `Sport` duotone ink treatment (`grayscale(1) contrast(1.2)` + multiply/lighten ink scrim in `[data-slot]`, `4px` radius, `1px` inset ink outline), keeping hero copy concise (`<= 7` word headline, `<= 12` word lead).

### Admin Operations Portal (`nexcart-admin/`)

- Maps Ant Design 6 `ThemeConfig` (`nexcart-admin/src/lib/themeConfig.ts`) cleanly to Sport's cool concrete + deep blue-black + Volt palette (`app screen` scope):
  - `colorBgLayout: "#eff2f6"` / `colorBgContainer: "#f8f9fb"` / `colorBorder: "#b7bcc7"` / `borderRadius: 4` / `borderRadiusLG: 4`
  - Dark `Sider`: `#0c1738` (blue-black ink ground), active menu item Volt fill `#c8f526` with ink `#0c1738` text (never Volt text on white!)
  - Primary Ant `Button`: `#c8f526` fill with `#0c1738` ink text (`colorPrimaryTextActive`, high contrast), `controlHeight: 36`, `fontFamily: '"Albert Sans", "Inter", sans-serif'`
  - Replace the legacy indigo/purple gradient icon tile in `AdminLayout.tsx` with a flat ink/volt square mark.

## Exports

- Storefront tokens & Tailwind v4 entry: `nexcart-fe/src/app/globals.css` (+ `tokens.css` & `base.css` on `/hallmark redesign`)
- Storefront shadcn/ui config: `nexcart-fe/components.json`
- Admin Ant Design 6 tokens: `nexcart-admin/src/lib/themeConfig.ts`
