/* =====================================
   LINGUA - STUDENT ACCESS
===================================== */

document.addEventListener("DOMContentLoaded", function () {
  let currentUser = null;

  try {
    currentUser = JSON.parse(localStorage.getItem("currentUser"));
  } catch (error) {
    currentUser = null;
  }

  if (
    !currentUser ||
    currentUser.role !== "student" ||
    !currentUser.fileNumber
  ) {
    alert("لطفاً با حساب زبان‌آموز وارد شوید.");
    window.location.href = "login.html";
    return;
  }
});
