/* =====================================
   LINGUA - ROLE ACCESS CONTROL
===================================== */

document.addEventListener("DOMContentLoaded", function () {
  // -------------------------------------
  // 1. Load Current User
  // -------------------------------------

  let currentUser = null;

  try {
    currentUser = JSON.parse(localStorage.getItem("currentUser"));
  } catch (error) {
    currentUser = null;
  }

  const isPagesFolder = window.location.pathname.includes("/pages/");
  const prefix = isPagesFolder ? "../" : "";

  // -------------------------------------
  // 2. Check Login
  // -------------------------------------

  if (!currentUser || !currentUser.role) {
    window.location.href = prefix + "login.html";
    return;
  }

  const role = currentUser.role;

  // -------------------------------------
  // 3. Role Permissions
  // -------------------------------------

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

    teacher: [],
    student: [],
  };

  const roleNames = {
    manager: "مدیر آموزشگاه",
    academic: "مدیر آموزشی",
    supervisor: "ناظر",
    finance: "امور مالی",
    reception: "پذیرش",
    it: "پشتیبانی سیستم",
    teacher: "استاد",
    student: "زبان‌آموز",
  };

  // -------------------------------------
  // 4. Check Valid Role
  // -------------------------------------

  if (!Object.prototype.hasOwnProperty.call(rolePermissions, role)) {
    localStorage.removeItem("currentUser");
    window.location.href = prefix + "login.html";
    return;
  }

  const permissions = rolePermissions[role];

  // -------------------------------------
  // 5. Redirect Teacher And Student
  // -------------------------------------

  if (role === "teacher" || role === "student") {
    const targetPage = role === "teacher" ? "teacher.html" : "student.html";

    const currentPage = window.location.pathname.split("/").pop();

    if (currentPage !== targetPage) {
      window.location.href = prefix + targetPage;
    }

    return;
  }

  // -------------------------------------
  // 6. Update User Information
  // -------------------------------------

  const userTitle = document.querySelector(".user-info h4");
  const userRole = document.querySelector(".user-info span");

  if (userTitle) {
    userTitle.textContent = currentUser.username || "کاربر";
  }

  if (userRole) {
    userRole.textContent = roleNames[role];
  }

  // -------------------------------------
  // 7. Get Current Page
  // -------------------------------------

  const currentPage = window.location.pathname
    .split("/")
    .pop()
    .replace(".html", "");

  // -------------------------------------
  // 8. Restrict Unauthorized Pages
  // -------------------------------------

  if (
    currentPage !== "dashboard" &&
    !permissions.includes("all") &&
    !permissions.includes(currentPage)
  ) {
    alert("شما اجازه دسترسی به این بخش را ندارید.");

    window.location.href = prefix + "dashboard.html";
    return;
  }

  // -------------------------------------
  // 9. Filter Sidebar Menu
  // -------------------------------------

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
