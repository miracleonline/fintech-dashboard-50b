// The access token exists only in JavaScript memory. 
// It is not stored in localStorage or sessionStorage. 
let accessToken = null; 
let refreshPromise = null; 
const API_BASE_URL = "http://localhost:5000/api";
function setAccessToken(token) { 
accessToken = token; 
} 
function getAccessToken() { 
return accessToken; 
} 
function clearAccessToken() { 
accessToken = null; 
} 
// Requests a new access token using the HTTP-only refresh cookie. 
async function refreshAccessToken() { 
// Prevent multiple simultaneous refresh requests. 
// This is important because the backend rotates refresh tokens. 
if (refreshPromise) { 
return refreshPromise; 
} 
refreshPromise = (async () => { 
const response = await fetch( 
`${API_BASE_URL}/auth/refresh`, 
{ 
method: "POST", 
credentials: "include", 
headers: { 
"Content-Type": "application/json", 
}, 
} 
); 
    let result = {}; 
 
    try { 
      result = await response.json(); 
    } catch { 
      result = {}; 
    } 
 
    if (!response.ok) { 
      clearAccessToken(); 
 
      throw new Error( 
        result.message || "Session expired. Please log in again." 
      ); 
    } 
 
    const newAccessToken = 
      result.accessToken ?? 
      result.data?.accessToken; 
 
    if (!newAccessToken) { 
      clearAccessToken(); 
 
      throw new Error( 
        "The refresh endpoint did not return an access token." 
      ); 
    } 
 
    setAccessToken(newAccessToken); 
 
    return newAccessToken; 
  })(); 
 
  try { 
    return await refreshPromise; 
  } finally { 
    refreshPromise = null; 
  } 
} 
 
async function apiRequest(endpoint, options = {}, retry = true) { 
  const headers = { 
    ...options.headers, 
  }; 
 
  // Set JSON content type when a request has a body. 
  // Do not overwrite a caller-provided Content-Type. 
  if (options.body && !headers["Content-Type"]) { 
    headers["Content-Type"] = "application/json"; 
  } 
 
  const token = getAccessToken(); 
 
  if (token) { 
    headers.Authorization = `Bearer ${token}`; 
  } 
 
  const response = await fetch(`${API_BASE_URL}${endpoint}`, { 
    ...options, 
    headers, 
    credentials: "include", 
  }); 
 
  let result = {}; 
 
  try { 
    result = await response.json(); 
  } catch { 
    result = {}; 
  } 
 
  // If the access token has expired, attempt one refresh. 
  // Do not refresh when the failed request is itself a login 
  // or refresh request. 
  if ( 
    response.status === 401 && 
    retry && 
    endpoint !== "/auth/login" && 
    endpoint !== "/auth/refresh" && 
    endpoint !== "/auth/register" && 
    endpoint !== "/auth/verify-email" 
  ) { 
    try { 
      await refreshAccessToken(); 
 
      // Retry the original request once with the new token. 
      return apiRequest(endpoint, options, false); 
 
    } catch (refreshError) { 
      clearAccessToken(); 
 
      window.location.replace("/login.html"); 
 
      throw refreshError; 
    } 
  } 
 
  if (!response.ok) { 
    const error = new Error( 
      result.message || `Request failed: ${response.status}` 
    ); 
 
    error.status = response.status; 
 
    throw error; 
  } 
 
  return result; 
} 
 
// Checks for an access token and attempts a refresh if necessary. 
async function requireAuthentication() { 
  if (getAccessToken()) { 
    return true; 
  } 
 
  try { 
    await refreshAccessToken(); 
    return true; 
 
  } catch { 
    clearAccessToken(); 
window.location.replace("/login.html"); 
return false; 
} 
} 
// Logs out from the backend and revokes the refresh session. 
async function logout() { 
try { 
await fetch(`${API_BASE_URL}/auth/logout`, { 
method: "POST", 
credentials: "include", 
headers: { 
"Content-Type": "application/json", 
}, 
}); 
} catch (error) { 
console.error("Logout request failed:", error); 
} finally { 
clearAccessToken(); 
window.location.replace("/login.html"); 
} 
} 