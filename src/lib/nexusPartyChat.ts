/* eslint-disable @typescript-eslint/ban-types -- Embed messages are external input and are validated before use. */
import { useEffect, useState } from "react";

import { setNexusPartyChatAuthHost } from "./nexusPartyChatAuth";
import { handleNexusPartyChatLink, nexusPartyChat, nexusPartyChatNativeHost, setNexusPartyChatLinkHost } from "./nexusPartyChatLinks";

export { nexusPartyChat };

const paletteTokens = ["base", "surface", "raised", "border", "ink", "muted", "accent", "accentInk"] as const;

export function useNexusPartyChatAppearance() {
  const [appearance, setAppearance] = useState<"light" | "dark">("dark");
  useEffect(() => {
    if (!nexusPartyChat) return;
    const native = nexusPartyChatNativeHost();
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
      setNexusPartyChatLinkHost("linkActions" in message && message.linkActions === true ? event.origin : undefined);
      setNexusPartyChatAuthHost("authActions" in message && message.authActions === true ? event.origin : undefined);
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
    window.addEventListener("click", handleNexusPartyChatLink);
    window.addEventListener("auxclick", handleNexusPartyChatLink);
    ready();
    return () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener("click", handleNexusPartyChatLink);
      window.removeEventListener("auxclick", handleNexusPartyChatLink);
      setNexusPartyChatLinkHost(undefined);
      setNexusPartyChatAuthHost(undefined);
    };
  }, []);
  return appearance;
}
