// server/src/routes/admin/index.js
import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import workRoutes from "./work.routes.js";
import productRoutes from "./product.routes.js";
import imageRoutes from "./image.routes.js";
import orderRoutes from "./order.routes.js";
import customerRoutes from "./customer.routes.js";
import reportRoutes from "./report.routes.js";
import employeeRoutes from "./employee.routes.js";

const router = Router();

// Admin and employees: daily work, orders, products, photos and stock
router.use(requireAuth, requireRole("admin", "staff"));
router.use(workRoutes);
router.use(productRoutes);
router.use(imageRoutes);
router.use(orderRoutes);

// Admin only: sales dashboard, customer list, CSV exports, employee accounts
router.use(requireRole("admin"));
router.use(customerRoutes);
router.use(reportRoutes);
router.use(employeeRoutes);

export default router;
