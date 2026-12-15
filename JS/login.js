const loginForm = document.getElementById("loginForm");

const rolePages = {
  manager: "dashboard.html",
  academic: "dashboard.html",
  supervisor: "dashboard.html",
  finance: "dashboard.html",
  reception: "dashboard.html",
  teacher: "teacher.html",
  student: "student.html",
  it: "dashboard.html",
};

loginForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const role = document.getElementById("userRole").value;
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value;

  const message = document.getElementById("loginMessage");

  if (!role || !username || !password) {
    message.textContent = "لطفاً تمام فیلدها را تکمیل کنید.";
    return;
  }

  localStorage.setItem(
    "currentUser",
    JSON.stringify({
      username: username,
      role: role,
    }),
  );

  message.textContent = "";

  window.location.href = rolePages[role];
});
