document.addEventListener("DOMContentLoaded", function () {
  const currentUser = JSON.parse(localStorage.getItem("currentUser"));

  if (!currentUser || currentUser.role !== "student") {
    alert("شما اجازه ورود به پنل زبان‌آموز را ندارید.");
    window.location.href = "login.html";
  }
});
