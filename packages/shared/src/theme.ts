export interface CrashworldTheme {
  palette: {
    bg: string;
    hud: string;
    hudEdge: string;
    text: string;
    muted: string;
    danger: string;
    accent: string;
    storm: string;
    repair: string;
    machine: string;
  };
  lighting: {
    cockpitRed: number;
    utilityWhite: number;
    stormAmbient: number;
    exteriorFogDensity: number;
  };
}

export const themeTokens: CrashworldTheme = {
  palette: {
    bg: "#090a0d",
    hud: "rgba(10, 12, 15, 0.7)",
    hudEdge: "rgba(181, 148, 119, 0.22)",
    text: "#d7d4cd",
    muted: "#8f8881",
    danger: "#d35f46",
    accent: "#b69578",
    storm: "#e59c67",
    repair: "#8bc2a9",
    machine: "#c8b16f"
  },
  lighting: {
    cockpitRed: 0.85,
    utilityWhite: 0.45,
    stormAmbient: 0.38,
    exteriorFogDensity: 0.024
  }
};
