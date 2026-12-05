// server/src/routes/admin/index.js
import { Router } from "express";
import { requireAuth, requireRole } from "../../middleware/auth.js";
import productRoutes from "./product.routes.js";
// import orderRoutes from './order.routes.js';
// import customerRoutes from './customer.routes.js';
// import reportRoutes from './report.routes.js';

const router = Router();

// Every route below needs a logged-in admin or staff user
router.use(requireAuth, requireRole("admin", "staff"));

router.use(productRoutes);
// router.use(orderRoutes);
// router.use(customerRoutes);
// router.use(reportRoutes);

export default router;
