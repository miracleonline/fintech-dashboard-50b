import swaggerJsdoc from "swagger-jsdoc"; 
const options = { 
definition: { 
openapi: "3.0.0", 
info: { 
title: "Fintech Dashboard API", 
version: "1.0.0", 
description: 
"API documentation for authentication, dashboard balances, and financial transactions.", 
}, 
servers: [ 
{ 
url: "http://localhost:5000", 
description: "Local development server", 
}, 
], 
components: { 
securitySchemes: { 
bearerAuth: { 
type: "http", 
scheme: "bearer", 
bearerFormat: "JWT", 
description: 
"Enter a valid access token. Do not include the Bearer prefix in the token field.", 
}, 
}, 
schemas: { 
TransactionInput: { 
type: "object", 
required: ["type", "amount"], 
properties: { 
type: { 
type: "string", 
enum: ["credit", "debit"], 
example: "credit", 
}, 
amount: { 
type: "number", 
minimum: 0.01, 
maximum: 1000000, 
multipleOf: 0.01, 
example: 500, 
}, 
description: { 
type: "string", 
example: "Wallet deposit", 
}, 
}, 
}, 
ErrorResponse: { 
type: "object", 
properties: { 
success: { 
type: "boolean", 
example: false, 
}, 
message: { 
type: "string", 
example: "Insufficient balance", 
}, 
}, 
}, 
}, 
}, 
}, 
// swagger-jsdoc searches these files for OpenAPI annotations. 
apis: ["./routes/*.js"], 
}; 
const swaggerSpec = swaggerJsdoc(options); 
export default swaggerSpec;