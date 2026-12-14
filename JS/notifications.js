// =====================================
// LINGUA - NOTIFICATIONS
// =====================================

const notificationForm = document.getElementById("notificationForm");
const notificationsTable = document.getElementById("notificationsTable");

let notifications = JSON.parse(localStorage.getItem("notifications")) || [];

function saveNotifications() {
  localStorage.setItem("notifications", JSON.stringify(notifications));
}

function renderNotifications() {
  const search = document
    .getElementById("notificationSearch")
    .value.trim()
    .toLowerCase();

  const filtered = notifications.filter(
    (notification) =>
      notification.title.toLowerCase().includes(search) ||
      notification.message.toLowerCase().includes(search),
  );

  notificationsTable.innerHTML = "";

  filtered
    .slice()
    .reverse()
    .forEach((notification) => {
      const row = document.createElement("tr");

      const values = [
        notification.title,
        notification.audienceLabel,
        notification.channel,
        notification.priority,
        notification.date,
        notification.status,
      ];

      values.forEach((value, index) => {
        const cell = document.createElement("td");
        cell.textContent = value;

        if (index === 5) {
          const badge = document.createElement("span");
          badge.className = "status active-status";
          badge.textContent = value;
          cell.textContent = "";
          cell.appendChild(badge);
        }

        row.appendChild(cell);
      });

      const actions = document.createElement("td");

      const viewButton = document.createElement("button");
      viewButton.className = "view-btn";
      viewButton.textContent = "مشاهده";
      viewButton.onclick = () => {
        alert(`عنوان: ${notification.title}\n\n${notification.message}`);
      };

      const deleteButton = document.createElement("button");
      deleteButton.className = "delete-btn";
      deleteButton.textContent = "حذف";
      deleteButton.onclick = () => deleteNotification(notification.id);

      actions.append(viewButton, deleteButton);
      row.appendChild(actions);

      notificationsTable.appendChild(row);
    });

  document.getElementById("emptyNotifications").style.display = filtered.length
    ? "none"
    : "block";

  document.getElementById("totalNotifications").textContent =
    notifications.length;

  document.getElementById("studentNotifications").textContent =
    notifications.filter(
      (n) => n.audience === "student" || n.audience === "all",
    ).length;

  document.getElementById("teacherNotifications").textContent =
    notifications.filter(
      (n) => n.audience === "teacher" || n.audience === "all",
    ).length;
}

// Create notification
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

  const notification = {
    id: Date.now(),
    title,
    audience,
    audienceLabel: audienceLabels[audience],
    channel,
    priority,
    message,
    date: new Date().toLocaleDateString("fa-IR"),
    status: "منتشرشده",
  };

  notifications.push(notification);

  saveNotifications();
  notificationForm.reset();
  renderNotifications();

  alert("اطلاعیه با موفقیت ثبت شد.");
});

// Delete notification
function deleteNotification(id) {
  if (!confirm("آیا از حذف این اطلاعیه مطمئن هستید؟")) return;

  notifications = notifications.filter((n) => n.id !== id);

  saveNotifications();
  renderNotifications();
}

// Search
document
  .getElementById("notificationSearch")
  .addEventListener("input", renderNotifications);

// Initial render
renderNotifications();
