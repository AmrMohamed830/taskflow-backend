const express = require('express');
const router = express.Router();
const { getDashboardStats } = require('../controllers/dashboard.controller');
const authMiddleware = require('../middlewares/auth.middleware');
const roleMiddleware = require('../middlewares/role.middleware');

// All routes require authentication and admin role
router.use(authMiddleware);
router.use(roleMiddleware('admin'));

/**
 * @swagger
 * /api/dashboard/stats:
 *   get:
 *     summary: Get dashboard statistics
 *     description: Retrieve overall statistics for tasks. **Admin only.**
 *     tags: [Dashboard]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard statistics
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 totalTasks:
 *                   type: number
 *                   example: 120
 *                 todoCount:
 *                   type: number
 *                   example: 30
 *                 doingCount:
 *                   type: number
 *                   example: 40
 *                 doneCount:
 *                   type: number
 *                   example: 50
 *                 completionRate:
 *                   type: number
 *                   example: 42
 *                 overdueCount:
 *                   type: number
 *                   example: 12
 *       401:
 *         description: Not authorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       403:
 *         description: Forbidden - Admin only
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       429:
 *         description: Too many requests
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *             example:
 *               success: false
 *               error: "RATE_LIMIT_EXCEEDED"
 *               code: "RATE_LIMIT_EXCEEDED"
 *               details: { message: "Too many requests from this IP, please try again after 15 minutes" }
 *       500:
 *         description: Server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.get('/stats', getDashboardStats);

module.exports = router;
