import React from "react";
import { createRoot } from "react-dom/client";
import { App as CapacitorApp } from "@capacitor/app";
import MovieHub from "../src/main.jsx";

import "../src/styles.css";
import "../src/reference-layout.css";
import "../src/liquid-glass-theme.css";
import "../app/globals.css";
import "../app/movibox-reference.css";
import "../app/movibox-app-rebuild.css";

window.__ZXH_NATIVE_APP__ = true;
window.__ZXH_API_BASE__ = "https://zxh-official-movies-hub.vercel.app";

CapacitorApp.addListener("backButton", () => {
  const handled = window.dispatchEvent(new Event("zxh-native-back", { cancelable: true }));
  if (!handled) CapacitorApp.exitApp();
});

createRoot(document.getElementById("root")).render(
  <React.StrictMode><MovieHub /></React.StrictMode>
);
