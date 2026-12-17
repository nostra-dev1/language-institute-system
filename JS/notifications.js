/* =====================================
   LINGUA - NOTIFICATIONS
===================================== */

// -------------------------------------
// 1. DOM Elements
// -------------------------------------

const notificationForm = document.getElementById("notificationForm");
const notificationsTable = document.getElementById("notificationsTable");

const $ = (id) => document.getElementById(id);

// -------------------------------------
// 2. User & Permissions
// -------------------------------------

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("currentUser")) || {};
  } catch (error) {
    return {};
  }
}

const currentUser = getCurrentUser();

const canManageNotifications = ["manager", "it"].includes(currentUser.role);

// -------------------------------------
// 3. Data Management
// -------------------------------------

function getNotifications() {
  try {
    const data = JSON.parse(localStorage.getItem("notifications"));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("Error loading notifications:", error);
    return [];
  }
}

let notifications = getNotifications();

function saveNotifications() {
  try {
    localStorage.setItem("notifications", JSON.stringify(notifications));

    return true;
  } catch (error) {
    console.error("Error saving notifications:", error);
    alert("ذخیره اطلاعیه انجام نشد.");
    return false;
  }
}

// -------------------------------------
// 4. Helpers
// -------------------------------------

function normalizeDigits(value) {
  const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
  const arabicDigits = "٠١٢٣٤٥٦٧٨٩";

  return String(value ?? "")
    .replace(/[۰-۹]/g, (digit) => persianDigits.indexOf(digit))
    .replace(/[٠-٩]/g, (digit) => arabicDigits.indexOf(digit));
}

function normalizeText(value) {
  return normalizeDigits(value)
    .trim()
    .toLowerCase()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک");
}

function generateNotificationId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function getAudienceLabel(audience) {
  const labels = {
    all: "همه کاربران",
    student: "زبان‌آموزان",
    teacher: "اساتید",
  };

  return labels[audience] || "نامشخص";
}

function isValidNotification(notification) {
  return (
    notification &&
    typeof notification.title === "string" &&
    typeof notification.message === "string" &&
    notification.title.trim().length > 0 &&
    notification.message.trim().length > 0
  );
}

// -------------------------------------
// 5. Render Notifications
// -------------------------------------

