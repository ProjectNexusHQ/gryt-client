import { nexusPartyChatFrame, nexusPartyChatNativeHost } from "./nexusPartyChatLinks";

const oidcRoot = "https://auth.gryt.chat/realms/gryt/protocol/openid-connect/";
const endpoints = new Map([
  [oidcRoot + "auth/device", "device"],
  [oidcRoot + "token", "token"],
  [oidcRoot + "logout", "logout"],
]);

let authHost: string | undefined;

export function setNexusPartyChatAuthHost(origin: string | undefined) {
  authHost = origin;
}

export function hasNexusPartyChatAuth(): boolean {
  return nexusPartyChatFrame && authHost !== undefined;
}

export function fetchGrytAuth(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  const endpoint = endpoints.get(url);
  if (!hasNexusPartyChatAuth() || !endpoint || init?.method !== "POST") return fetch(input, init);

  const frameOrigin = authHost;
  const id = crypto.randomUUID();
  const body = init.body;
  if (!(typeof body === "string" || body instanceof URLSearchParams)) return Promise.reject(new Error("Invalid Gryt sign-in request."));
  const signal = init.signal;

  return new Promise<Response>((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);

    function cleanup() {
      window.clearTimeout(timer);
      window.removeEventListener("message", reply);
      signal?.removeEventListener("abort", abort);
    }

    function abort() {
      cleanup();
      reject(signal?.reason);
    }

    function reply(event: MessageEvent) {
      const result = event.data;
      if (event.source !== parent || event.origin !== frameOrigin ||
          result?.type !== "nexus-os:party-chat:auth-result" || result.id !== id ||
          typeof result.body !== "string" || !Number.isInteger(result.status) ||
          result.status < 200 || result.status > 599) return;
      cleanup();
      const empty = result.status === 204 || result.status === 205 || result.status === 304;
      resolve(new Response(empty ? null : result.body, { status: result.status }));
    }

    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error("Gryt did not answer the sign-in request."));
    }, 10_000);
    window.addEventListener("message", reply);
    signal?.addEventListener("abort", abort, { once: true });
    const request = { type: "nexus-os:party-chat:auth", endpoint, id, body: body.toString() };
    const native = nexusPartyChatNativeHost();
    if (native) {
      try {
        native.postMessage(JSON.stringify(request));
      } catch {
        cleanup();
        reject(new Error("Nexus OS could not start sign-in. Reopen Party Chat and try again."));
      }
    } else {
      parent.postMessage(request, frameOrigin === "null" ? "*" : frameOrigin!);
    }
  });
}
