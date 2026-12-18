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

    if (canEdit) {
      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "edit-btn";
      editBtn.textContent = "ویرایش";

      editBtn.addEventListener("click", () => editStudent(student.fileNumber));

      actions.appendChild(editBtn);
    }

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
// 8. View Student
// -------------------------------------

function showStudent(student) {
  alert(
    `نام: ${getFullName(student)}\n` +
      `شماره پرونده: ${student.fileNumber || "-"}\n` +
      `کد ملی: ${student.nationalId || "-"}\n` +
      `تلفن: ${student.phone || "-"}\n` +
      `تاریخ تولد: ${student.birthDate || "-"}\n` +
      `سطح: ${student.level || "تعیین‌نشده"}\n` +
      `وضعیت: ${getStudentStatus(student)}`,
  );
}

// -------------------------------------
// 9. Edit Student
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
// 10. Delete Student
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
// 11. New Student Button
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
// 12. Events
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
// 13. Initial Setup
// -------------------------------------

ensureStudentAccounts();
renderStudents();
