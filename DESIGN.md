# Design: NexCart

The locked design system for the NexCart multi-application e-commerce platform (`nexcart-fe` storefront/seller portal and `nexcart-admin` Ant Design portal), synthesized from `nexcart-fe/src/app/globals.css`, `nexcart-fe/components.json`, and `nexcart-admin/src/lib/themeConfig.ts`. Every Hallmark run reads this first; change it on purpose.

## System

- Genre: `modern-minimal` (B2B seller & admin operational screens) · `editorial` (buyer storefront landing/catalog/content pages)
- Shape of the first page: Storefront `catalogue` / `app screen` (`max-w-7xl` centered container in `Container`) · Admin `app screen` (`256px`/`80px` collapsible `Sider` + `64px` sticky `Header` + `24px`-padded `Content`)
- Theme: `custom` (vibe: `"indigo-slate commerce clarity, crisp white light & deep violet-dark"`)
- Axes: light paper (`#ffffff` / `#f5f5f5` layout) + optional violet-tinted dark (`#121222` equiv.) / clean neo-grotesque sans (`Roboto` in FE, `Inter` in Admin) / indigo primary (`#464b9f`) with plum secondary (`#854c9d`) · posture: utilitarian clarity in admin/seller tools, approachable commerce hierarchy in buyer storefront

## Tokens

`nexcart-fe/src/app/globals.css` (`:root`, `.dark`, `@theme inline`) and `nexcart-admin/src/lib/themeConfig.ts` (`themeConfig.token`) are the source of truth. Mapped to Hallmark roles:

```css
:root {
  /* Hallmark roles mapped to NexCart Light */
  --color-paper: var(--background);           /* oklch(1 0 0) / #ffffff */
  --color-paper-2: #fafafa;                   /* Admin table headerBg & subtle card tint */
  --color-paper-3: var(--secondary);          /* oklch(0.968 0.007 247.896) / #f5f5f5 Admin layoutBg */
  --color-ink: var(--foreground);             /* oklch(0.129 0.042 264.695) / #000000e0 in Admin */
  --color-ink-2: var(--secondary-foreground); /* oklch(0.208 0.042 265.755) / #00000073 in Admin */
  --color-muted: var(--muted-foreground);     /* oklch(0.554 0.046 257.417) */
  --color-rule: var(--border);                /* oklch(0.929 0.013 255.508) / #d9d9d9 in Admin */
  --color-accent: var(--mainColor1-600);      /* #464b9f / oklch(0.4545 0.1339 277.09) Indigo */
  --color-accent-2: var(--mainColor2-800);    /* #854c9d Plum Secondary */
  --color-accent-ink: var(--primary-foreground); /* oklch(0.984 0.003 247.858) / #ffffff */
  --color-focus: var(--ring);                 /* oklch(0.704 0.04 256.788) */
  --color-error: var(--destructive);          /* oklch(0.577 0.245 27.325) / #ff4d4f in Admin */
  --color-success: #52c41a;                   /* Admin colorSuccess; --chart-2 in FE */

  /* Typography */
  --font-display: var(--roboto), var(--font-inter), "Inter", "Roboto", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --font-body: var(--roboto), var(--font-inter), "Inter", "Roboto", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;

  /* Geometry */
  --radius-card: 10px;   /* FE --radius: 0.625rem (Card uses rounded-xl); Admin borderRadiusLG: 8px */
  --radius-control: 6px; /* FE rounded-md on Button/Input/Badge; Admin borderRadius: 6px */
  --rule-hair: 1px;
  --shadow-card: 0 1px 2px 0 rgba(0, 0, 0, 0.03), 0 1px 6px -1px rgba(0, 0, 0, 0.02);
}

.dark {
  /* nexcart-fe Dark Theme (deep indigo-charcoal) */
  --color-paper: var(--background);           /* oklch(0.14 0.02 280) */
  --color-paper-2: var(--card);               /* oklch(0.18 0.03 275) */
  --color-paper-3: var(--muted);              /* oklch(0.32 0.06 290) */
  --color-ink: var(--foreground);             /* oklch(0.94 0.02 300) */
  --color-muted: var(--muted-foreground);     /* oklch(0.75 0.05 280) */
  --color-rule: var(--border);                /* oklch(0.3 0.01 280) */
  --color-accent: var(--primary);             /* oklch(0.66 0.1 270) / #494a91 */
  --color-accent-2: var(--secondary);         /* oklch(0.55 0.13 315) / #4d385d */
}
```

### Brand Palette & Order-Status Semantics

- **Primary Indigo (`mainColor1`):** `100: #9595c9` · `200: #8786c0` · `400: #6666ae` · `600: #464b9f` (brand anchor) · `800: #2f2f89` (hover/active `#6666ae` / `#2f2f89` in Admin). Dark overrides: `#2a2a4a`, `#2f3059`, `#3a3d75`, `#494a91`, `#6666ae`.
- **Secondary Plum (`mainColor2`):** `100: #ceacd1` · `300: #c29bc8` · `800: #854c9d`. Dark overrides: `#3a2f44`, `#4d385d`, `#6f3a86`.
- **Semantic Order / Chart Tokens (`nexcart-fe/src/app/globals.css`):** `aborted` (`--chart-1`: `oklch(0.646 0.222 41.116)`), `delivered` (`--chart-2`: `oklch(0.6 0.118 184.704)`), `delivering` (`--chart-3`: `oklch(0.398 0.07 227.392)`), `packaging` (`--chart-4`: `oklch(0.828 0.189 84.429)`), `pending` (`--chart-5`: `oklch(0.769 0.188 70.08)`).
- **Admin Semantic Tokens (`nexcart-admin/src/lib/themeConfig.ts`):** `colorSuccess: #52c41a`, `colorWarning: #faad14`, `colorError: #ff4d4f`, `colorInfo: #464b9f`.

