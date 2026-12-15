document.addEventListener("DOMContentLoaded", function () {
  const currentUser = JSON.parse(localStorage.getItem("currentUser"));

  if (!currentUser || !currentUser.role) {
    window.location.href = "../login.html";
    return;
  }

  const role = currentUser.role;

  const pagePermissions = {
    students: ["manager", "reception"],
    placement: ["manager", "academic", "reception"],
    teachers: ["manager", "academic"],
    courses: ["manager", "academic", "supervisor"],
    enrollments: ["manager", "academic", "reception"],
    schedule: ["manager", "academic", "supervisor"],
    attendance: ["manager", "academic", "supervisor"],
    grades: ["manager", "academic", "supervisor"],
    finance: ["manager", "finance"],
    notifications: ["manager", "it"],
  };

  const currentPage = window.location.pathname
    .split("/")
    .pop()
    .replace(".html", "");

  const allowedRoles = pagePermissions[currentPage];

  if (!allowedRoles || !allowedRoles.includes(role)) {
    alert("شما به این بخش دسترسی ندارید.");
    window.location.href = "../dashboard.html";
  }
});
