import { SessionStateContext } from "../session/sessionContext.jsx";

const offlineSession = {
  sessionContext: null,
  sessionError: null,
  isLoading: false,
  setSessionInvalid: () => {},
};

export function SessionProvider({ children }) {
  return (
    <SessionStateContext.Provider value={offlineSession}>
      {children}
    </SessionStateContext.Provider>
  );
}
