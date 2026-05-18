import { app, BrowserWindow } from "electron";

const createWindow = (): void => {
  const window = new BrowserWindow({
    width: 1440,
    height: 940,
    backgroundColor: "#0a0f12",
    title: "CITADEL",
    webPreferences: {
      contextIsolation: true
    }
  });

  const url = process.env.CLIENT_URL ?? "http://127.0.0.1:5173";
  window.loadURL(url);
};

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
