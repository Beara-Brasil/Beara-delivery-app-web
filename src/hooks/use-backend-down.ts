import { useSyncExternalStore } from "react";

import { isBackendDown, subscribeBackendStatus } from "@/lib/backend-status";

/** true enquanto o proxy estiver respondendo que o back está fora do ar. */
export function useBackendDown(): boolean {
  return useSyncExternalStore(subscribeBackendStatus, isBackendDown, () => false);
}
