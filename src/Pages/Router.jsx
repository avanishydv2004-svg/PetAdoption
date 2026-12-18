import { Routes, Route, Navigate } from "react-router-dom";
import Layout from "../Common/Layout";
import AdminLayout from "../Common/AdminLayout";
import ProtectedRoute from "../ComponentCommon/ProtectedRoute";

import Home from "./Home";
import Pets from "./Pets";
import PetDetails from "./PetDetails";
import Products from "./Products";
import ProductDetails from "./ProductDetails";
import Wishlist from "./Wishlist";
import AdoptForm from "./AdoptForm";
import OrderForm from "./OrderForm";
import Cart from "./Cart";
import Payment from "./Payment";
import ProductPayment from "./ProductPayment";
import Confirmation from "./Confirmation";
import ProductConfirmation from "./ProductConfirmation";
import OrderHistory from "./OrderHistory";
import Login from "./Login";
import Register from "./Register";
import ForgotPassword from "./ForgotPassword";
import UserDashboard from "./UserDashboard";
import SurrenderPet from "./SurrenderPet";
import VaccinationRequest from "./VaccinationRequest";

import AdminDashboard from "./Admin/AdminDashboard";
import ManagePets from "./Admin/ManagePets";
import ManageRequests from "./Admin/ManageRequests";
import ManageProducts from "./Admin/ManageProducts";
import ProductRequests from "./Admin/ProductRequests";
import SurrenderRequests from "./Admin/SurrenderRequests";
import VaccinationRequests from "./Admin/VaccinationRequests";

const AppRouter = () => {
  return (
    <Routes>
      {/* User Layout Routes */}
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="pets" element={<Pets />} />
        <Route path="pets/:id" element={<PetDetails />} />
        <Route path="products" element={<Products />} />
        <Route path="products/:id" element={<ProductDetails />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="forgot-password" element={<ForgotPassword />} />

        <Route
          path="wishlist"
          element={
            <ProtectedRoute>
              <Wishlist />
            </ProtectedRoute>
          }
        />
        <Route
          path="order-history"
          element={
            <ProtectedRoute>
              <OrderHistory />
            </ProtectedRoute>
          }
        />
        <Route
          path="adopt-cart"
          element={
            <ProtectedRoute>
              <AdoptForm />
            </ProtectedRoute>
          }
        />
        <Route
          path="order-cart"
          element={
            <ProtectedRoute>
              <OrderForm />
            </ProtectedRoute>
          }
        />
        <Route
          path="cart"
          element={
            <ProtectedRoute>
              <Cart />
            </ProtectedRoute>
          }
        />
        <Route
          path="payment-cart"
          element={
            <ProtectedRoute>
              <Payment />
            </ProtectedRoute>
          }
        />
        <Route
          path="product-payment"
          element={
            <ProtectedRoute>
              <ProductPayment />
            </ProtectedRoute>
          }
        />
        <Route
          path="confirmation"
          element={
            <ProtectedRoute>
              <Confirmation />
            </ProtectedRoute>
          }
        />
        <Route
          path="product-confirmation"
          element={
            <ProtectedRoute>
              <ProductConfirmation />
            </ProtectedRoute>
          }
        />
        <Route
          path="dashboard"
          element={
            <ProtectedRoute>
              <UserDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="surrender-pet"
          element={
            <ProtectedRoute>
              <SurrenderPet />
            </ProtectedRoute>
          }
        />
        <Route
          path="vaccination-request"
          element={
            <ProtectedRoute>
              <VaccinationRequest />
            </ProtectedRoute>
          }
        />
      </Route>

      {/* Admin Layout Routes */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute adminOnly={true}>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="manage-pets" element={<ManagePets />} />
        <Route path="manage-requests" element={<ManageRequests />} />
        <Route path="manage-products" element={<ManageProducts />} />
        <Route path="product-requests" element={<ProductRequests />} />
        <Route path="surrender-requests" element={<SurrenderRequests />} />
        <Route path="vaccination-requests" element={<VaccinationRequests />} />
      </Route>

      {/* Galat address likha ho to Home par bhej do */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default AppRouter;