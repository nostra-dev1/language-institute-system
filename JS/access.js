/* =====================================
   LINGUA - ROLE ACCESS CONTROL
===================================== */

document.addEventListener("DOMContentLoaded", function () {
  let currentUser = null;

  try {
    currentUser = JSON.parse(localStorage.getItem("currentUser"));
  } catch (error) {
    currentUser = null;
  }

  const isPagesFolder = window.location.pathname.includes("/pages/");
  const prefix = isPagesFolder ? "../" : "";

  if (!currentUser || !currentUser.role) {
    window.location.href = prefix + "login.html";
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

    finance: ["finance"],

    reception: ["students", "placement", "enrollments"],

    it: ["support"],

    public_relations: ["notifications"],

    teacher: [],

    student: [],
  };

  const roleNames = {
    manager: "مدیر آموزشگاه",
    academic: "مدیر آموزشی (سوپروایزر)",
    finance: "مسئول امور مالی",
    reception: "مسئول پذیرش و ثبت‌نام",
    it: "مسئول فناوری اطلاعات",
    public_relations: "مسئول روابط عمومی و بازاریابی",
    teacher: "استاد",
    student: "زبان‌آموز",
  };

  if (!Object.prototype.hasOwnProperty.call(rolePermissions, role)) {
    localStorage.removeItem("currentUser");
    window.location.href = prefix + "login.html";
    return;
  }

  const permissions = rolePermissions[role];

  if (role === "teacher" || role === "student") {
    const targetPage = role === "teacher" ? "teacher.html" : "student.html";

    const currentPage = window.location.pathname.split("/").pop();

    if (currentPage !== targetPage) {
      window.location.href = prefix + targetPage;
    }

    return;
  }

  const userTitle = document.querySelector(".user-info h4");
  const userRole = document.querySelector(".user-info span");

  if (userTitle) {
    userTitle.textContent =
      currentUser.fullName || currentUser.username || "کاربر";
  }

  if (userRole) {
    userRole.textContent = roleNames[role];
  }

  const currentPage = window.location.pathname
    .split("/")
    .pop()
    .replace(".html", "");

  if (
    currentPage !== "dashboard" &&
    !permissions.includes("all") &&
    !permissions.includes(currentPage)
  ) {
    alert("شما اجازه دسترسی به این بخش را ندارید.");
    window.location.href = prefix + "dashboard.html";
    return;
  }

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
