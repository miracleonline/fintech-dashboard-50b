import mongoose from 'mongoose'; 
import User from '../models/User.js'; 
import Transaction from '../models/Transaction.js'; 
import AppError from '../utils/AppError.js';
import { addEmailJob } from '../queues/emailQueue.js';

export const makeTransaction = async (req, res, next) => { 
const { type, amount, description } = req.body; 
if (!['credit', 'debit'].includes(type)) { 
return next( 
new AppError( 
'Transaction type must be credit or debit', 
400 
) 
); 
} 
if ( 
typeof amount !== 'number' || 
!Number.isFinite(amount) || 
amount <= 0 || 
Math.round(amount * 100) !== amount * 100 
) { 
return next( 
new AppError( 
'Amount must be a positive number with no more than two decimal places', 
400 
) 
); 
} 
if (amount > 1000000) { 
return next( 
new AppError( 
'Transaction amount exceeds the allowed limit', 
400 
            ) 
        ); 
    } 
 
    if ( 
        description !== undefined && 
        ( 
            typeof description !== 'string' || 
            description.trim().length > 200 
        ) 
    ) { 
        return next( 
            new AppError( 
                'Description must be a string of no more than 200 characters', 
                400 
            ) 
        ); 
    } 
 
    const userId = req.user._id; 
    const session = await mongoose.startSession(); 
 
    try { 
        let createdTransaction; 
 
        await session.withTransaction(async () => { 
            const balanceUpdate = type === 'debit' 
                ? { 
                    $inc: { balance: -amount } 
                } 
                : { 
                    $inc: { balance: amount } 
                }; 
 
            const filter = type === 'debit' 
                ? { 
                    _id: userId, 
                    balance: { $gte: amount } 
                } 
                : { 
                    _id: userId 
                }; 
 
            const updatedUser = await User.findOneAndUpdate( 
                filter, 
                balanceUpdate, 
                { 
                    new: true, 
                    runValidators: true, 
                    session 
                } 
            ); 
 
            if (!updatedUser) { 
                const userExists = await User.exists({ 
                    _id: userId 
                }).session(session); 
 
                if (!userExists) { 
                    throw new AppError( 
'User account not found', 
404 
); 
} 
throw new AppError( 
'Insufficient balance', 
400 
); 
} 
const [transaction] = await Transaction.create( 
[{ 
user: updatedUser._id, 
type, 
amount, 
description: description?.trim() || '', 
balanceAfter: updatedUser.balance 
}], 
{ session } 
); 

await addEmailJob({ 
to: updatedUser.email, 
subject: "Transaction Successful", 
text: `Your ${transaction.type} transaction of ${transaction.amount} 
was successful.`, 
html: ` 
<h2>Transaction Successful</h2> 
<p>Hello ${updatedUser.username},</p> 
<p> 
Your ${transaction.type} transaction 
of ${transaction.amount} was successful. 
</p> 
<p>Thank you for using our platform.</p> 
`, 
}); 

createdTransaction = transaction; 
}); 
return res.status(201).json({ 
message: 'Transaction successful', 
transaction: createdTransaction 
}); 
} catch (error) { 
return next(error); 
} finally { 
await session.endSession(); 
} 
}; 

export const getTransactions = async (req, res, next) => {
  try {
    const transactions = await Transaction.find({ user: req.user._id }).sort({
      createdAt: -1,
    });
    return res.status(200).json({
      success: true,
      transactions,
    });
  } catch (error) {
    next(error);
  }
};
