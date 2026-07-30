import { createContext, useContext } from "react";

export const SessionStateContext = createContext(null);

export function useSession() {
  const value = useContext(SessionStateContext);
  if (!value) {
    throw new Error("useSession must be used within a SessionProvider");
  }
  return value;
}
