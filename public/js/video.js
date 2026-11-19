const verificationForm = document.getElementById('verificationForm'); 
const verificationVideo = 
document.getElementById('verificationVideo'); 
const verificationMessage = 
document.getElementById('verificationMessage'); 
const verificationStatus = 
document.getElementById('verificationStatus'); 
const verificationButton = 
document.getElementById('verificationButton'); 
verificationForm.addEventListener('submit', async (event) => { 
event.preventDefault(); 
const file = verificationVideo.files[0]; 
if (!file) { 
verificationMessage.textContent = 'Please select a video.'; 
return; 
} 
// Provide immediate frontend validation. 
const allowedTypes = [ 
'video/mp4', 
'video/webm', 
'video/quicktime' 
  ]; 
 
  const MAX_SIZE = 25 * 1024 * 1024; 
 
  if (!allowedTypes.includes(file.type)) { 
    verificationMessage.textContent = 
      'Only MP4, WEBM, and MOV videos are allowed.'; 
    return; 
  } 
 
  if (file.size > MAX_SIZE) { 
    verificationMessage.textContent = 
      'Video must not exceed 25MB.'; 
    return; 
  } 
 
  const formData = new FormData(); 
 
  formData.append('video', file); 
 
  try { 
    verificationButton.disabled = true; 
 
    verificationMessage.textContent = 'Uploading video...'; 
 
    const response = await fetch( 
      '/api/videos/verification-video', 
      { 
        method: 'POST', 
 
        headers: { 
          Authorization: `Bearer ${getAccessToken()}` 
        }, 
 
        credentials: 'include', 
 
        body: formData 
      } 
    ); 
 
    const result = await response.json(); 
 
    if (!response.ok) { 
      throw new Error( 
        result.message || 'Video upload failed.' 
      ); 
    } 
 
    verificationMessage.textContent = result.message; 
 
    verificationStatus.textContent = 
      result.verification.status.replace('_', ' '); 
 
    verificationForm.reset(); 
 
  } catch (error) { 
    verificationMessage.textContent = error.message; 
 
  } finally { 
    verificationButton.disabled = false; 
  } 
});