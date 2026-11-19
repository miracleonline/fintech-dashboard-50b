import crypto from "crypto";
import mongoose from "mongoose";

import paystack from "../config/paystack.js";
import Payment from "../models/Payment.js";
import User from "../models/User.js";
 
 
const MIN_DEPOSIT = 100; 
const MAX_DEPOSIT = 1000000; 
 
export const initializePayment = async (req, res) => { 
  try { 
    const amount = Number(req.body.amount); 
 
    if ( 
      !Number.isSafeInteger(amount) || 
      amount < MIN_DEPOSIT || 
      amount > MAX_DEPOSIT 
    ) { 
      return res.status(400).json({ 
        success: false, 
        message: `Enter a whole-number deposit between ₦${MIN_DEPOSIT} 
and ₦${MAX_DEPOSIT}.`, 
      }); 
    } 
 
    const user = await User.findById(req.user._id).select( 
      "_id email" 
    ); 
 
    if (!user) { 
      return res.status(404).json({ 
        success: false, 
        message: "User not found.", 
      }); 
    } 
 
    const reference = `FIN-${crypto.randomUUID()}`; 
 
    const payment = await Payment.create({ 
      user: user._id, 
      reference, 
      amount, 
      currency: "NGN", 
      provider: "paystack", 
      status: "pending", 
    }); 
 
    try { 
      const response = await paystack.post( 
        "/transaction/initialize", 
        { 
          email: user.email, 
 
          // Paystack expects the amount in kobo. 
          amount: String(amount * 100), 
 
          currency: "NGN", 
          reference, 
 
          callback_url: 
            `${process.env.CLIENT_URL}/payment-callback.html`, 
        } 
      ); 
 
      if ( 
        !response.data.status || 
        !response.data.data.authorization_url 
      ) { 
        throw new Error("Paystack could not initialize payment."); 
      } 
 
      return res.status(200).json({ 
        success: true, 
        message: "Payment initialized successfully.", 
 
        data: { 
          reference, 
          authorizationUrl: 
            response.data.data.authorization_url, 
        }, 
      }); 
    } catch (error) { 
      await Payment.updateOne( 
        { 
          _id: payment._id, 
          status: "pending", 
        }, 
        { 
          $set: { 
            status: "failed", 
          }, 
        } 
      ); 
 
      throw error; 
    } 
  } catch (error) { 
    console.error( 
      "Payment initialization error:", 
      error.response?.data || error.message 
    ); 
 
    return res.status(500).json({ 
      success: false, 
      message: "Unable to initialize payment.", 
    }); 
  } 
}; 

export const verifyPayment = async (req, res) => { 
  const session = await mongoose.startSession(); 
 
  try { 
    const { reference } = req.params; 
 
    if (!reference) { 
      return res.status(400).json({ 
        success: false, 
        message: "Payment reference is required.", 
      }); 
    } 
 
    const payment = await Payment.findOne({ 
      reference, 
      user: req.user._id, 
      provider: "paystack", 
    }); 
 
    if (!payment) { 
      return res.status(404).json({ 
        success: false, 
        message: "Payment record not found.", 
      }); 
    } 
 
    if (payment.status === "success") { 
      return res.status(200).json({ 
        success: true, 
        message: "Payment has already been processed.", 
      }); 
    } 
 
    const response = await paystack.get( 
      `/transaction/verify/${encodeURIComponent(reference)}` 
    ); 
 
    const result = response.data.data; 
 
    const expectedAmount = payment.amount * 100; 
 
    const validPayment = 
      response.data.status === true && 
      result.status === "success" && 
      result.reference === payment.reference && 
      result.amount === expectedAmount && 
      result.currency === payment.currency; 
 
    if (!validPayment) { 
      return res.status(400).json({ 
        success: false, 
        message: "Payment could not be confirmed.", 
      }); 
    } 
 
    await session.withTransaction(async () => { 
      const updatedPayment = await Payment.findOneAndUpdate( 
        { 
          _id: payment._id, 
          status: "pending", 
        }, 
        { 
          $set: { 
            status: "success", 
            providerTransactionId: String(result.id), 
            paidAt: result.paid_at 
              ? new Date(result.paid_at) 
              : new Date(), 
          }, 
        }, 
        { 
          new: true, 
          session, 
        } 
      ); 
 
      // Another request may already have processed this payment. 
      if (!updatedPayment) { 
        const existingPayment = await Payment.findById( 
          payment._id 
        ).session(session); 
 
        if (existingPayment?.status === "success") { 
          return; 
        } 
 
        throw new Error("Payment could not be updated."); 
      } 
 
      const updatedUser = await User.updateOne( 
        { 
          _id: payment.user, 
        }, 
        { 
          $inc: { 
            balance: payment.amount, 
          }, 
        }, 
        { 
          session, 
        } 
      ); 
 
if (updatedUser.modifiedCount !== 1) { 
throw new Error("Wallet update failed."); 
} 
}); 
return res.status(200).json({ 
success: true, 
message: "Payment verified and wallet credited.", 
}); 
} catch (error) { 
console.error( 
"Payment verification error:", 
error.response?.data || error.message 
); 
return res.status(500).json({ 
success: false, 
message: "Unable to verify payment.", 
}); 
} finally { 
await session.endSession(); 
} 
}; 