function renderNotifications() {
  if (!notificationsTable) return;

  notifications = getNotifications();

  const searchInput = $("notificationSearch");
  const search = normalizeText(searchInput?.value || "");

  const filtered = notifications.filter((notification) => {
    const searchableValues = [
      notification.title,
      notification.message,
      notification.audienceLabel,
      getAudienceLabel(notification.audience),
      notification.channel,
      notification.priority,
      notification.status,
    ];

    return searchableValues.some((value) =>
      normalizeText(value || "").includes(search),
    );
  });

  notificationsTable.innerHTML = "";

  filtered
    .slice()
    .reverse()
    .forEach((notification) => {
      const row = document.createElement("tr");

      const values = [
        notification.title || "-",
        notification.audienceLabel || getAudienceLabel(notification.audience),
        notification.channel || "-",
        notification.priority || "-",
        notification.date || "-",
        notification.status || "منتشرشده",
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

      // ---------------------------------
      // Actions
      // ---------------------------------

      const actions = document.createElement("td");
      actions.className = "student-actions";

      const viewButton = document.createElement("button");

      viewButton.type = "button";
      viewButton.className = "view-btn";
      viewButton.textContent = "مشاهده";

      viewButton.addEventListener("click", () => {
        viewNotification(notification.id);
      });

      actions.appendChild(viewButton);

      if (canManageNotifications) {
        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "حذف";

        deleteButton.addEventListener("click", () => {
          deleteNotification(notification.id);
        });

        actions.appendChild(deleteButton);
      }

      row.appendChild(actions);
      notificationsTable.appendChild(row);
    });

  // ---------------------------------
  // Empty Message
  // ---------------------------------

  const emptyMessage = $("emptyNotifications");

  if (emptyMessage) {
    emptyMessage.style.display = filtered.length ? "none" : "block";
  }

  // ---------------------------------
  // Statistics
  // ---------------------------------

  const totalElement = $("totalNotifications");
  const studentElement = $("studentNotifications");
  const teacherElement = $("teacherNotifications");

  if (totalElement) {
    totalElement.textContent = notifications.length.toLocaleString("fa-IR");
  }

  if (studentElement) {
    const count = notifications.filter(
      (notification) =>
        notification.audience === "student" || notification.audience === "all",
    ).length;

    studentElement.textContent = count.toLocaleString("fa-IR");
  }

  if (teacherElement) {
    const count = notifications.filter(
      (notification) =>
        notification.audience === "teacher" || notification.audience === "all",
    ).length;

    teacherElement.textContent = count.toLocaleString("fa-IR");
  }
}

// -------------------------------------
// 6. View Notification
// -------------------------------------

function viewNotification(id) {
  const notification = getNotifications().find(
    (item) => String(item.id) === String(id),
  );

  if (!notification) {
    alert("اطلاعیه موردنظر پیدا نشد.");
    return;
  }

  alert(
    `عنوان: ${notification.title || "-"}\n\n` +
      `مخاطب: ${notification.audienceLabel || getAudienceLabel(notification.audience)}\n\n` +
      `اولویت: ${notification.priority || "-"}\n\n` +
      `متن اطلاعیه:\n${notification.message || "-"}`,
  );
}

// -------------------------------------
// 7. Create Notification
// -------------------------------------

if (notificationForm) {
  notificationForm.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!canManageNotifications) {
      alert("شما اجازه ایجاد اطلاعیه را ندارید.");
      return;
    }

    const title = $("notificationTitle")?.value.trim() || "";

    const audience = $("notificationAudience")?.value;
    const channel = $("notificationChannel")?.value;
    const priority = $("notificationPriority")?.value;

    const message = $("notificationMessage")?.value.trim() || "";

    if (!title || !message) {
      alert("عنوان و متن اطلاعیه الزامی است.");
      return;
    }

    if (title.length > 100 || message.length > 1000) {
      alert("طول عنوان یا متن اطلاعیه بیشتر از حد مجاز است.");
      return;
    }

    const validAudiences = ["all", "student", "teacher"];

    const validChannels = [
      "داخل سامانه",
      "SMS (شبیه‌سازی)",
      "Email (شبیه‌سازی)",
    ];

    const validPriorities = ["عادی", "مهم", "فوری"];

    if (
      !validAudiences.includes(audience) ||
      !validChannels.includes(channel) ||
      !validPriorities.includes(priority)
    ) {
      alert("اطلاعات اطلاعیه معتبر نیست.");
      return;
    }

    const now = new Date();

    const notification = {
      id: generateNotificationId(),
      title,
      audience,
      audienceLabel: getAudienceLabel(audience),
      channel,
      priority,
      message,
      date: now.toLocaleDateString("fa-IR"),
      createdAt: now.toISOString(),
      status: "منتشرشده",
    };

    notifications = getNotifications();

    notifications.push(notification);

    if (!saveNotifications()) {
      notifications.pop();
      return;
    }

    notificationForm.reset();

    renderNotifications();

    alert("اطلاعیه با موفقیت ثبت شد.");
  });
}

// -------------------------------------
// 8. Delete Notification
// -------------------------------------

function deleteNotification(id) {
  if (!canManageNotifications) {
    alert("شما اجازه حذف اطلاعیه را ندارید.");
    return;
  }

  const confirmed = confirm("آیا از حذف این اطلاعیه مطمئن هستید؟");

  if (!confirmed) return;

  const currentNotifications = getNotifications();

  const updatedNotifications = currentNotifications.filter(
    (notification) => String(notification.id) !== String(id),
  );

  if (updatedNotifications.length === currentNotifications.length) {
    alert("اطلاعیه موردنظر پیدا نشد.");
    return;
  }

  const previousNotifications = notifications;

  notifications = updatedNotifications;

  if (!saveNotifications()) {
    notifications = previousNotifications;
    return;
  }

  renderNotifications();

  alert("اطلاعیه با موفقیت حذف شد.");
}

// -------------------------------------
// 9. Search
// -------------------------------------

const notificationSearch = $("notificationSearch");

if (notificationSearch) {
  notificationSearch.addEventListener("input", renderNotifications);
}

// -------------------------------------
// 10. Storage Synchronization
// -------------------------------------

window.addEventListener("storage", function (event) {
  if (event.key === "notifications" || event.key === null) {
    notifications = getNotifications();
    renderNotifications();
  }
});

// -------------------------------------
// 11. Permissions
// -------------------------------------

if (!canManageNotifications && notificationForm) {
  notificationForm.style.display = "none";
}

// -------------------------------------
// 12. Initialize
// -------------------------------------

renderNotifications();
