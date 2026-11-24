import type { ThemeConfig } from "antd";

/**
 * Ant Design 6 Theme Configuration — Hallmark Sport (DESIGN.md)
 *
 * - Ground: cool concrete #eff2f6 (layout) / #f8f9fb (container)
 * - Ink: deep blue-black #0c1738
 * - Signal: Volt #c8f526 (fill under #0c1738 ink only)
 * - Radius: 4px flat geometry, crisp rules, zero heavy shadows
 */
export const themeConfig: ThemeConfig = {
  token: {
    colorPrimary: "#c8f526",
    colorPrimaryHover: "#b9e81c",
    colorPrimaryActive: "#a7d513",
    colorPrimaryBg: "#f2fbd0",
    colorPrimaryBgHover: "#e7f7aa",
    colorPrimaryText: "#0c1738",
    colorPrimaryTextHover: "#0c1738",
    colorPrimaryTextActive: "#0c1738",

    colorInfo: "#0c1738",
    colorSuccess: "#1c7c54",
    colorWarning: "#b7791f",
    colorError: "#c53030",

    colorLink: "#0c1738",
    colorLinkHover: "#3e6b17",
    colorLinkActive: "#0c1738",

    borderRadius: 4,
    borderRadiusLG: 4,
    borderRadiusSM: 4,

    fontFamily:
      'var(--font-albert-sans), "Albert Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    fontSize: 14,
    fontSizeHeading1: 36,
    fontSizeHeading2: 28,
    fontSizeHeading3: 22,
    fontSizeHeading4: 18,
    fontSizeHeading5: 15,

    colorBgContainer: "#f8f9fb",
    colorBgLayout: "#eff2f6",
    colorBgElevated: "#f8f9fb",

    colorBorder: "#b7bcc7",
    colorBorderSecondary: "#d5d9e2",

    colorText: "#0c1738",
    colorTextSecondary: "#4b556b",
    colorTextTertiary: "#6b7387",
    colorTextQuaternary: "#9ca3b4",
  },
  components: {
    Layout: {
      headerBg: "#f8f9fb",
      headerHeight: 64,
      headerPadding: "0 24px",
      bodyBg: "#eff2f6",
      siderBg: "#0c1738",
      triggerBg: "#15234d",
      triggerColor: "#f8f9fb",
    },
    Menu: {
      darkItemBg: "#0c1738",
      darkItemSelectedBg: "#c8f526",
      darkItemHoverBg: "rgba(255, 255, 255, 0.08)",
      darkSubMenuItemBg: "#081028",
      darkItemColor: "rgba(248, 249, 251, 0.72)",
      darkItemSelectedColor: "#0c1738",
      itemBorderRadius: 4,
    },
    Button: {
      borderRadius: 4,
      controlHeight: 36,
      fontWeight: 600,
      primaryColor: "#0c1738",
    },
    Input: {
      borderRadius: 4,
      controlHeight: 36,
      colorBgContainer: "#f8f9fb",
    },
    Select: {
      borderRadius: 4,
      controlHeight: 36,
    },
    Table: {
      borderRadius: 4,
      headerBg: "#eff2f6",
      headerColor: "#0c1738",
      rowHoverBg: "#eff2f6",
    },
    Card: {
      borderRadiusLG: 4,
      boxShadowTertiary: "none",
    },
    Statistic: {
      titleFontSize: 13,
      contentFontSize: 24,
    },
    Form: {
      itemMarginBottom: 20,
      verticalLabelPadding: "0 0 8px",
    },
  },
};
