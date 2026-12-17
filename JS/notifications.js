/* =====================================
   LINGUA - NOTIFICATIONS
===================================== */

const notificationForm = document.getElementById("notificationForm");
const notificationsTable = document.getElementById("notificationsTable");

// Load notifications safely
function getNotifications() {
  try {
    const data = JSON.parse(localStorage.getItem("notifications"));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    return [];
  }
}

let notifications = getNotifications();

// Save notifications
function saveNotifications() {
  localStorage.setItem("notifications", JSON.stringify(notifications));
}

// Render notifications
function renderNotifications() {
  if (!notificationsTable) return;

  // Refresh data
  notifications = getNotifications();

  const searchInput = document.getElementById("notificationSearch");
  const search = searchInput ? searchInput.value.trim().toLowerCase() : "";

  const filtered = notifications.filter((notification) => {
    const title = String(notification.title || "").toLowerCase();
    const message = String(notification.message || "").toLowerCase();

    return title.includes(search) || message.includes(search);
  });

  notificationsTable.innerHTML = "";

  filtered
    .slice()
    .reverse()
    .forEach((notification) => {
      const row = document.createElement("tr");

      const values = [
        notification.title || "-",
        notification.audienceLabel || "-",
        notification.channel || "-",
        notification.priority || "-",
        notification.date || "-",
        notification.status || "-",
      ];

      values.forEach((value, index) => {
        const cell = document.createElement("td");

        if (index === 5) {
          const badge = document.createElement("span");
          badge.className = "status active-status";
          badge.textContent = value;
          cell.appendChild(badge);
        } else {
          cell.textContent = value;
        }

        row.appendChild(cell);
      });

      const actions = document.createElement("td");
      actions.className = "student-actions";

      const viewButton = document.createElement("button");
      viewButton.className = "view-btn";
      viewButton.textContent = "مشاهده";

      viewButton.onclick = () => {
        alert(
          `عنوان: ${notification.title || "-"}\n\n${notification.message || "-"}`,
        );
      };

      const deleteButton = document.createElement("button");
      deleteButton.className = "delete-btn";
      deleteButton.textContent = "حذف";

      deleteButton.onclick = () => {
        deleteNotification(notification.id);
      };

      actions.append(viewButton, deleteButton);
      row.appendChild(actions);

      notificationsTable.appendChild(row);
    });

  // Empty message
  const emptyMessage = document.getElementById("emptyNotifications");

  if (emptyMessage) {
    emptyMessage.style.display = filtered.length ? "none" : "block";
  }

  // Statistics
  const totalElement = document.getElementById("totalNotifications");
  const studentElement = document.getElementById("studentNotifications");
  const teacherElement = document.getElementById("teacherNotifications");

  if (totalElement) {
    totalElement.textContent = notifications.length;
  }

  if (studentElement) {
    studentElement.textContent = notifications.filter(
      (n) => n.audience === "student" || n.audience === "all",
    ).length;
  }

  if (teacherElement) {
    teacherElement.textContent = notifications.filter(
      (n) => n.audience === "teacher" || n.audience === "all",
    ).length;
  }
}

// Create notification
if (notificationForm) {
  notificationForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const title = document.getElementById("notificationTitle").value.trim();

    const audience = document.getElementById("notificationAudience").value;
    const channel = document.getElementById("notificationChannel").value;
    const priority = document.getElementById("notificationPriority").value;

    const message = document.getElementById("notificationMessage").value.trim();

    if (!title || !message) {
      alert("عنوان و متن اطلاعیه الزامی است.");
      return;
    }

    const audienceLabels = {
      all: "همه کاربران",
      student: "زبان‌آموزان",
      teacher: "اساتید",
    };

    const now = new Date();

    const notification = {
      id: Date.now(),
      title,
      audience,
      audienceLabel: audienceLabels[audience] || "همه کاربران",
      channel,
      priority,
      message,
      date: now.toLocaleDateString("fa-IR"),
      createdAt: now.toISOString(),
      status: "منتشرشده",
    };

    notifications = getNotifications();
    notifications.push(notification);

    saveNotifications();

    notificationForm.reset();
    renderNotifications();

    alert("اطلاعیه با موفقیت ثبت شد.");
  });
}

// Delete notification
function deleteNotification(id) {
  if (!confirm("آیا از حذف این اطلاعیه مطمئن هستید؟")) return;

  notifications = getNotifications().filter(
    (notification) => notification.id !== id,
  );

  saveNotifications();
  renderNotifications();
}

// Search
const notificationSearch = document.getElementById("notificationSearch");

if (notificationSearch) {
  notificationSearch.addEventListener("input", renderNotifications);
}

// Update when data changes in another tab
window.addEventListener("storage", function (event) {
  if (event.key === "notifications") {
    renderNotifications();
  }
});

// Initial render
renderNotifications();
