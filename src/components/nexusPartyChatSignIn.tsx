import { Button, Dialog } from "@gryt/ui";

import { useAccount } from "@/common";

import { openPartyChatLink } from "../lib/nexusPartyChatLinks";

export function NexusPartyChatSignInDialog() {
  const { embeddedSignIn, cancelLogin, login } = useAccount();
  return (
    <Dialog.Root open={Boolean(embeddedSignIn)} onOpenChange={open => { if (!open) cancelLogin(); }}>
      <Dialog.Portal>
        <Dialog.Backdrop />
        <Dialog.Popup className="max-w-[calc(100vw-2rem)] w-[25rem]">
          <Dialog.Title>Sign in to Gryt</Dialog.Title>
          {embeddedSignIn?.phase === "waiting" && <p role="status">Getting your sign-in code…</p>}
          {embeddedSignIn?.phase === "approve" && (
            <>
              <Dialog.Description>Confirm this code on Gryt’s sign-in page, then return to Party Chat.</Dialog.Description>
              <p className="my-3 font-mono text-lg font-semibold">{embeddedSignIn.code}</p>
              <Button onClick={() => openPartyChatLink(embeddedSignIn.url)}>Open Gryt sign-in</Button>
            </>
          )}
          {embeddedSignIn?.phase === "error" && (
            <>
              <p role="alert">{embeddedSignIn.message}</p>
              <Button onClick={() => void login()}>Try again</Button>
            </>
          )}
          <Button className="mt-3" onClick={cancelLogin} tone="neutral">Cancel</Button>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
