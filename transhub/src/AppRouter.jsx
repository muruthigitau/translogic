import { Route, Routes } from "react-router-dom";
import App from "./App";
import LoginForm from "./components/account/Login";
import { ProtectedRoute } from "./components/account/ProtectedRoute";
import Home from "./components/dashboard/Home";
import Custom403 from "./components/error/403";
import Custom404 from "./components/error/404";
import AppDetail from "./components/pages/app/AppDetail";
import AppList from "./components/pages/app/AppList";
import CustomerDetail from "./components/pages/customer/CustomerDetail";
import CustomerList from "./components/pages/customer/CustomerList";
import ItemDetail from "./components/pages/item/ItemDetail";
import ItemList from "./components/pages/item/ItemList";
import AppDashboard from "./components/workspace/AppDashboard";

const AppRouter = () => {
  return (
    <Routes>
      <Route element={<App />}>
        <Route path="/" element={<AppDashboard />} />
        <Route path="/login" element={<LoginForm />} />
        <Route path="/403" element={<Custom403 />} />
        <Route path="/404" element={<Custom404 />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/home" element={<Home />} />
          <Route path="/item" element={<ItemList />} />
          <Route path="/app/:doctype" element={<AppList />} />
          <Route path="/app/:doctype/:id" element={<AppDetail />} />
          <Route path="/item/:id" element={<ItemDetail />} />
          <Route path="/customer" element={<CustomerList />} />
          <Route path="/customer/:id" element={<CustomerDetail />} />
          <Route path="*" element={<Custom404 />} />
        </Route>
      </Route>
    </Routes>
  );
};

export default AppRouter;
