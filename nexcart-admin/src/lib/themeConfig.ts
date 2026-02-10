import type { ThemeConfig } from "antd";

/**
 * Ant Design Theme Configuration
 * Colors mapped from the Buyer App (nexcart-fe) design system
 *
 * Brand Colors:
 * - Primary (mainColor1-600): #464b9f (Indigo)
 * - Primary variants: #9595c9 (100), #8786c0 (200), #6666ae (400), #2f2f89 (800)
 * - Secondary (mainColor2): #854c9d (Purple)
 * - Secondary variants: #ceacd1 (100), #c29bc8 (300)
 */

export const themeConfig: ThemeConfig = {
  token: {
    // Primary Brand Color (Indigo)
    colorPrimary: "#464b9f",
    colorPrimaryHover: "#6666ae",
    colorPrimaryActive: "#2f2f89",
    colorPrimaryBg: "#9595c9",
    colorPrimaryBgHover: "#8786c0",

    // Info color (using primary)
    colorInfo: "#464b9f",

    // Success
    colorSuccess: "#52c41a",

    // Warning
    colorWarning: "#faad14",

    // Error/Destructive
    colorError: "#ff4d4f",

    // Link color
    colorLink: "#464b9f",
    colorLinkHover: "#6666ae",
    colorLinkActive: "#2f2f89",

    // Border radius (matching rounded look from Buyer App)
    borderRadius: 6,
    borderRadiusLG: 8,
    borderRadiusSM: 4,

    // Typography
    fontFamily:
      'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    fontSize: 14,
    fontSizeHeading1: 38,
    fontSizeHeading2: 30,
    fontSizeHeading3: 24,
    fontSizeHeading4: 20,
    fontSizeHeading5: 16,

    // Layout
    colorBgContainer: "#ffffff",
    colorBgLayout: "#f5f5f5",
    colorBgElevated: "#ffffff",

    // Border
    colorBorder: "#d9d9d9",
    colorBorderSecondary: "#f0f0f0",

    // Text
    colorText: "#000000e0",
    colorTextSecondary: "#00000073",
    colorTextTertiary: "#00000045",
    colorTextQuaternary: "#00000025",
  },
  components: {
    Layout: {
      headerBg: "#ffffff",
      headerHeight: 64,
      headerPadding: "0 24px",
      bodyBg: "#f5f5f5",
      siderBg: "#001529",
      triggerBg: "#002140",
      triggerColor: "#fff",
    },
    Menu: {
      darkItemBg: "#001529",
      darkItemSelectedBg: "#464b9f",
      darkItemHoverBg: "rgba(255, 255, 255, 0.08)",
      darkSubMenuItemBg: "#000c17",
      darkItemColor: "rgba(255, 255, 255, 0.65)",
      darkItemSelectedColor: "#ffffff",
      itemBorderRadius: 6,
    },
    Button: {
      borderRadius: 6,
      controlHeight: 36,
      fontWeight: 500,
    },
    Input: {
      borderRadius: 6,
      controlHeight: 36,
    },
    Select: {
      borderRadius: 6,
      controlHeight: 36,
    },
    Table: {
      borderRadius: 8,
      headerBg: "#fafafa",
      headerColor: "#000000e0",
      rowHoverBg: "#f5f5f5",
    },
    Card: {
      borderRadiusLG: 8,
      boxShadowTertiary:
        "0 1px 2px 0 rgba(0, 0, 0, 0.03), 0 1px 6px -1px rgba(0, 0, 0, 0.02), 0 2px 4px 0 rgba(0, 0, 0, 0.02)",
    },
    Statistic: {
      titleFontSize: 14,
      contentFontSize: 24,
    },
    Form: {
      itemMarginBottom: 20,
      verticalLabelPadding: "0 0 8px",
    },
  },
};
