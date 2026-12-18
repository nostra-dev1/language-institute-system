/* =====================================
   LINGUA - LOGIN SYSTEM
===================================== */

const loginForm = document.getElementById("loginForm");

// -------------------------------------
// 1. Role Pages
// -------------------------------------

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

// -------------------------------------
// 2. Demo Accounts
// -------------------------------------

const demoAccounts = [
  { username: "manager", password: "1234", role: "manager" },
  { username: "academic", password: "1234", role: "academic" },
  { username: "supervisor", password: "1234", role: "supervisor" },
  { username: "finance", password: "1234", role: "finance" },
  { username: "reception", password: "1234", role: "reception" },
  { username: "it", password: "1234", role: "it" },
];

// -------------------------------------
// 3. Storage Helper
// -------------------------------------

function getStorageData(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error(`Error loading ${key}:`, error);
    return [];
  }
}

// -------------------------------------
// 4. Login
// -------------------------------------

if (loginForm) {
  loginForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const role = document.getElementById("userRole").value;
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;

    const message = document.getElementById("loginMessage");

    if (!message) return;

    message.textContent = "";

    if (!role || !username || !password) {
      message.textContent = "لطفاً تمام فیلدها را تکمیل کنید.";
      return;
    }

    let currentUser = null;

    // -------------------------------------
    // 5. Teacher Login
    // -------------------------------------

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

    // -------------------------------------
    // 6. Student Login
    // -------------------------------------
    else if (role === "student") {
      const students = getStorageData("students");

      const linkedStudent = students.find(
        (student) =>
          student.loginUsername === username &&
          student.loginPassword === password,
      );

      if (!linkedStudent) {
        message.textContent = "نام کاربری یا رمز عبور زبان‌آموز صحیح نیست.";
        return;
      }

      // Check Student Account Status
      if (linkedStudent.status !== "فعال") {
        message.textContent =
          "حساب کاربری شما غیرفعال است. لطفاً با آموزشگاه تماس بگیرید.";
        return;
      }

      if (!linkedStudent.id || !linkedStudent.fileNumber) {
        message.textContent =
          "اطلاعات پرونده زبان‌آموز کامل نیست. با آموزشگاه تماس بگیرید.";
        return;
      }

      const studentName =
        `${linkedStudent.firstName || ""} ${linkedStudent.lastName || ""}`.trim() ||
        linkedStudent.name ||
        "";

      currentUser = {
        username: linkedStudent.loginUsername,
        role: "student",
        studentId: linkedStudent.id,
        fileNumber: linkedStudent.fileNumber,
        studentName,
        loginTime: new Date().toISOString(),
      };
    }

    // -------------------------------------
    // 7. Other Roles Login
    // -------------------------------------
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
    }

    // -------------------------------------
    // 8. Redirect
    // -------------------------------------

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
