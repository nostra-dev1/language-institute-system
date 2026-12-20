/* =====================================
   LINGUA - STUDENTS LIST
===================================== */

// -------------------------------------
// 1. HTML Elements
// -------------------------------------

const searchInput = document.getElementById("studentSearch");
const statusFilter = document.getElementById("statusFilter");
const studentsList = document.getElementById("studentsList");
const emptyMessage = document.getElementById("emptyMessage");

const totalStudents = document.getElementById("totalStudents");
const pendingStudents = document.getElementById("pendingStudents");
const placedStudents = document.getElementById("placedStudents");
const newStudentBtn = document.getElementById("newStudentBtn");

// -------------------------------------
// 2. Current User And Permissions
// -------------------------------------

let currentUser = null;

try {
  currentUser = JSON.parse(localStorage.getItem("currentUser"));
} catch (error) {
  currentUser = null;
}

const role = currentUser?.role || "";

const canEdit = ["manager", "academic", "reception"].includes(role);
const canDelete = role === "manager";

const canViewStudentCredentials = ["manager", "reception"].includes(role);

// -------------------------------------
// 3. Storage Helpers
// -------------------------------------

function loadStudents() {
  try {
    const data = JSON.parse(localStorage.getItem("students"));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error("Error loading students:", error);
    return [];
  }
}

let students = loadStudents();

function saveStudents() {
  try {
    localStorage.setItem("students", JSON.stringify(students));
    return true;
  } catch (error) {
    console.error("Error saving students:", error);
    alert("ذخیره اطلاعات انجام نشد.");
    return false;
  }
}

// -------------------------------------
// 4. Account Helpers
// -------------------------------------

