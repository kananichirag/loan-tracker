import type { CapacitorConfig } from "@capacitor/cli";

// The app needs its server (login + MongoDB), so the native app loads the deployed site.
// Set CAP_SERVER_URL (e.g. https://your-app.vercel.app) before running `npx cap sync`.
const url = process.env.CAP_SERVER_URL;

const config: CapacitorConfig = {
  appId: "com.loantracker.admin",
  appName: "Shree Kuber Finance",
  webDir: "capacitor-shell",
  server: url ? { url, cleartext: url.startsWith("http://") } : undefined,
  android: { allowMixedContent: false },
  ios: { contentInset: "never" },
};

export default config;
