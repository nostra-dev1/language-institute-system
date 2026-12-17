/* =====================================
   LINGUA - PLACEMENT
===================================== */

// -------------------------------------
// 1. HTML Elements
// -------------------------------------

const studentSelect = document.getElementById("placementStudent");
const placementForm = document.getElementById("placementForm");
const placementTable = document.getElementById("placementTable");

const waitingCount = document.getElementById("waitingCount");
const examCount = document.getElementById("examCount");
const levelCount = document.getElementById("levelCount");

// -------------------------------------
// 2. User Permissions
// -------------------------------------

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("currentUser")) || {};
  } catch (error) {
    return {};
  }
}

const currentUser = getCurrentUser();

const allowedRoles = ["manager", "academic", "reception"];

const canManagePlacement = allowedRoles.includes(currentUser.role);

if (!canManagePlacement && placementForm) {
  placementForm.style.display = "none";
}

// -------------------------------------
// 3. Storage Helpers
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

let students = getStorageData("students");
let placements = getStorageData("placements");

function saveData() {
  try {
    localStorage.setItem("students", JSON.stringify(students));
    localStorage.setItem("placements", JSON.stringify(placements));
    return true;
  } catch (error) {
    console.error("Error saving placement data:", error);
    alert("ذخیره اطلاعات با مشکل مواجه شد.");
    return false;
  }
}

// -------------------------------------
// 4. Helpers
// -------------------------------------

function normalizeDigits(value) {
  const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
  const arabicDigits = "٠١٢٣٤٥٦٧٨٩";

  return String(value || "")
    .replace(/[۰-۹]/g, (digit) => persianDigits.indexOf(digit))
    .replace(/[٠-٩]/g, (digit) => arabicDigits.indexOf(digit));
}

function getStudentName(student) {
  return (
    `${student.firstName || ""} ${student.lastName || ""}`.trim() ||
    student.name ||
    "بدون نام"
  );
}

function getStudentByFileNumber(fileNumber) {
  return students.find(
    (student) => String(student.fileNumber) === String(fileNumber),
  );
}

// -------------------------------------
// 5. Load Students
// -------------------------------------

function loadStudents() {
  if (!studentSelect) return;

  students = getStorageData("students");

  studentSelect.innerHTML = "";

  const defaultOption = document.createElement("option");
  defaultOption.value = "";
  defaultOption.textContent = "انتخاب کنید";

  studentSelect.appendChild(defaultOption);

  students.forEach((student) => {
    const option = document.createElement("option");

    option.value = student.fileNumber;
    option.textContent = `${getStudentName(student)} - پرونده ${student.fileNumber}`;

    studentSelect.appendChild(option);
  });
}

// -------------------------------------
// 6. Render Statistics
// -------------------------------------

function renderStatistics() {
  students = getStorageData("students");
  placements = getStorageData("placements");

  const waiting = students.filter(
    (student) => student.status === "در انتظار تعیین سطح" || !student.status,
  ).length;

  const placed = students.filter(
    (student) =>
      student.level &&
      student.level !== "تعیین‌نشده" &&
      student.status === "تعیین سطح شده",
  ).length;

  if (waitingCount) {
    waitingCount.textContent = waiting.toLocaleString("fa-IR");
  }

  if (examCount) {
    examCount.textContent = placements.length.toLocaleString("fa-IR");
  }

  if (levelCount) {
    levelCount.textContent = placed.toLocaleString("fa-IR");
  }
}

// -------------------------------------
// 7. Render Placement History
// -------------------------------------

function renderPlacements() {
  if (!placementTable) return;

  placements = getStorageData("placements");

  placementTable.innerHTML = "";

  const sortedPlacements = [...placements].sort((a, b) =>
    String(b.date || "").localeCompare(String(a.date || "")),
  );

  sortedPlacements.forEach((placement) => {
    const row = document.createElement("tr");

    const values = [
      placement.studentName,
      placement.date,
      placement.type,
      placement.score,
      placement.level,
      placement.examiner,
    ];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value ?? "-";
      row.appendChild(cell);
    });

    placementTable.appendChild(row);
  });

  renderStatistics();
}

// -------------------------------------
// 8. Validate Placement
// -------------------------------------

function validatePlacement(placement) {
  if (!placement.fileNumber) {
    alert("لطفاً یک زبان‌آموز انتخاب کنید.");
    return false;
  }

  if (
    !placement.date ||
    !placement.type ||
    !placement.level ||
    !placement.examiner
  ) {
    alert("لطفاً تمام اطلاعات الزامی را وارد کنید.");
    return false;
  }

  if (
    !Number.isFinite(placement.score) ||
    placement.score < 0 ||
    placement.score > 100
  ) {
    alert("نمره باید عددی بین صفر تا صد باشد.");
    return false;
  }

  if (!getStudentByFileNumber(placement.fileNumber)) {
    alert("زبان‌آموز انتخاب‌شده در سیستم وجود ندارد.");
    return false;
  }

  return true;
}

// -------------------------------------
// 9. Submit Placement Form
// -------------------------------------

if (placementForm) {
  placementForm.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!canManagePlacement) {
      alert("شما اجازه ثبت نتیجه تعیین سطح را ندارید.");
      return;
    }

    students = getStorageData("students");
    placements = getStorageData("placements");

    const fileNumber = String(studentSelect.value || "");

    const student = getStudentByFileNumber(fileNumber);

    if (!student) {
      alert("لطفاً یک زبان‌آموز معتبر انتخاب کنید.");
      return;
    }

    const scoreInput = document.getElementById("examScore");

    const placement = {
      id: Date.now(),
      fileNumber: student.fileNumber,
      studentName: getStudentName(student),

      date: document.getElementById("placementDate").value,

      type: document.getElementById("examType").value,

      score: Number(scoreInput.value),

      level: document.getElementById("assignedLevel").value,

      examiner: document.getElementById("examiner").value.trim(),

      notes: document.getElementById("placementNotes").value.trim(),

      createdAt: new Date().toISOString(),
    };

    if (!validatePlacement(placement)) return;

    const previousStudents = JSON.stringify(students);
    const previousPlacements = JSON.stringify(placements);

    // Save exam history
    placements.push(placement);

    // Update student's latest placement result
    student.level = placement.level;
    student.status = "تعیین سطح شده";

    if (!saveData()) {
      students = JSON.parse(previousStudents);
      placements = JSON.parse(previousPlacements);
      return;
    }

    placementForm.reset();

    loadStudents();
    renderPlacements();

    alert("نتیجه تعیین سطح با موفقیت ثبت شد.");
  });
}

// -------------------------------------
// 10. Reset Form
// -------------------------------------

if (placementForm) {
  placementForm.addEventListener("reset", function () {
    // Native HTML reset handles form fields.
  });
}

// -------------------------------------
// 11. Storage Events
// -------------------------------------

window.addEventListener("storage", function (event) {
  if (
    event.key === "students" ||
    event.key === "placements" ||
    event.key === null
  ) {
    students = getStorageData("students");
    placements = getStorageData("placements");

    loadStudents();
    renderPlacements();
  }
});

// -------------------------------------
// 12. Initial Load
// -------------------------------------

loadStudents();
renderPlacements();
