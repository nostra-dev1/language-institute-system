document.addEventListener("DOMContentLoaded", function () {
  const currentUser = JSON.parse(localStorage.getItem("currentUser"));

  if (!currentUser || !currentUser.role) {
    window.location.href = "login.html";
    return;
  }

  const role = currentUser.role;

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

  const permissions = rolePermissions[role] || [];

  const menuLinks = document.querySelectorAll(".menu a");

  menuLinks.forEach(function (link) {
    const href = link.getAttribute("href");

    if (href === "dashboard.html") {
      return;
    }

    const page = href.split("/").pop().replace(".html", "");

    if (!permissions.includes("all") && !permissions.includes(page)) {
      link.style.display = "none";
    }
  });

  // تنظیم عنوان و اطلاعات کاربر
  const roleNames = {
    manager: "مدیر آموزشگاه",
    academic: "مدیر آموزشی",
    supervisor: "ناظر",
    finance: "امور مالی",
    reception: "پذیرش",
    it: "پشتیبانی سیستم",
  };

  const userTitle = document.querySelector(".user-info h4");
  const userRole = document.querySelector(".user-info span");

  if (userTitle) {
    userTitle.textContent = currentUser.username;
  }

  if (userRole) {
    userRole.textContent = roleNames[role] || "کاربر سیستم";
  }
});
