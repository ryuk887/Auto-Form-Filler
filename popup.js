function showToast(message, color = "#333") {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.style.backgroundColor = color;
  toast.className = "show";
  setTimeout(() => (toast.className = toast.className.replace("show", "")), 3000);
}


// Load profiles into dropdown
function loadProfiles() {
  chrome.storage.sync.get(null, (profiles) => {
    const profileDropdown = document.getElementById('profiles');
    profileDropdown.innerHTML = '';

    Object.keys(profiles).forEach(key => {
      const option = document.createElement('option');
      option.value = key;
      option.textContent = key;
      profileDropdown.appendChild(option);
    });
  });
  const dropdown = document.getElementById("profiles");
  dropdown.addEventListener("change", () => {
    const selectedProfile = dropdown.value;
    chrome.storage.sync.get(selectedProfile, (data) => {
      const profile = data[selectedProfile];
      const preview = document.getElementById("preview");

      if (profile) {
        preview.innerHTML = `
          <b>${selectedProfile}</b><br>
          📧 ${profile.email || "-"}<br>
          📞 ${profile.phone || "-"}<br>
          📍 ${profile.address || "-"}
        `;
      } else {
        preview.textContent = "No profile selected";
      }
    });
  });
}

// Save profile
document.getElementById('save').addEventListener('click', () => {
  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const address = document.getElementById('address').value.trim();

  if (!name || !email) {
    showToast("Fill at least name and email!", "#e74c3c");
    return;
  }

  const profileData = { name, email, phone, address };

  chrome.storage.sync.set({ [name]: profileData }, () => {
    showToast('Profile Saved!', "#27ae60");
    loadProfiles();
  });
});


// Fill form using selected profile
document.getElementById('fill').addEventListener('click', () => {
  const dropdown = document.getElementById('profiles');
  const selectedProfile = dropdown.value;

  chrome.storage.sync.get(selectedProfile, (data) => {
    const profile = data[selectedProfile];

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      chrome.scripting.executeScript({
        target: { tabId: tabs[0].id },
        args: [profile],
        function: fillProfile
      });
    });
  });

  function fillProfile(profile) {
  const fields = document.querySelectorAll('input, textarea');

    fields.forEach(input => {
      const fieldId = (input.id || "").toLowerCase();
      const fieldName = (input.name || "").toLowerCase();
      const placeholder = (input.placeholder || "").toLowerCase();
      const ariaLabel = (input.getAttribute('aria-label') || "").toLowerCase();

      const fieldText = `${fieldId} ${fieldName} ${placeholder} ${ariaLabel}`;

      // NAME DETECTION
      if (/(full.?name|first.?name|last.?name|username)/.test(fieldText)) {
        input.value = profile?.name || "";
      }

      // EMAIL DETECTION
      else if (/(mail|e.?mail|email.?address)/.test(fieldText)) {
        input.value = profile?.email || "";
      }

      // PHONE DETECTION
      else if (/(phone|mobile|contact)/.test(fieldText)) {
        input.value = profile?.phone || "";
      }

      // ADDRESS DETECTION
      else if (/(address|street|city|state|zip|postal)/.test(fieldText)) {
        input.value = profile?.address || "";
      }
    });
  }
});

// Delete selected profile
document.getElementById('delete').addEventListener('click', () => {
  const dropdown = document.getElementById('profiles');
  const selectedProfile = dropdown.value;

  chrome.storage.sync.remove(selectedProfile, () => {
    showToast('Profile Deleted!', "#c0392b");
    loadProfiles();
  });
});

document.addEventListener('DOMContentLoaded', loadProfiles);
