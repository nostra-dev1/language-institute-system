/* =====================================
   LINGUA - TEACHER ACCESS
===================================== */

document.addEventListener("DOMContentLoaded", function () {
  let currentUser = null;

  try {
    currentUser = JSON.parse(localStorage.getItem("currentUser"));
  } catch (error) {
    currentUser = null;
  }

  if (!currentUser || currentUser.role !== "teacher") {
    alert("لطفاً با حساب استاد وارد شوید.");
    window.location.href = "login.html";
    return;
  }

  if (!currentUser.teacherId) {
    alert("حساب استاد به اطلاعات یک مدرس متصل نیست.");
    window.location.href = "login.html";
  }
});
