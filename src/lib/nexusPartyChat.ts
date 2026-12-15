import { useEffect, useState } from "react";

export const nexusPartyChat = new URLSearchParams(location.search).get("embed") === "nexus-os";

const paletteTokens = ["base", "surface", "raised", "border", "ink", "muted", "accent", "accentInk"] as const;

export function useNexusPartyChatAppearance() {
  const [appearance, setAppearance] = useState<"light" | "dark">("dark");
  useEffect(() => {
    if (!nexusPartyChat) return;
    const native = (window as Window & { ReactNativeWebView?: { postMessage: (text: string) => void } }).ReactNativeWebView;
    const ready = () => {
      if (parent !== window) parent.postMessage("nexus-os:party-chat:ready", "*");
      native?.postMessage("nexus-os:party-chat:ready");
    };
    const onMessage = (event: MessageEvent<unknown>) => {
      if (event.source !== parent || (parent === window && !native)) return;
      if (event.data === "nexus-os:party-chat:ping") {
        ready();
        return;
      }
      const message = event.data;
      if (!message || typeof message !== "object" || !("type" in message) ||
          message.type !== "nexus-os:party-chat:theme" || !("mode" in message) ||
          (message.mode !== "dark" && message.mode !== "light") || !("colors" in message) ||
          !message.colors || typeof message.colors !== "object") return;
      const colors = message.colors as Record<string, unknown>;
      const root = document.documentElement;
      for (const token of paletteTokens) {
        const value = colors[token];
        const valid = typeof value === "string" && value.length <= 96 && CSS.supports("color", value);
        if (valid) root.style.setProperty(`--nos-party-${token}`, value);
        else root.style.removeProperty(`--nos-party-${token}`);
      }
      setAppearance(message.mode);
    };
    window.addEventListener("message", onMessage);
    ready();
    return () => window.removeEventListener("message", onMessage);
  }, []);
  return appearance;
}
