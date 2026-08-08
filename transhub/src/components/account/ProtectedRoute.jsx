import { useContext } from "react";
import { Navigate, Outlet } from "react-router";
import { UserContext } from "../../contexts/UserContext";
import Loading from "./Loading";

export const ProtectedRoute = () => {
  const { currentUser, isLoading } = useContext(UserContext);

  if (isLoading) {
    return <Loading />;
  }

  if (!currentUser || currentUser === "Guest") {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};
