// client/src/App.jsx
import { Outlet, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import StoreLayout from "./components/layout/StoreLayout";
import AdminLayout from "./components/layout/AdminLayout";
import Home from "./pages/store/Home";
import Shop from "./pages/store/Shop";
import ProductDetail from "./pages/store/ProductDetail";
import Cart from "./pages/store/Cart";
import Checkout from "./pages/store/Checkout";
import Login from "./pages/store/Login";
import MyOrders from "./pages/store/MyOrders";
import Account from "./pages/store/Account";
import PanelHome from "./pages/admin/PanelHome";
import Orders from "./pages/admin/Orders";
import OrderDetail from "./pages/admin/OrderDetail";
import NewOrder from "./pages/admin/NewOrder";
import Products from "./pages/admin/Products";
import ProductForm from "./pages/admin/ProductForm";
import Customers from "./pages/admin/Customers";
import CustomerDetail from "./pages/admin/CustomerDetail";
import Employees from "./pages/admin/Employees";
import MyAccount from "./pages/admin/MyAccount";
import NotFound from "./pages/NotFound";

// Wraps a group of routes so only the given roles can open them
const only = (roles) => (
  <ProtectedRoute roles={roles}>
    <Outlet />
  </ProtectedRoute>
);

export default function App() {
  return (
    <Routes>
      {/* Storefront: everyone can browse without logging in */}
      <Route element={<StoreLayout />}>
        <Route index element={<Home />} />
        <Route path="shop" element={<Shop />} />
        <Route path="product/:slug" element={<ProductDetail />} />
        <Route path="cart" element={<Cart />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Login />} />

        {/* Customers only: ordering needs a logged-in, phone-verified account */}
        <Route element={only(["customer"])}>
          <Route path="checkout" element={<Checkout />} />
          <Route path="my-orders" element={<MyOrders />} />
          <Route path="account" element={<Account />} />
        </Route>
      </Route>

      {/* Panel: admin and employees. Customers are sent back to the store. */}
      <Route
        path="admin"
        element={
          <ProtectedRoute roles={["admin", "staff"]}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<PanelHome />} />
        <Route path="orders" element={<Orders />} />
        <Route path="orders/new" element={<NewOrder />} />
        <Route path="orders/:id" element={<OrderDetail />} />
        <Route path="products" element={<Products />} />
        <Route path="products/new" element={<ProductForm />} />
        <Route path="products/:id" element={<ProductForm key="edit" />} />
        <Route path="account" element={<MyAccount />} />

        {/* Admin only: employees who open these links go back to their dashboard */}
        <Route element={only(["admin"])}>
          <Route path="customers" element={<Customers />} />
          <Route path="customers/:id" element={<CustomerDetail />} />
          <Route path="employees" element={<Employees />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
