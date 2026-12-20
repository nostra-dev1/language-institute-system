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
  finance: "dashboard.html",
  reception: "dashboard.html",
  it: "dashboard.html",
  teacher: "teacher.html",
  student: "student.html",
  public_relations: "dashboard.html",
};

// -------------------------------------
// 2. Default User Accounts
// -------------------------------------

const defaultAccounts = [
  {
    username: "manager",
    password: "1234",
    role: "manager",
    fullName: "مدیر آموزشگاه",
    status: "فعال",
  },
  {
    username: "academic",
    password: "1234",
    role: "academic",
    fullName: "مدیر آموزشی",
    status: "فعال",
  },
  {
    username: "finance",
    password: "1234",
    role: "finance",
    fullName: "مسئول مالی",
    status: "فعال",
  },
  {
    username: "reception",
    password: "1234",
    role: "reception",
    fullName: "مسئول پذیرش",
    status: "فعال",
  },
  {
    username: "it",
    password: "1234",
    role: "it",
    fullName: "مسئول IT",
    status: "فعال",
  },
];

// -------------------------------------
// 3. Demo Staff Accounts
// -------------------------------------

const demoStaffAccounts = [
  {
    username: "demo_manager",
    password: "Lingua@101",
    role: "manager",
    fullName: "مدیر آموزشگاه (Demo)",
    status: "فعال",
  },
  {
    username: "demo_academic",
    password: "Lingua@102",
    role: "academic",
    fullName: "مدیر آموزشی (Demo)",
    status: "فعال",
  },
  {
    username: "demo_reception",
    password: "Lingua@103",
    role: "reception",
    fullName: "مسئول پذیرش (Demo)",
    status: "فعال",
  },
  {
    username: "demo_finance",
    password: "Lingua@104",
    role: "finance",
    fullName: "مسئول مالی (Demo)",
    status: "فعال",
  },
  {
    username: "demo_it",
    password: "Lingua@105",
    role: "it",
    fullName: "مسئول IT (Demo)",
    status: "فعال",
  },
  {
    username: "demo_pr",
    password: "Lingua@106",
    role: "public_relations",
    fullName: "مسئول روابط عمومی (Demo)",
    status: "فعال",
  },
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
// 5. Username Helper
// -------------------------------------

function normalizeUsername(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

// -------------------------------------
// 6. Initialize User Accounts
// -------------------------------------

function getUserAccounts() {
  let accounts = [];

  try {
    const savedAccounts = JSON.parse(localStorage.getItem("userAccounts"));

    accounts = Array.isArray(savedAccounts)
      ? savedAccounts
      : [...defaultAccounts];

    // Add missing default accounts
    defaultAccounts.forEach((newAccount) => {
      const index = accounts.findIndex(
        (account) =>
          normalizeUsername(account.username) ===
          normalizeUsername(newAccount.username),
      );

      if (index === -1) {
        accounts.push(newAccount);
      }
    });

    // Add or update demo staff accounts
    demoStaffAccounts.forEach((demoAccount) => {
      const index = accounts.findIndex(
        (account) =>
          normalizeUsername(account.username) ===
          normalizeUsername(demoAccount.username),
      );

      if (index === -1) {
        accounts.push(demoAccount);
      } else {
        accounts[index] = {
          ...accounts[index],
          ...demoAccount,
        };
      }
    });

    localStorage.setItem("userAccounts", JSON.stringify(accounts));
  } catch (error) {
    console.error("Error loading user accounts:", error);
  }

  return accounts;
}

// Create demo accounts without duplicates
getUserAccounts();

// -------------------------------------
// 7. Login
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
    // 8. Teacher Login
    // -------------------------------------

    if (role === "teacher") {
      const teachers = getStorageData("teachers");

      const linkedTeacher = teachers.find(
        (teacher) =>
          teacher.status === "فعال" &&
          normalizeUsername(teacher.loginUsername) ===
            normalizeUsername(username) &&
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
    // 9. Student Login
    // -------------------------------------
    else if (role === "student") {
      const students = getStorageData("students");

      const linkedStudent = students.find(
        (student) =>
          normalizeUsername(student.loginUsername) ===
            normalizeUsername(username) && student.loginPassword === password,
      );

      if (!linkedStudent) {
        message.textContent = "نام کاربری یا رمز عبور زبان‌آموز صحیح نیست.";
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
    // 10. Other Roles Login
    // -------------------------------------
    else {
      const account = getUserAccounts().find(
        (user) =>
          normalizeUsername(user.username) === normalizeUsername(username) &&
          user.password === password &&
          user.role === role &&
          user.status !== "غیرفعال",
      );

      if (!account) {
        message.textContent = "اطلاعات ورود صحیح نیست.";
        return;
      }

      currentUser = {
        username: account.username,
        fullName: account.fullName || account.username,
        role: account.role,
        loginTime: new Date().toISOString(),
      };
    }

    // -------------------------------------
    // 11. Validate Role & Redirect
    // -------------------------------------

    const targetPage = rolePages[role];

    if (!targetPage) {
      message.textContent = "نقش کاربری معتبر نیست.";
      return;
    }

    // -------------------------------------
    // 12. Save Session
    // -------------------------------------

    try {
      localStorage.setItem("currentUser", JSON.stringify(currentUser));
    } catch (error) {
      console.error("Login session error:", error);
      message.textContent = "ذخیره اطلاعات ورود امکان‌پذیر نیست.";
      return;
    }

    // -------------------------------------
    // 13. Redirect
    // -------------------------------------

    window.location.href = targetPage;
  });
}
