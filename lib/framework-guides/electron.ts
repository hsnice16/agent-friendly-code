import type { FrameworkGuide } from "./types";

export const ELECTRON: FrameworkGuide = {
  slug: "electron",
  published: "2026-12-29",
  label: "Electron",
  kind: "app",
  languages: ["TypeScript", "JavaScript"],
  repos: [
    "github/microsoft/vscode",
    "github/dyad-sh/dyad",
    "github/bitwarden/clients",
    "github/OpenHands/OpenHands",
    "github/pingdotgg/t3code",
    "github/Doka-NT/Taviraq",
  ],
  frameworkRepo: "github/electron/electron",
  intro:
    "An Electron app is several programs: a main process with Node.js, renderers without it, and preload scripts between them. Say which directory is which, how the UI calls the main process, and how to test the built app.",
  commands: [
    { cmd: "npm start", note: "runs the app; `electron-forge start` in a Forge project" },
    { cmd: "npm run package", note: "Forge: an unpacked app for this platform, enough to test a build" },
    { cmd: "npm run make", note: "Forge: the installers; it runs `package` first, so it is slow" },
    {
      cmd: "npx @electron/rebuild",
      note: "recompiles native modules for Electron's ABI after an install; Forge does it for you",
    },
  ],
  layout: [
    "Which directories hold main, preload and renderer code, and which each bundler config builds.",
    "Where IPC channels are defined, and the files to change to add one: handler, preload bridge, renderer types.",
    "Whether end-to-end tests launch the source or a packaged app. Playwright starts either through `_electron.launch()`.",
  ],
  rules: [
    "Keep `contextIsolation` and `sandbox` on and `nodeIntegration` off; turning Node.js on in a renderer also turns its sandbox off.",
    "Expose one function per action through `contextBridge`; never hand the page `ipcRenderer.send` itself.",
    "Check the sender of every IPC message in the main process before acting on it.",
    "A `NODE_MODULE_VERSION` error means a native module was built for another Node.js: rebuild it, don't change its version.",
  ],
  sources: [
    "https://www.electronjs.org/docs/latest/tutorial/process-model",
    "https://www.electronjs.org/docs/latest/tutorial/security",
    "https://www.electronjs.org/docs/latest/tutorial/context-isolation",
    "https://www.electronjs.org/docs/latest/tutorial/using-native-node-modules",
    "https://www.electronjs.org/docs/latest/tutorial/tutorial-packaging",
    "https://www.electronforge.io/cli",
    "https://playwright.dev/docs/api/class-electron",
  ],
  related: ["react", "typescript"],
};
