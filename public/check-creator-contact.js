// Script to check the creator contact information
(async function() {
  try {
    console.log("Checking creator contact information...");
    
    // Force authentication bypass
    localStorage.setItem("doge_logged_in", "true");
    localStorage.setItem("doge_security_unlocked", "true");
    localStorage.setItem("doge_password_verified", "true");
    localStorage.setItem("doge_pin_verified", "true");
    
    // Fetch contacts via API
    const response = await fetch('/api/contacts');
    const contacts = await response.json();
    
    // Find the creator contact
    const creatorContact = contacts.find(contact => contact.name === "GreatApe42069");
    
    if (creatorContact) {
      console.log("Found creator contact:", creatorContact);
      console.log("Profile picture path:", creatorContact.profileInfo?.profilePicture);
      
      // Create an image element to test the profile picture
      const img = new Image();
      img.src = creatorContact.profileInfo?.profilePicture;
      img.onload = () => {
        console.log("✅ Creator profile picture loaded successfully!");
        console.log("Image dimensions:", img.width, "x", img.height);
      };
      img.onerror = () => {
        console.error("❌ Failed to load creator profile picture!");
      };
    } else {
      console.error("Creator contact not found!");
    }
  } catch (error) {
    console.error("Error checking creator contact:", error);
  }
})();