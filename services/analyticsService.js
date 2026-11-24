import AnalyticsEvent from "../models/AnalyticsEvent.js"; 
export const trackEvent = async (eventType, userId) => { 
try { 
await AnalyticsEvent.create({ 
eventType, 
userId 
}); 
} catch (error) { 
console.error("Analytics tracking failed:", error); 
} 
}; 