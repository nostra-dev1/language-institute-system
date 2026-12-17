/* =====================================
   LINGUA - LOGIN SYSTEM
===================================== */

// -------------------------------------
// 1. Select Elements
// -------------------------------------

const loginForm = document.getElementById("loginForm");

// -------------------------------------
// 2. Role Pages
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
// 3. Demo Accounts
// -------------------------------------

const demoAccounts = [
  { username: "manager", password: "1234", role: "manager" },
  { username: "academic", password: "1234", role: "academic" },
  { username: "supervisor", password: "1234", role: "supervisor" },
  { username: "finance", password: "1234", role: "finance" },
  { username: "reception", password: "1234", role: "reception" },
  { username: "teacher", password: "1234", role: "teacher" },
  { username: "student", password: "1234", role: "student" },
  { username: "it", password: "1234", role: "it" },
];

// -------------------------------------
// 4. Storage Helper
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
// 5. Login Process
// -------------------------------------

if (loginForm) {
  loginForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const role = document.getElementById("userRole").value;
    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;
    const message = document.getElementById("loginMessage");

    message.textContent = "";

    // Validate Empty Fields
    if (!role || !username || !password) {
      message.textContent = "لطفاً تمام فیلدها را تکمیل کنید.";
      return;
    }

    // Check Account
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

    // Create User Session
    const currentUser = {
      username: account.username,
      role: account.role,
      loginTime: new Date().toISOString(),
    };

    // -------------------------------------
    // 6. Connect Student Account
    // -------------------------------------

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

    // -------------------------------------
    // 7. Connect Teacher Account
    // -------------------------------------

    if (role === "teacher") {
      const teachers = getStorageData("teachers");

      const linkedTeacher = teachers.find(
        (teacher) =>
          teacher.status === "فعال" &&
          (teacher.id || teacher.teacherId || teacher.nationalId),
      );

      if (!linkedTeacher) {
        message.textContent = "هیچ استاد فعال و معتبری در سیستم ثبت نشده است.";
        return;
      }

      currentUser.teacherId =
        linkedTeacher.teacherId || linkedTeacher.id || linkedTeacher.nationalId;

      currentUser.teacherName = linkedTeacher.name || "";
    }

    // -------------------------------------
    // 8. Save Session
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

    // -------------------------------------
    // 9. Redirect
    // -------------------------------------

    window.location.href = targetPage;
  });
}
