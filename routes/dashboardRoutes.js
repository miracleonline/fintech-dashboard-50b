import express from 'express'; 
import { 
getDashboard, 
getTransactions 
} from '../controllers/dashboardController.js'; 
import { 
protect, 
authorizeRoles 
} from '../middleware/authMiddleware.js';

const router = express.Router(); 

// Dashboard summary for the authenticated user 

/** 
* @swagger 
* /api/dashboard: 
*   get: 
*     summary: Retrieve the authenticated user's dashboard 
*     description: "Returns the current user's dashboard data, including their stored account balance." 
*     tags: 
*       - Dashboard 
*     security: 
*       - bearerAuth: [] 
*     responses: 
*       "200": 
*         description: Dashboard retrieved successfully. 
*         content: 
*           application/json: 
*             schema: 
*               type: object 
*               properties: 
*                 success: 
*                   type: boolean 
*                   example: true 
*                 data: 
*                   type: object 
*                   properties: 
*                     balance: 
*                       type: number 
*                       example: 1500 
*       "401": 
*         description: "Authentication is missing, invalid, or expired." 
*       "500": 
*         description: Unexpected server error. 
*/ 
router.get(
	'/', 
	protect, 
	getDashboard
); 
// Transaction history for the authenticated user 

/** 
* @swagger 
* /api/transactions: 
*   get: 
*     summary: Retrieve the authenticated user's transaction history 
*     description: "Returns transactions belonging to the currently authenticated user, usually ordered from newest to oldest." 
*     tags: 
*       - Transactions 
*     security: 
*       - bearerAuth: [] 
*     responses: 
*       "200": 
*         description: Transaction history retrieved successfully. 
*         content: 
*           application/json: 
*             schema: 
*               type: object 
*               properties: 
*                 success: 
*                   type: boolean 
*                   example: true 
*                 data: 
*                   type: object 
*                   properties: 
*                     total: 
*                       type: integer 
*                       example: 2 
*                     transactions: 
*                       type: array 
*                       items: 
*                         type: object 
*                         properties: 
*                           type: 
*                             type: string 
*                             enum: [credit, debit] 
*                           amount: 
*                             type: number 
*                             example: 500 
*                           description: 
*                             type: string 
*                             example: Wallet deposit 
*                           balanceAfter: 
*                             type: number 
*                             example: 1500 
*                           createdAt: 
*                             type: string 
*                             format: date-time 
*       "401": 
*         description: "Authentication is missing, invalid, or expired." 
*       "500": 
*         description: Unexpected server error. 
*/ 
router.get('/transactions', protect, getTransactions); 
// Example administrator-only endpoint. 
// Connect a real admin controller when implementing admin views. 
router.get( 
'/admin-only', 
protect, 
authorizeRoles('admin'), 
(req, res) => { 
res.json({ 
message: 'Administrator access confirmed' 
}); 
} 
); 
export default router;