export const paystackWebhook = async (req, res) => { 
try { 
const signature = req.headers["paystack-signature"]; 
if (!signature || !Buffer.isBuffer(req.body)) { 
      return res.status(401).send("Invalid webhook request."); 
    } 
 
    const secret = process.env.PAYSTACK_WEBHOOK_SECRET; 
 
    if (!secret) { 
      console.error("Paystack webhook secret is missing."); 
 
      return res.status(500).send("Webhook configuration error."); 
    } 
 
    const parts = signature.split(","); 
 
    const timestampPart = parts.find((part) => 
      part.startsWith("t=") 
    ); 
 
    const signatureParts = parts.filter((part) => 
      part.startsWith("v1=") 
    ); 
 
    if (!timestampPart || signatureParts.length === 0) { 
      return res.status(401).send("Invalid signature format."); 
    } 
 
    const timestamp = Number(timestampPart.slice(2)); 
 
    if (!Number.isFinite(timestamp)) { 
      return res.status(401).send("Invalid signature timestamp."); 
    } 
 
    const currentTime = Math.floor(Date.now() / 1000); 
 
    if (Math.abs(currentTime - timestamp) > 300) { 
      return res.status(401).send("Expired webhook signature."); 
    } 
 
    const signedPayload = Buffer.concat([ 
      Buffer.from(`${timestamp}.`), 
      req.body, 
    ]); 
 
    const expectedSignature = crypto 
      .createHmac("sha512", secret) 
      .update(signedPayload) 
      .digest("hex"); 
 
    const validSignature = signatureParts.some((part) => { 
      const suppliedSignature = part.split(":").pop().slice(3); 
 
      if (!/^[a-f0-9]{128}$/i.test(suppliedSignature)) { 
        return false; 
      } 
 
      const expectedBuffer = Buffer.from( 
        expectedSignature, 
        "hex" 
      ); 
 
      const suppliedBuffer = Buffer.from( 
        suppliedSignature, 
); 
"hex" 
return ( 
expectedBuffer.length === suppliedBuffer.length && 
crypto.timingSafeEqual(expectedBuffer, suppliedBuffer) 
); 
}); 
if (!validSignature) { 
return res.status(401).send("Invalid webhook signature."); 
} 
const event = JSON.parse(req.body.toString("utf8")); 
if (event.event === "charge.success") { 
const reference = event.data?.reference; 
if (!reference) { 
return res.status(400).send("Missing transaction reference."); 
} 
// Do not credit the wallet based only on webhook data. 
// Use the same backend verification and idempotent 
// payment-processing logic used by the callback endpoint. 
await verifyPayment(reference); 
} 
return res.sendStatus(200); 
} catch (error) { 
console.error("Paystack webhook error:", error); 
return res.sendStatus(500); 
} 
}; 