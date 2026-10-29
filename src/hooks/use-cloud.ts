"use client";

import { useSyncExternalStore } from "react";
import { getCloudServerState, getCloudState, subscribeCloud } from "@/lib/cloud/sync";

export function useCloud() {
  return useSyncExternalStore(subscribeCloud, getCloudState, getCloudServerState);
}
