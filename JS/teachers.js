/* =====================================
   LINGUA - LOGIN SYSTEM
===================================== */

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

const demoAccounts = [
  { username: "manager", password: "1234", role: "manager" },
  { username: "academic", password: "1234", role: "academic" },
  { username: "supervisor", password: "1234", role: "supervisor" },
  { username: "finance", password: "1234", role: "finance" },
  { username: "reception", password: "1234", role: "reception" },
  { username: "student", password: "1234", role: "student" },
  { username: "it", password: "1234", role: "it" },
];

function getStorageData(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error(`Error loading ${key}:`, error);
    return [];
  }
}

if (loginForm) {
  loginForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const role = document.getElementById("userRole").value;
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;
    const message = document.getElementById("loginMessage");

    message.textContent = "";

    if (!role || !username || !password) {
      message.textContent = "لطفاً تمام فیلدها را تکمیل کنید.";
      return;
    }

    let currentUser = null;

    // ورود استاد با حساب اختصاصی
    if (role === "teacher") {
      const teachers = getStorageData("teachers");

      const linkedTeacher = teachers.find(
        (teacher) =>
          teacher.status === "فعال" &&
          teacher.loginUsername === username &&
          teacher.loginPassword === password,
      );

      if (!linkedTeacher) {
        message.textContent = "نام کاربری یا رمز عبور استاد صحیح نیست.";
        return;
      }

      currentUser = {
        username: linkedTeacher.loginUsername,
        role: "teacher",
        teacherId: linkedTeacher.id,
        teacherName: linkedTeacher.name || "",
        loginTime: new Date().toISOString(),
      };
    }

    // ورود سایر نقش‌ها
    else {
      const account = demoAccounts.find(
        (user) =>
          user.username === username &&
          user.password === password &&
          user.role === role,
      );

      if (!account) {
        message.textContent = "اطلاعات ورود صحیح نیست.";
        return;
      }

      currentUser = {
        username: account.username,
        role: account.role,
        loginTime: new Date().toISOString(),
      };

      // اتصال زبان‌آموز
      if (role === "student") {
        const students = getStorageData("students");

        if (students.length === 0) {
          message.textContent = "هنوز هیچ زبان‌آموزی در سیستم ثبت نشده است.";
          return;
        }

        const linkedStudent = students[0];

        if (!linkedStudent.fileNumber) {
          message.textContent = "پرونده زبان‌آموز معتبر نیست.";
          return;
        }

        currentUser.fileNumber = linkedStudent.fileNumber;

        currentUser.studentName =
          `${linkedStudent.firstName || ""} ${linkedStudent.lastName || ""}`.trim();
      }
    }

    const targetPage = rolePages[role];

    if (!targetPage) {
      message.textContent = "نقش کاربری معتبر نیست.";
      return;
    }

    try {
      localStorage.setItem("currentUser", JSON.stringify(currentUser));
    } catch (error) {
      console.error("Login session error:", error);
      message.textContent = "ذخیره اطلاعات ورود امکان‌پذیر نیست.";
      return;
    }

    window.location.href = targetPage;
  });
}
