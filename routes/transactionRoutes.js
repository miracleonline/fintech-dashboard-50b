import express from 'express'; 
const router = express.Router(); 
import { 
makeTransaction 
} from '../controllers/transactionController.js'; 
import { 
protect 
} from '../middleware/authMiddleware.js';

import {
  makeTransaction,
  getTransactions,
} from "../controllers/transactionController.js";

router.get("/", protect, getTransactions);
router.post("/", protect, makeTransaction);

/** 
 * @swagger 
 * /api/transactions: 
 *   post: 
 *     summary: Create a credit or debit transaction 
 *     description: "Validates the transaction and updates the authenticated user's balance. A debit must not exceed the available balance." 
 *     tags: 
 *       - Transactions 
 *     security: 
 *       - bearerAuth: [] 
 *     requestBody: 
 *       required: true 
 *       content: 
 *         application/json: 
 *           schema: 
 *             $ref: "#/components/schemas/TransactionInput" 
 *           examples: 
 *             credit: 
 *               summary: Credit an account 
 *               value: 
 *                 type: credit 
 *                 amount: 500 
 *                 description: Wallet deposit 
 *             debit: 
 *               summary: Debit an account 
 *               value: 
 *                 type: debit 
 *                 amount: 200 
 *                 description: Wallet withdrawal 
 *     responses: 
 *       "201": 
 *         description: Transaction created successfully. 
 *       "400": 
 *         description: "Invalid transaction details or insufficient balance." 
 *       "401": 
 *         description: "Authentication is missing, invalid, or expired." 
 *       "500": 
 *         description: Unexpected server error. 
 */ 
router.post('/', protect, makeTransaction); 

export default router;
