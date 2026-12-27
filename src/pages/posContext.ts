import { createContext, useContext } from "react";
import type { PosStore } from "./usePosState";

export const PosContext = createContext<PosStore | null>(null);

export function usePos(): PosStore {
  const ctx = useContext(PosContext);
  if (!ctx) throw new Error("usePos must be used inside PosWorkspace");
  return ctx;
}
