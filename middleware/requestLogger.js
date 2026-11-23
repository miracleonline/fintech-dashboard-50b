import pinoHttp from "pino-http"; 
import logger from "../config/logger.js"; 
import { randomUUID } from "crypto"; 
const requestLogger = pinoHttp({ 
logger, 
genReqId: () => randomUUID(), 
customLogLevel: (req, res, error) => { 
if (error || res.statusCode >= 500) { 
return "error"; 
} 
if (res.statusCode >= 400) { 
return "warn"; 
} 
return "info"; 
} 
}); 
export default requestLogger;