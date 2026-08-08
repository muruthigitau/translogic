import { createContext, useContext } from "react";

export const UserContext = createContext({
  currentUser: null,
  isLoading: true,
  logout: () => Promise.resolve(),
  updateCurrentUser: () => {},
  userData: null,
});

export const useUser = () => {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
};
