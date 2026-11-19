const uploadForm = document.getElementById('uploadForm'); 
const profileFile = document.getElementById('profileFile'); 
const profileImage = document.getElementById('profileImage'); 
const uploadMessage = document.getElementById('uploadMessage'); 
uploadForm.addEventListener('submit', async (event) => { 
event.preventDefault(); 
const file = profileFile.files[0]; 
if (!file) { 
uploadMessage.textContent = 'Please select an image.'; 
return; 
} 
const formData = new FormData(); 
formData.append('profile', file); 
try { 
uploadMessage.textContent = 'Uploading image...'; 
const response = await fetch('/api/profile/upload-profile', { 
method: 'POST', 
headers: { 
Authorization: `Bearer ${getAccessToken()}` 
}, 
credentials: 'include', 
body: formData 
}); 
const result = await response.json(); 
if (!response.ok) { 
throw new Error(result.message || 'Image upload failed.'); 
} 
// Display the uploaded image. 
profileImage.src = result.profileImage; 
uploadMessage.textContent = result.message; 
uploadForm.reset(); 
} catch (error) { 
uploadMessage.textContent = error.message; 
} 
});