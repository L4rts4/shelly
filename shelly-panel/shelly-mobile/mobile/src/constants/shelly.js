//esimerkkilaitteet ja värit
export const DEMO_DEVICES = [
  { host: "demo-1", type: "Switch", name: "Olohuoneen valo", status: { output: true, apower: 42.3, voltage: 231, current: 0.18 } },
  { host: "demo-2", type: "Switch", name: "Pesukone", status: { output: false, apower: 0 } },
  { host: "demo-3", type: "Light", name: "Ruokailutilan dimmeri", status: { output: true, brightness: 25, apower: 17.5,  voltage: 231, current: 0.28 } },
];

export const DEVICE_NAME_KEY = "shelly-device-names";

export const COLORS = {
  light: { bg: "#F5F5F7", text: "#1D1D1F", sub: "#86868B", card: "#FFFFFF", border: "#E5E5EA", accent: "#0071E3" },
  dark: { bg: "#000000", text: "#F5F5F7", sub: "#86868B", card: "#1C1C1E", border: "#38383A", accent: "#0A84FF" },
};
