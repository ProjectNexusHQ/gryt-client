import type { LinkedSessionTokens } from "@/common";

import { getGrytConfig } from "../config";
import { generatePKCE } from "../packages/common/src/auth/electron-auth";
import { decodeJwt } from "../packages/common/src/auth/jwt";
import { fetchGrytAuth, hasNexusPartyChatAuth } from "./nexusPartyChatAuth";
import { createPairingOidc } from "./pairing/oidc";

export type NexusPartyChatSignIn =
  | { phase: "waiting" }
  | { phase: "approve"; code: string; url: string }
  | { phase: "error"; message: string };

function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) return reject(signal.reason);
    const timer = window.setTimeout(() => {
      signal.removeEventListener("abort", abort);
      resolve();
    }, ms);
    function abort() {
      window.clearTimeout(timer);
      reject(signal.reason);
    }
    signal.addEventListener("abort", abort, { once: true });
  });
}

export async function signInInsideNexus(
  signal: AbortSignal,
  present: (state: NexusPartyChatSignIn) => void,
): Promise<LinkedSessionTokens> {
  if (!hasNexusPartyChatAuth()) throw new Error("Update Nexus OS to sign in from Party Chat.");

  const config = getGrytConfig();
  const issuer = config.GRYT_OIDC_ISSUER;
  const clientId = config.GRYT_OIDC_CLIENT_ID;
  const nonce = crypto.randomUUID();
  const { codeVerifier, codeChallenge } = await generatePKCE();
  const oidc = createPairingOidc((url, init) => fetchGrytAuth(url, { ...init, signal }));
  const grant = await oidc.deviceAuthorization({
    issuer,
    clientId,
    scope: "openid profile email offline_access",
    codeChallenge,
    codeChallengeMethod: "S256",
    nonce,
  });
  signal.throwIfAborted();
  const url = new URL(grant.verificationUriComplete || grant.verificationUri);
  if (url.protocol !== "https:" || url.origin !== new URL(issuer).origin || url.username || url.password) {
    throw new Error("Gryt returned an invalid approval page.");
  }
  present({ phase: "approve", code: grant.userCode, url: url.href });

  const expires = Date.now() + Math.min(grant.expiresIn, 900) * 1000;
  let interval = Math.max(5, grant.interval ?? 5);
  while (Date.now() < expires) {
    await pause(Math.min(interval * 1000, expires - Date.now()), signal);
    if (Date.now() >= expires) break;
    const reply = await oidc.deviceToken({ issuer, clientId, deviceCode: grant.deviceCode, codeVerifier });
    signal.throwIfAborted();
    if (reply.status === "ok") {
      const id = decodeJwt<{ iss?: string; aud?: string | string[]; nonce?: string }>(reply.tokens.idToken);
      if (!id || id.iss !== issuer || ![id.aud].flat().includes(clientId) || (id.nonce !== undefined && id.nonce !== nonce)) {
        throw new Error("Gryt could not verify the account approval.");
      }
      return reply.tokens;
    }
    if (reply.status === "denied") throw new Error("Gryt sign-in was declined.");
    if (reply.status === "expired") break;
    if (reply.status === "slow_down") interval += 5;
  }
  throw new Error("The sign-in code expired. Try again to get a new one.");
}
