const express = require("express"); 
const { 
paystackWebhook, 
} = require("../controllers/paymentController"); 
const router = express.Router(); 
router.post("/", paystackWebhook); 
module.exports = router;