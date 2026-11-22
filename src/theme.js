// Shared UI tokens for the administrative workspace.
const theme = {
  token: {
    colorPrimary: '#26776b', colorInfo: '#26776b', colorSuccess: '#2e7d59', colorWarning: '#a56b18', colorError: '#c14444',
    colorText: '#242a30', colorTextSecondary: '#67717c', colorTextTertiary: '#7b8590',
    colorBgLayout: '#f7f8fa', colorBgContainer: '#ffffff', colorBorder: '#dce1e6', colorBorderSecondary: '#e9ecf0', colorFillAlter: '#f7f8fa',
    borderRadius: 6, borderRadiusLG: 8, controlHeight: 36, controlHeightLG: 44, fontSize: 14,
    fontFamily: "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", lineHeight: 1.6,
    boxShadow: '0 4px 16px rgba(24, 32, 40, 0.08)', boxShadowSecondary: '0 12px 40px rgba(24, 32, 40, 0.12)',
  },
  components: {
    Button: { primaryShadow: 'none', defaultShadow: 'none', dangerShadow: 'none', fontWeight: 500 },
    Card: { headerFontSize: 14, headerHeight: 52, bodyPadding: 24 },
    Table: { headerBg: '#f8f9fb', headerColor: '#626d78', headerSplitColor: 'transparent', cellPaddingBlock: 14, cellPaddingInline: 16, rowHoverBg: '#f8faf9', borderColor: '#e9ecf0', fontSize: 13 },
    Menu: { itemBg: 'transparent', subMenuItemBg: 'transparent', itemHeight: 40, itemMarginInline: 0, itemBorderRadius: 6, itemSelectedBg: '#e6efeb', itemSelectedColor: '#22695e', itemHoverBg: '#eaedf0', itemColor: '#525c66', groupTitleColor: '#7b8590', iconSize: 17 },
    Tabs: { titleFontSize: 13, horizontalItemGutter: 28, horizontalMargin: '0 0 24px 0' },
    Modal: { titleFontSize: 17, paddingContentHorizontalLG: 24 },
    Input: { activeShadow: '0 0 0 3px rgba(38, 119, 107, 0.10)' },
    Select: { optionSelectedBg: '#edf4f1' },
    Tag: { defaultBg: '#f2f4f6', defaultColor: '#626d78' },
    Statistic: { titleFontSize: 13, contentFontSize: 30 },
    Segmented: { trackBg: '#f0f2f5', itemSelectedBg: '#fff' },
    Drawer: { paddingLG: 20 },
    Alert: { colorInfoBg: '#f1f6f3', colorInfoBorder: '#dae6df', colorSuccessBg: '#f1f7f2', colorSuccessBorder: '#dceade', colorWarningBg: '#faf6ed', colorWarningBorder: '#eee3ca', colorErrorBg: '#fcf2f2', colorErrorBorder: '#efdada' },
  },
};
export default theme;
