import {
  useFrappeAuth,
  useFrappeGetCall,
  useSWRConfig,
} from "frappe-react-sdk";
import { toast } from "sonner";
import { UserContext } from "./UserContext";

export const UserProvider = ({ children }) => {
  const { mutate } = useSWRConfig();
  const { logout, currentUser, updateCurrentUser, isLoading } = useFrappeAuth();

  const { data: userResponse } = useFrappeGetCall(
    "translogic.api.user.get_user_details",
    {},
    currentUser ? `user-details-${currentUser}` : null,
  );

  const userData = userResponse?.message;

  const handleLogout = async () => {
    localStorage.removeItem("app-cache");

    try {
      if (window.frappePushNotification) {
        await window.frappePushNotification.disableNotification();
      }
    } catch (error) {
      console.error("Failed to disable push notifications", error);
    }

    return logout()
      .then(() => {
        return mutate(
          (key) => {
            if (key === "translogic.api.login.get_context") {
              return false;
            }
            return true;
          },
          undefined,
          false,
        );
      })
      .then(() => {
        window.location.href = "/transhub/login";
      })
      .catch((error) => {
        toast.error("Failed to logout", {
          description: error.message || "An unexpected error occurred",
        });
        window.location.href = "/transhub/login";
      });
  };

  return (
    <UserContext.Provider
      value={{
        isLoading,
        updateCurrentUser,
        logout: handleLogout,
        currentUser,
        userData,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};
