document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  const activityCards = new Map();

  function renderParticipants(activityCard, activityName, details) {
    const participantsSection = activityCard.querySelector(".participants-section");
    participantsSection.replaceChildren();

    const participantsHeading = document.createElement("h5");
    participantsHeading.textContent = `Participants (${details.participants.length})`;
    participantsSection.appendChild(participantsHeading);

    if (details.participants.length === 0) {
      const emptyMessage = document.createElement("p");
      emptyMessage.className = "participants-empty";
      emptyMessage.textContent = "No participants yet";
      participantsSection.appendChild(emptyMessage);
      return;
    }

    const participantsList = document.createElement("ul");
    participantsList.className = "participants-list";

    details.participants.forEach((email) => {
      const participant = document.createElement("li");
      const participantEmail = document.createElement("span");
      participantEmail.textContent = email;

      const removeButton = document.createElement("button");
      removeButton.className = "delete-participant-button";
      removeButton.type = "button";
      removeButton.setAttribute("aria-label", `Unregister ${email} from ${activityName}`);
      removeButton.title = "Unregister participant";
      removeButton.innerHTML = `
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/>
        </svg>
      `;

      removeButton.addEventListener("click", async () => {
        removeButton.disabled = true;

        try {
          const response = await fetch(
            `/activities/${encodeURIComponent(activityName)}/signup?email=${encodeURIComponent(email)}`,
            { method: "DELETE" }
          );
          const result = await response.json();

          if (!response.ok) {
            throw new Error(result.detail || "Unable to unregister participant.");
          }

          const participantIndex = details.participants.indexOf(email);
          if (participantIndex !== -1) {
            details.participants.splice(participantIndex, 1);
          }
          activityCard.querySelector(".availability-count").textContent =
            `${details.max_participants - details.participants.length} spots left`;
          renderParticipants(activityCard, activityName, details);

          messageDiv.textContent = result.message;
          messageDiv.className = "success";
          messageDiv.classList.remove("hidden");
          setTimeout(() => messageDiv.classList.add("hidden"), 5000);
        } catch (error) {
          removeButton.disabled = false;
          messageDiv.textContent = error instanceof Error
            ? error.message
            : "Failed to unregister participant. Please try again.";
          messageDiv.className = "error";
          messageDiv.classList.remove("hidden");
          console.error("Error unregistering participant:", error);
        }
      });

      participant.append(participantEmail, removeButton);
      participantsList.appendChild(participant);
    });

    participantsSection.appendChild(participantsList);
  }

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";
      activityCards.clear();

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> <span class="availability-count">${spotsLeft} spots left</span></p>
        `;
        const availabilityCount = activityCard.querySelector(".availability-count");

        const participantsSection = document.createElement("div");
        participantsSection.className = "participants-section";
        activityCard.appendChild(participantsSection);
        renderParticipants(activityCard, name, details);
        activitiesList.appendChild(activityCard);
        activityCards.set(name, { element: activityCard, details });

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        const activityCard = activityCards.get(activity);
        if (activityCard) {
          activityCard.details.participants.push(email);
          activityCard.element.querySelector(".availability-count").textContent =
            `${activityCard.details.max_participants - activityCard.details.participants.length} spots left`;
          renderParticipants(activityCard.element, activity, activityCard.details);
        }

        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
