import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export const protect = async (req, res, next) => {
 const authHeader = req.headers.authorization;
 if (!authHeader || !authHeader.startsWith('Bearer ')) {
 return res.status(401).json({
 message: 'Access token required'
 });
 }
 const token = authHeader.slice(7);
 try {
 const decoded = jwt.verify(
 token,
 process.env.JWT_SECRET,
 {
 algorithms: ['HS256'],
 issuer: 'fintech-dashboard-api',
 audience: 'fintech-dashboard'
 }
 );
 const user = await User.findById(decoded.sub);
 if (!user || !user.isActive) {
 return res.status(401).json({
 message: 'Account is unavailable'
 });
 }
 if (decoded.ver !== user.tokenVersion) {
 return res.status(401).json({
 message: 'Session expired; log in again'
 });
 }
 req.user = user;
 next();
 } catch (error) {
 if (error.name === 'JsonWebTokenError' ||
 error.name === 'TokenExpiredError' ||
 error.name === 'NotBeforeError') {
 return res.status(401).json({
 message: 'Invalid or expired access token'
 });
 }
 console.error('Authentication middleware failed');
 return res.status(500).json({
 message: 'Unable to authenticate request'
 });
 }
};
export const authorizeRoles = (...roles) => {
 return (req, res, next) => {
 if (!req.user || !roles.includes(req.user.role)) {
 return res.status(403).json({
 message: 'Insufficient permissions'
 });
 }
 next();
 };
};