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
import DeliveryNoteDetail from "./components/pages/delivery-note/DeliveryNoteDetail";
import DeliveryNoteList from "./components/pages/delivery-note/DeliveryNoteList";
import ItemDetail from "./components/pages/item/ItemDetail";
import ItemList from "./components/pages/item/ItemList";
import QuotationDetail from "./components/pages/quotation/QuotationDetail";
import QuotationList from "./components/pages/quotation/QuotationList";
import SalesInvoiceDetail from "./components/pages/sales-invoice/SalesInvoiceDetail";
import SalesInvoiceList from "./components/pages/sales-invoice/SalesInvoiceList";
import SalesOrderDetail from "./components/pages/sales-order/SalesOrderDetail";
import SalesOrderList from "./components/pages/sales-order/SalesOrderList";
import PaymentEntryDetail from "./components/pages/payment-entry/PaymentEntryDetail";
import PaymentEntryList from "./components/pages/payment-entry/PaymentEntryList";
import CrossborderSupplierDetail from "./components/pages/supplier/CrossborderSupplierDetail";
import CrossborderSupplierList from "./components/pages/supplier/CrossborderSupplierList";
import CrossborderFlow from "./components/pages/crossborder/CrossborderFlow";
import CrossborderList from "./components/pages/crossborder/CrossborderList";
import CommunicationCenter from "./components/pages/communication/CommunicationCenter";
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

          <Route path="/customer" element={<CustomerList />} />
          <Route path="/customer/:id" element={<CustomerDetail />} />

          <Route
            path="/crossborder-supplier"
            element={<CrossborderSupplierList />}
          />
          <Route
            path="/crossborder-supplier/:id"
            element={<CrossborderSupplierDetail />}
          />
          <Route path="/supplier" element={<CrossborderSupplierList />} />
          <Route path="/supplier/:id" element={<CrossborderSupplierDetail />} />

          <Route path="/crossborder" element={<CrossborderList />} />
          <Route path="/crossborder/new" element={<CrossborderFlow />} />
          <Route path="/crossborder/:id" element={<CrossborderFlow />} />

          <Route path="/crossborder-item" element={<ItemList />} />
          <Route path="/crossborder-item/:id" element={<ItemDetail />} />
          <Route path="/item" element={<ItemList />} />
          <Route path="/item/:id" element={<ItemDetail />} />

          <Route path="/quotation" element={<QuotationList />} />
          <Route path="/quotation/:id" element={<QuotationDetail />} />
          <Route path="/sales-order" element={<SalesOrderList />} />
          <Route path="/sales-order/:id" element={<SalesOrderDetail />} />
          <Route path="/sales-invoice" element={<SalesInvoiceList />} />
          <Route path="/sales-invoice/:id" element={<SalesInvoiceDetail />} />
          <Route path="/payment-entry" element={<PaymentEntryList />} />
          <Route path="/payment-entry/:id" element={<PaymentEntryDetail />} />
          <Route path="/delivery-note" element={<DeliveryNoteList />} />
          <Route path="/delivery-note/:id" element={<DeliveryNoteDetail />} />

          <Route path="/comm-center" element={<CommunicationCenter />} />

          <Route path="/app/:doctype" element={<AppList />} />
          <Route path="/app/:doctype/:id" element={<AppDetail />} />
          <Route path="*" element={<Custom404 />} />
        </Route>
      </Route>
    </Routes>
  );
};

export default AppRouter;