function generateStudentId() {
  if (crypto.randomUUID) {
    return crypto.randomUUID();
  }

  return `student-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function generateStudentPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

  const randomValues = new Uint32Array(10);
  crypto.getRandomValues(randomValues);

  return Array.from(randomValues, (value) => chars[value % chars.length]).join(
    "",
  );
}

function generateStudentUsername(fileNumber, currentStudent) {
  const baseUsername = `student-${fileNumber}`;
  let username = baseUsername;
  let counter = 1;

  while (
    students.some(
      (student) =>
        student !== currentStudent && student.loginUsername === username,
    )
  ) {
    username = `${baseUsername}-${counter}`;
    counter++;
  }

  return username;
}

// Create accounts for old students without overwriting existing credentials
function ensureStudentAccounts() {
  let changed = false;

  students.forEach((student) => {
    if (!student.id) {
      student.id = generateStudentId();
      changed = true;
    }

    if (!student.loginUsername) {
      student.loginUsername = generateStudentUsername(
        student.fileNumber,
        student,
      );
      changed = true;
    }

    if (!student.loginPassword) {
      student.loginPassword = generateStudentPassword();
      changed = true;
    }
  });

  if (changed) {
    saveStudents();
  }
}

// -------------------------------------
// 5. General Helpers
// -------------------------------------

function normalizeText(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function normalizeDigits(value) {
  const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
  const arabicDigits = "٠١٢٣٤٥٦٧٨٩";

  return String(value || "")
    .replace(/[۰-۹]/g, (digit) => persianDigits.indexOf(digit))
    .replace(/[٠-٩]/g, (digit) => arabicDigits.indexOf(digit));
}

function getFullName(student) {
  return (
    `${student.firstName || ""} ${student.lastName || ""}`.trim() ||
    student.name ||
    "بدون نام"
  );
}

function getStudentStatus(student) {
  return student.status || "در انتظار تعیین سطح";
}

function isPending(student) {
  return getStudentStatus(student) === "در انتظار تعیین سطح";
}

// -------------------------------------
// 6. Render Statistics
// -------------------------------------

function renderStatistics() {
  if (totalStudents) {
    totalStudents.textContent = students.length.toLocaleString("fa-IR");
  }

  const pendingCount = students.filter(isPending).length;
  const placedCount = students.length - pendingCount;

  if (pendingStudents) {
    pendingStudents.textContent = pendingCount.toLocaleString("fa-IR");
  }

  if (placedStudents) {
    placedStudents.textContent = placedCount.toLocaleString("fa-IR");
  }
}

// -------------------------------------
// 7. Render Students
// -------------------------------------

function renderStudents() {
  if (!studentsList) return;

  students = loadStudents();

  const search = normalizeText(searchInput?.value);
  const normalizedSearch = normalizeDigits(search);
  const selectedStatus = statusFilter?.value || "all";

  const filtered = students.filter((student) => {
    const name = normalizeText(getFullName(student));

    const nationalId = normalizeDigits(student.nationalId || "");
    const fileNumber = normalizeDigits(student.fileNumber || "");

    const matchesSearch =
      name.includes(search) ||
      nationalId.includes(normalizedSearch) ||
      fileNumber.includes(normalizedSearch);

    const matchesStatus =
      selectedStatus === "all" ||
      (selectedStatus === "pending" && isPending(student)) ||
      (selectedStatus === "placed" && !isPending(student));

    return matchesSearch && matchesStatus;
  });

  studentsList.innerHTML = "";

  if (filtered.length === 0) {
    if (emptyMessage) {
      emptyMessage.style.display = "block";
      emptyMessage.textContent = students.length
        ? "نتیجه‌ای برای جست‌وجوی شما پیدا نشد."
        : "هنوز زبان‌آموزی ثبت نشده است.";
    }
  } else if (emptyMessage) {
    emptyMessage.style.display = "none";
  }

  filtered.forEach((student) => {
    const row = document.createElement("tr");

    const values = [
      student.fileNumber,
      getFullName(student),
      student.nationalId,
      student.phone,
      student.level || "تعیین‌نشده",
      getStudentStatus(student),
    ];

    values.forEach((value, index) => {
      const cell = document.createElement("td");

      if (index === 5) {
        const badge = document.createElement("span");

        badge.className = isPending(student)
          ? "status pending-status"
          : "status";

        badge.textContent = value || "-";
        cell.appendChild(badge);
      } else {
        cell.textContent = value || "-";
      }

      row.appendChild(cell);
    });

    // Actions

    const actions = document.createElement("td");
    actions.className = "student-actions";

    const viewBtn = document.createElement("button");
    viewBtn.type = "button";
    viewBtn.className = "view-btn";
    viewBtn.textContent = "مشاهده";

    viewBtn.addEventListener("click", () => showStudent(student));

    actions.appendChild(viewBtn);

    // Student Login Credentials Button

    if (canViewStudentCredentials) {
      const credentialsBtn = document.createElement("button");

      credentialsBtn.type = "button";
      credentialsBtn.className = "view-btn";
      credentialsBtn.textContent = "اطلاعات ورود";

      credentialsBtn.addEventListener("click", () =>
        showStudentCredentials(student),
      );

      actions.appendChild(credentialsBtn);
    }

    // Edit Button

    if (canEdit) {
      const editBtn = document.createElement("button");

      editBtn.type = "button";
      editBtn.className = "edit-btn";
      editBtn.textContent = "ویرایش";

      editBtn.addEventListener("click", () => editStudent(student.fileNumber));

      actions.appendChild(editBtn);
    }

    // Delete Button

    if (canDelete) {
      const deleteBtn = document.createElement("button");

      deleteBtn.type = "button";
      deleteBtn.className = "delete-btn";
      deleteBtn.textContent = "حذف";

      deleteBtn.addEventListener("click", () =>
        deleteStudent(student.fileNumber),
      );

      actions.appendChild(deleteBtn);
    }

    row.appendChild(actions);
    studentsList.appendChild(row);
  });

  renderStatistics();
}

// -------------------------------------
// 8. Student Finance Helpers
// -------------------------------------

function getStudentFinance(student) {
  let tuitions = [];
  let payments = [];

  try {
    const tuitionData = JSON.parse(localStorage.getItem("tuitions"));
    const paymentData = JSON.parse(localStorage.getItem("payments"));

    tuitions = Array.isArray(tuitionData) ? tuitionData : [];
    payments = Array.isArray(paymentData) ? paymentData : [];
  } catch (error) {
    console.error("Error loading student finance:", error);
  }

  const myTuitions = tuitions.filter((tuition) => {
    if (tuition.studentId) {
      return String(tuition.studentId) === String(student.id);
    }

    return String(tuition.fileNumber) === String(student.fileNumber);
  });

  let totalTuition = 0;
  let totalPaid = 0;
  let totalDebt = 0;

  const details = myTuitions.map((tuition) => {
    const amount = Number(tuition.amount) || 0;

    const recordedPayments = payments
      .filter((payment) => String(payment.tuitionId) === String(tuition.id))
      .reduce((sum, payment) => {
        const value = Number(payment.amount);

        return sum + (Number.isFinite(value) && value > 0 ? value : 0);
      }, 0);

    const paid = Math.max(Number(tuition.paid) || 0, recordedPayments);
    const remaining = Math.max(0, amount - paid);

    totalTuition += amount;
    totalPaid += paid;
    totalDebt += remaining;

    return {
      courseName: tuition.courseName || "-",
      amount,
      paid,
      remaining,
    };
  });

  return {
    totalTuition,
    totalPaid,
    totalDebt,
    details,
  };
}

function formatStudentMoney(value) {
  return `${Number(value || 0).toLocaleString("fa-IR")} تومان`;
}

// -------------------------------------
// 9. View Student
// -------------------------------------

function showStudent(student) {
  const finance = getStudentFinance(student);

  const financeDetails = finance.details.length
    ? finance.details
        .map(
          (item) =>
            `${item.courseName}
شهریه: ${formatStudentMoney(item.amount)}
پرداخت‌شده: ${formatStudentMoney(item.paid)}
باقی‌مانده: ${formatStudentMoney(item.remaining)}`,
        )
        .join("\n\n")
    : "هنوز شهریه‌ای برای این دانش‌آموز ثبت نشده است.";

  alert(
    `اطلاعات دانش‌آموز

نام و نام خانوادگی: ${getFullName(student)}
شماره پرونده: ${student.fileNumber || "-"}
کد ملی: ${student.nationalId || "-"}
شماره تماس: ${student.phone || "-"}
تاریخ تولد: ${student.birthDate || "-"}
سطح: ${student.level || "-"}
وضعیت: ${getStudentStatus(student)}

--------------------
اطلاعات مالی

مجموع شهریه: ${formatStudentMoney(finance.totalTuition)}
مجموع پرداختی: ${formatStudentMoney(finance.totalPaid)}
مجموع بدهی: ${formatStudentMoney(finance.totalDebt)}

جزئیات شهریه‌ها:

${financeDetails}`,
  );
}

// -------------------------------------
// 10. Student Login Credentials
// -------------------------------------

function showStudentCredentials(student) {
  if (!canViewStudentCredentials) {
    alert("شما اجازه مشاهده اطلاعات ورود را ندارید.");
    return;
  }

  if (!student.loginUsername || !student.loginPassword) {
    alert("اطلاعات ورود این دانش‌آموز ثبت نشده است.");
    return;
  }

  alert(
    `اطلاعات ورود زبان‌آموز

نام: ${getFullName(student)}

شماره پرونده: ${student.fileNumber || "-"}

نام کاربری: ${student.loginUsername}

رمز عبور: ${student.loginPassword}

--------------------

این اطلاعات را در اختیار خود زبان‌آموز قرار دهید.`,
  );
}

// -------------------------------------
// 11. Edit Student
// -------------------------------------

function editStudent(fileNumber) {
  if (!canEdit) {
    alert("شما اجازه ویرایش اطلاعات را ندارید.");
    return;
  }

  const student = students.find(
    (item) => String(item.fileNumber) === String(fileNumber),
  );

  if (!student) return;

  const newPhone = prompt("شماره موبایل جدید:", student.phone || "");

  if (newPhone === null) return;

  const normalizedPhone = normalizeDigits(newPhone);

  if (!/^09\d{9}$/.test(normalizedPhone)) {
    alert("شماره موبایل معتبر نیست.");
    return;
  }

  const previousPhone = student.phone;

  student.phone = normalizedPhone;

  if (!saveStudents()) {
    student.phone = previousPhone;
    students = loadStudents();
    return;
  }

  renderStudents();
  alert("شماره موبایل با موفقیت ویرایش شد.");
}

// -------------------------------------
// 12. Delete Student
// -------------------------------------

function deleteStudent(fileNumber) {
  if (!canDelete) {
    alert("فقط مدیر آموزشگاه اجازه حذف پرونده را دارد.");
    return;
  }

  const confirmed = confirm("آیا از حذف این پرونده مطمئن هستید؟");

  if (!confirmed) return;

  const previousStudents = [...students];

  students = students.filter(
    (student) => String(student.fileNumber) !== String(fileNumber),
  );

  if (!saveStudents()) {
    students = previousStudents;
    return;
  }

  renderStudents();

  alert("پرونده زبان‌آموز حذف شد.");
}

// -------------------------------------
// 13. New Student Button
// -------------------------------------

if (newStudentBtn) {
  if (!["manager", "academic", "reception"].includes(role)) {
    newStudentBtn.style.display = "none";
  } else {
    newStudentBtn.addEventListener("click", () => {
      window.location.href = "../dashboard.html";
    });
  }
}

// -------------------------------------
// 14. Events
// -------------------------------------

searchInput?.addEventListener("input", renderStudents);
statusFilter?.addEventListener("change", renderStudents);

window.addEventListener("storage", (event) => {
  if (event.key === "students" || event.key === null) {
    students = loadStudents();
    renderStudents();
  }
});

// -------------------------------------
// 15. Initial Setup
// -------------------------------------

ensureStudentAccounts();
renderStudents();
