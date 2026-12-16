export const nexusPartyChat = new URLSearchParams(location.search).get("embed") === "nexus-os";
export const nexusPartyChatFrame = nexusPartyChat && (parent !== window || Boolean(nexusPartyChatNativeHost()));

type NativeHost = { postMessage: (text: string) => void };
type LinkAction = "open" | "copy";

export function nexusPartyChatNativeHost(): NativeHost | undefined {
  return parent === window
    ? (window as Window & { ReactNativeWebView?: NativeHost }).ReactNativeWebView
    : undefined;
}

let linkHostOrigin: string | undefined;

export function setNexusPartyChatLinkHost(origin: string | undefined) {
  linkHostOrigin = origin;
}

function requestHostAction(value: string, action: LinkAction): boolean {
  if (!nexusPartyChat || linkHostOrigin === undefined || navigator.userActivation?.isActive === false) return false;

  let url: URL;
  try {
    url = new URL(value, location.href);
  } catch {
    return false;
  }
  if ((url.protocol !== "https:" && url.protocol !== "http:") || url.username || url.password || url.href.length > 8192) {
    return false;
  }

  const request = { type: "nexus-os:party-chat:link", action, url: url.href };
  if (parent !== window) {
    // A packaged NOS window has an opaque file:// origin. Target that parent window only.
    parent.postMessage(request, linkHostOrigin === "null" ? "*" : linkHostOrigin);
    return true;
  }
  const native = nexusPartyChatNativeHost();
  if (!native) return false;
  native.postMessage(JSON.stringify(request));
  return true;
}

export function handleNexusPartyChatLink(event: MouseEvent) {
  if (!event.isTrusted || event.defaultPrevented || event.button > 1 || !(event.target instanceof Element)) return;
  const link = event.target.closest<HTMLAnchorElement>('a[target="_blank"][href]:not([download])');
  if (link && requestHostAction(link.href, "open")) event.preventDefault();
}

export function openPartyChatLink(url: string) {
  if (!requestHostAction(url, "open")) window.open(url, "_blank", "noopener,noreferrer");
}

function copyThroughSelection(text: string): boolean {
  if (typeof document.execCommand !== "function") return false;

  const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const selection = document.getSelection();
  const ranges: Range[] = [];
  for (let i = 0; selection && i < selection.rangeCount; i++) ranges.push(selection.getRangeAt(i));
  const input = document.createElement("textarea");
  input.value = text;
  input.readOnly = true;
  input.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0";
  (active?.closest('[role="dialog"], [role="menu"]') ?? document.body).append(input);

  try {
    input.focus({ preventScroll: true });
    input.select();
    input.setSelectionRange(0, text.length);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    input.remove();
    selection?.removeAllRanges();
    ranges.forEach(range => selection?.addRange(range));
    active?.focus({ preventScroll: true });
  }
}

/** Returns false when the containing app presents its own Copy Link control. */
export async function copyPartyChatLink(url: string): Promise<boolean> {
  // Chromium and WebKit can allow a selection copy on a user click even when
  // the embedded document cannot use the asynchronous clipboard API.
  if (nexusPartyChat && copyThroughSelection(url)) return true;
  try {
    await navigator.clipboard.writeText(url);
    return true;
  } catch (error) {
    if (!nexusPartyChat && copyThroughSelection(url)) return true;
    if (requestHostAction(url, "copy")) return false;
    throw error;
  }
}
