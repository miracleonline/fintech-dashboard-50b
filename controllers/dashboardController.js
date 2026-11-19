import Transaction from '../models/Transaction.js';
 
export const getDashboard = async (req, res) => { 
    try { 
        const userId = req.user._id; 
 
        const transactions = await Transaction.find({ 
            user: userId 
        }).select('type amount'); 
 
        const balance = transactions.reduce((total, transaction) => { 
            if (transaction.type === 'credit') { 
                return total + transaction.amount; 
            } 
 
            return total - transaction.amount; 
        }, 0); 
 
        return res.json({ 
            username: req.user.username, 
            role: req.user.role, 
            balance, 
            totalTransactions: transactions.length,
            profileImage: req.user.profileImage,
            verificationStatus: req.user.verificationVideo?.status || 'not_submitted' 
        }); 
    } catch (error) { 
        console.error('Dashboard retrieval failed'); 
 
        return res.status(500).json({ 
            message: 'Unable to load dashboard' 
        }); 
    } 
}; 
 
export const getTransactions = async (req, res) => { 
    try { 
        const userId = req.user._id; 
 
        const transactions = await Transaction.find({ 
            user: userId 
        }).sort({ 
            createdAt: -1 
        }); 
 
        return res.json({ 
            total: transactions.length, 
            transactions 
        }); 
    } catch (error) { 
        console.error('Transaction history retrieval failed'); 
 
return res.status(500).json({ 
message: 'Unable to load transaction history' 
}); 
} 
}; 