## Controls

- **Primary (`Button`):**
  - Storefront FE (`nexcart-fe/src/components/ui/button.tsx`): `bg-primary text-primary-foreground` (`#464b9f` / light ink), `rounded-md` (`6px`), `h-9` (`36px` default; `sm: h-8`, `lg: h-10`, `icon: size-9`), `font-medium` (`500`), `:focus-visible` ring `ring/50` (`3px`).
  - Admin (`nexcart-admin/src/lib/themeConfig.ts`): Ant Design `Button` (`colorPrimary: #464b9f`), `borderRadius: 6`, `controlHeight: 36`, `fontWeight: 500`.
- **Secondary / Outline / Ghost:** Same height (`36px`) and radius (`6px`), transparent or `--secondary` fill, `1px` `--border` rule.
- **Inputs & Selects:** `h-9` (`36px` FE `Input` / Admin `controlHeight: 36`), `borderRadius: 6px`, `1px` `--input` (`#d9d9d9` in Admin).
- **Cards & Tables:**
  - FE `Card`: `rounded-xl`, `bg-card`, `1px` `--border`, `shadow-sm`.
  - Admin `Card` & `Table`: `borderRadiusLG: 8`, `Table.headerBg: #fafafa`, `Table.rowHoverBg: #f5f5f5`, `Card.boxShadowTertiary` subtle elevation.
- **Badges & Tags:** FE `Badge` uses `rounded-md px-2 py-0.5 text-xs font-medium` in sentence/normal tracking (no tracked uppercase labels).

## Motion

- **Character:** `brisk` (`0.2s` sider collapse in `AdminLayout`, `0.3s` `fadeIn` utility, Tailwind `tw-animate-css` transitions).
- **New Hallmark Pages Rule:** Never introduce `transition: all` on new UI components (existing `nexcart-fe/src/components/ui/button.tsx` uses `transition-all` — narrow to `transition-[color,background-color,border-color,box-shadow,transform]` whenever refactoring UI controls); animate `transform` and `opacity` only, and guard animations with `@media (prefers-reduced-motion: reduce)`.

## Variants

### Storefront & Seller Portal (`nexcart-fe/`)

- **Stack:** Next.js 15, Tailwind CSS v4 (`@import 'tailwindcss'`), shadcn/ui (`style: "new-york"`, `baseColor: "slate"`, `lucide-react`), Radix UI primitives, `next-themes` (`attribute='class'`, `defaultTheme='system'`), `sonner` (`<Toaster richColors />`).
- **Font:** `Roboto` loaded via `next/font/google` (`--roboto`, applied via `roboto.className` on `<body>` in `nexcart-fe/src/app/layout.tsx`). *(Note: `globals.css` `@theme inline` still binds `--font-sans` to `--font-geist-sans`; align new token consumers to `var(--roboto)` or update `--font-sans` explicitly if adding custom `@theme` utilities.)*
- **Container:** `Container` (`nexcart-fe/src/components/ui/container.tsx`) caps content at `max-w-7xl` (`1280px`) with responsive gutters `px-4 sm:px-6 lg:px-8`.

### Admin Portal (`nexcart-admin/`)

- **Stack:** Next.js 16, Ant Design 6 (`antd@^6.2.2` + `@ant-design/nextjs-registry`), Ant Design Icons (`@ant-design/icons`), plain CSS (`nexcart-admin/src/app/globals.css`, no Tailwind).
- **Font:** `Inter` loaded via `next/font/google` (`--font-inter`, `14px` Ant base font size, `16px` HTML root, heading scale `38 / 30 / 24 / 20 / 16`).
- **Shell:** Dark Ant Design `Sider` (`#001529`, trigger `#002140`, selected menu item `#464b9f`), white sticky `Header` (`#ffffff`, `64px`), `#f5f5f5` layout background, `#ffffff` `8px`-rounded `Content` surface.

## Hallmark Guardrails for New & Redesigned Pages

- **Reuse existing token names:** In `nexcart-fe/`, map Hallmark tokens to `--background`, `--foreground`, `--primary`, `--secondary`, `--muted`, `--accent`, `--border`, `--ring` (`export-formats.md` shadcn/ui guidance) instead of creating colliding `@theme` names.
- **Floor fixes when touching existing UI via `/hallmark redesign`:**
  - Add `overflow-x: clip` on `html, body` (neither app sets it yet).
  - Avoid extending the purple-to-indigo gradient (`AdminLayout` logo box `#464b9f -> #854c9d`, FE `.loader` box-shadow) onto new marketing/hero surfaces (Floor #11).
  - Replace any `transition-all` with explicit property transitions (Floor #2).

## Exports

- Storefront CSS tokens & Tailwind v4 `@theme inline`: `nexcart-fe/src/app/globals.css`
- Storefront shadcn/ui manifest: `nexcart-fe/components.json`
- Admin Ant Design 6 `ThemeConfig`: `nexcart-admin/src/lib/themeConfig.ts`
- Admin base CSS: `nexcart-admin/src/app/globals.css`
