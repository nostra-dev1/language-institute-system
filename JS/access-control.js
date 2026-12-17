document.addEventListener("DOMContentLoaded", function () {
  let currentUser = null;

  try {
    currentUser = JSON.parse(localStorage.getItem("currentUser"));
  } catch (error) {
    currentUser = null;
  }

  if (!currentUser || !currentUser.role) {
    window.location.href = "login.html";
    return;
  }

  const role = currentUser.role;

  // Dashboard is only for administrative roles
  if (role === "teacher") {
    window.location.href = "teacher.html";
    return;
  }

  if (role === "student") {
    window.location.href = "student.html";
    return;
  }

  const rolePermissions = {
    manager: ["all"],
    academic: [
      "placement",
      "teachers",
      "courses",
      "enrollments",
      "schedule",
      "attendance",
      "grades",
    ],
    supervisor: ["courses", "schedule", "attendance", "grades"],
    finance: ["finance"],
    reception: ["students", "placement", "enrollments"],
    it: ["notifications"],
  };

  const roleNames = {
    manager: "مدیر آموزشگاه",
    academic: "مدیر آموزشی",
    supervisor: "ناظر",
    finance: "امور مالی",
    reception: "پذیرش",
    it: "پشتیبانی سیستم",
  };

  const permissions = rolePermissions[role] || [];

  // Update user information
  const userTitle = document.querySelector(".user-info h4");
  const userRole = document.querySelector(".user-info span");

  if (userTitle) {
    userTitle.textContent = currentUser.username;
  }

  if (userRole) {
    userRole.textContent = roleNames[role] || "کاربر سیستم";
  }

  // Filter sidebar menu
  document.querySelectorAll(".menu a").forEach(function (link) {
    const href = link.getAttribute("href");

    if (!href) return;

    const page = href.split("/").pop().replace(".html", "");

    if (
      page !== "dashboard" &&
      !permissions.includes("all") &&
      !permissions.includes(page)
    ) {
      link.style.display = "none";
    }
  });
});
