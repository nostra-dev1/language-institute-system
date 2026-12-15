document.addEventListener("DOMContentLoaded", function () {
  const currentUser = JSON.parse(localStorage.getItem("currentUser"));

  if (!currentUser || currentUser.role !== "teacher") {
    alert("شما اجازه ورود به پنل استاد را ندارید.");
    window.location.href = "login.html";
  }
});
