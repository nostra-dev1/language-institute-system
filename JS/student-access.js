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
    !currentUser.fileNumber ||
    !currentUser.studentId
  ) {
    alert("لطفاً با حساب زبان‌آموز وارد شوید.");
    localStorage.removeItem("currentUser");
    window.location.href = "login.html";
    return;
  }

  let students = [];

  try {
    const data = JSON.parse(localStorage.getItem("students"));
    students = Array.isArray(data) ? data : [];
  } catch (error) {
    students = [];
  }

  const linkedStudent = students.find(
    (student) =>
      String(student.id) === String(currentUser.studentId) &&
      String(student.fileNumber) === String(currentUser.fileNumber),
  );

  if (!linkedStudent) {
    alert("پرونده زبان‌آموز پیدا نشد. لطفاً با آموزشگاه تماس بگیرید.");
    localStorage.removeItem("currentUser");
    window.location.href = "login.html";
    return;
  }
});
