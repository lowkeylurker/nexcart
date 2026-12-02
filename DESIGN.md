# Design NexCart Badminton

## Storefront `nexcart-fe/`

**Sân Xanh** uses warm ivory surfaces, deep green ink and a soft lime accent. The visual system includes matching light and dark palettes. Settings can follow the system theme or store an explicit selection on the device. The visual system applies to the entire buyer storefront, including discovery, product detail, cart, checkout, account, help pages, authentication and chat.

- Shared colors live in [tokens.css](nexcart-fe/src/app/tokens.css). Main paper is `#f4f1e8`, raised paper is `#e8e5dc`, ink is `#182c24`, accent fills are `#d7eea2`, and focus and accent text use `#276645` on light surfaces.
- [globals.css](nexcart-fe/src/app/globals.css) maps semantic Tailwind and shadcn/ui colors, including legacy utility aliases. Success, warning, order status and destructive states carry their own meaning.
- [Root layout](nexcart-fe/src/app/layout.tsx) loads Be Vietnam Pro with Latin and Vietnamese subsets. The same family covers headings, controls, labels and numeric values. Headings use sentence case, with weight and size establishing hierarchy. Prices and numeric specifications use tabular figures.
- Storefront controls use 8 px corners. Cards and panels use 14 px, and large photographs use 16 px. A 4 px radius is reserved for compact details such as badges or handles. Full rounding is reserved for circles, avatars and status indicators. Images from the catalog keep their color. The home uses the natural green court photograph.
- Home starts with real category links and a stocked featured racket. The racket category lists specifications beside each product. Links and controls have visible focus. Hover changes color or border. Dialogs and menus use a short fade, and edge drawers retain their directional motion. Loading placeholders stay still. Motion respects reduced-motion preferences.

### Admin Operations Portal (`nexcart-admin/`)

- Maps Ant Design 6 `ThemeConfig` (`nexcart-admin/src/lib/themeConfig.ts`) cleanly to Sport's cool concrete + deep blue-black + Volt palette (`app screen` scope):
  - `colorBgLayout: "#eff2f6"` / `colorBgContainer: "#f8f9fb"` / `colorBorder: "#b7bcc7"` / `borderRadius: 4` / `borderRadiusLG: 4`
  - Dark `Sider`: `#0c1738` (blue-black ink ground), active menu item Volt fill `#c8f526` with ink `#0c1738` text (never Volt text on white!)
  - Primary Ant `Button`: `#c8f526` fill with `#0c1738` ink text (`colorPrimaryTextActive`, high contrast), `controlHeight: 36`, `fontFamily: '"Albert Sans", "Inter", sans-serif'`
  - Replace the legacy indigo/purple gradient icon tile in `AdminLayout.tsx` with a flat ink/volt square mark.
