import { defineConfig } from "doomed";

export default defineConfig({
  id: "dev.institute.app",
  name: "Institute",
  version: "0.3.0",
  entry: "src/app.tsx",
  server: "http://localhost:4200",
  window: { width: 1200, height: 820, chromeless: true },
  design: {
    theme: "dark",
    page: 0,
    text: { xs: 12, sm: 13, md: 15, lg: 19, xl: 26 },
    // Concentric corner geometry:
    //   lg (22) with 14px padding -> sm (8) inner corners
    //   md (14) with 6px padding  -> sm (8) inner keycaps
    radius: { sm: 8, md: 14, lg: 22 },
    color: {
      background: { light: 0xe2e2dc, dark: 0x0e0f11 },
      surfaceLow: { light: 0xd6d6cf, dark: 0x070809 },
      surface: { light: 0xf4f4f0, dark: 0x1b1e23 },
      surfaceHigh: { light: 0xffffff, dark: 0x252930 },
      control: { light: 0xeaeae4, dark: 0x22262d },
      border: { light: 0xc8c8bf, dark: 0x2d323b },
      borderStrong: { light: 0xaaaaa0, dark: 0x424854 },
      text: { light: 0x17181b, dark: 0xf2f2ed },
      muted: { light: 0x555860, dark: 0x9499a3 },
      accent: { light: 0xc93a10, dark: 0xcf3d12 },
      info: { light: 0x1d68b8, dark: 0x68b5f6 },
      success: { light: 0x05885b, dark: 0x34d399 },
      warning: { light: 0xb45309, dark: 0xf59e0b },
      danger: { light: 0xc82828, dark: 0xf87171 },
      contrast: { light: 0xffffff, dark: 0xffffff },
    },
  },
});
