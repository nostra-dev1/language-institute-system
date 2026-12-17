/* =====================================
   LINGUA - GRADES REVIEW & APPROVAL
===================================== */

// -------------------------------------
// 1. DOM Elements
// -------------------------------------

const gradesTable = document.getElementById("gradesTable");
const gradeSearch = document.getElementById("gradeSearch");
const emptyGrades = document.getElementById("emptyGrades");

const totalGrades = document.getElementById("totalGrades");
const passedStudents = document.getElementById("passedStudents");
const pendingGrades = document.getElementById("pendingGrades");

// -------------------------------------
// 2. User & Permissions
// -------------------------------------

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("currentUser")) || {};
  } catch (error) {
    return {};
  }
}

const currentUser = getCurrentUser();

// فقط مدیر آموزش امکان بررسی و تأیید نمرات را دارد.
const canReviewGrades = currentUser.role === "academic";

// -------------------------------------
// 3. Data Management
// -------------------------------------

let grades = [];

function getStorageData(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error(`Error loading ${key}:`, error);
    return [];
  }
}

function refreshGrades() {
  grades = getStorageData("grades");
}

function saveGrades() {
  try {
    localStorage.setItem("grades", JSON.stringify(grades));
    return true;
  } catch (error) {
    console.error("Error saving grades:", error);
    alert("ذخیره اطلاعات نمرات انجام نشد.");
    return false;
  }
}

// -------------------------------------
// 4. Helpers
// -------------------------------------

function normalizeDigits(value) {
  const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
  const arabicDigits = "٠١٢٣٤٥٦٧٨٩";

  return String(value ?? "")
    .replace(/[۰-۹]/g, (digit) => persianDigits.indexOf(digit))
    .replace(/[٠-٩]/g, (digit) => arabicDigits.indexOf(digit));
}

function normalizeText(value) {
  return normalizeDigits(value)
    .trim()
    .toLowerCase()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک");
}

function formatNumber(value) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  const number = Number(normalizeDigits(value));

  return Number.isFinite(number) ? number.toLocaleString("fa-IR") : "-";
}

function createCell(value) {
  const cell = document.createElement("td");
  cell.textContent = value;
  return cell;
}

// -------------------------------------
// 5. Grade Calculation
// -------------------------------------

function getGradeAverage(grade) {
  const rawValues = [grade.quiz, grade.midterm, grade.final, grade.activity];

  const values = rawValues.map((value) => {
    if (value === null || value === undefined || value === "") {
      return NaN;
    }

    return Number(normalizeDigits(value));
  });

  if (
    values.some((value) => !Number.isFinite(value) || value < 0 || value > 100)
  ) {
    return null;
  }

  return (
    values[0] * 0.15 + values[1] * 0.25 + values[2] * 0.4 + values[3] * 0.2
  );
}

// -------------------------------------
// 6. Grade Status
// -------------------------------------

function getGradeStatus(grade) {
  if (grade.approved === true) {
    return "تأیید شده";
  }

  if (grade.status === "نیازمند اصلاح") {
    return "نیازمند اصلاح";
  }

  return "در انتظار تأیید";
}

// -------------------------------------
// 7. Render Grades
// -------------------------------------

function renderGrades() {
  if (!gradesTable) return;

  refreshGrades();

  const search = normalizeText(gradeSearch?.value || "");

  const filtered = grades.filter((grade) => {
    const studentName = normalizeText(grade.studentName);
    const courseName = normalizeText(grade.courseName);

    return studentName.includes(search) || courseName.includes(search);
  });

  gradesTable.innerHTML = "";

  [...filtered].reverse().forEach((grade) => {
    const row = document.createElement("tr");

    const average = getGradeAverage(grade);
    const approved = grade.approved === true;
    const status = getGradeStatus(grade);

    const values = [
      grade.studentName || "-",
      grade.courseName || "-",
      formatNumber(grade.quiz),
      formatNumber(grade.midterm),
      formatNumber(grade.final),
      formatNumber(grade.activity),
      average === null ? "-" : formatNumber(average.toFixed(2)),
      status,
    ];

    values.forEach((value, index) => {
      const cell = createCell(value);

      if (index === 7) {
        const badge = document.createElement("span");

        badge.className = approved
          ? "status active-status"
          : "status pending-status";

        badge.textContent = value;

        cell.textContent = "";
        cell.appendChild(badge);
      }

      row.appendChild(cell);
    });

    // ---------------------------------
    // Actions
    // ---------------------------------

    const actions = document.createElement("td");
    actions.className = "student-actions";

    if (approved) {
      const approvedLabel = document.createElement("span");

      approvedLabel.className = "status active-status";
      approvedLabel.textContent = "نهایی شده";

      actions.appendChild(approvedLabel);
    } else if (canReviewGrades) {
      const approveButton = document.createElement("button");

      approveButton.type = "button";
      approveButton.className = "edit-btn";
      approveButton.textContent = "تأیید نمره";
      approveButton.disabled =
        average === null || grade.id === undefined || grade.id === null;

      approveButton.addEventListener("click", () => {
        approveGrade(grade.id);
      });

      const returnButton = document.createElement("button");

      returnButton.type = "button";
      returnButton.className = "delete-btn";
      returnButton.textContent = "درخواست اصلاح";
      returnButton.disabled =
        grade.id === undefined ||
        grade.id === null ||
        grade.status === "نیازمند اصلاح";

      returnButton.addEventListener("click", () => {
        returnGradeForCorrection(grade.id);
      });

      actions.append(approveButton, returnButton);
    } else {
      const waitingLabel = document.createElement("span");

      waitingLabel.className = "status pending-status";
      waitingLabel.textContent = "فقط مشاهده";

      actions.appendChild(waitingLabel);
    }

    row.appendChild(actions);
    gradesTable.appendChild(row);
  });

  // ---------------------------------
  // Empty State
  // ---------------------------------

  if (emptyGrades) {
    emptyGrades.style.display = filtered.length ? "none" : "block";

    emptyGrades.textContent = grades.length
      ? "کارنامه‌ای با مشخصات جست‌وجوشده پیدا نشد."
      : "هنوز کارنامه‌ای ثبت نشده است.";
  }

  // ---------------------------------
  // Statistics
  // ---------------------------------

  if (totalGrades) {
    totalGrades.textContent = formatNumber(grades.length);
  }

  if (passedStudents) {
    const passedCount = grades.filter((grade) => {
      const average = getGradeAverage(grade);

      return grade.approved === true && average !== null && average >= 70;
    }).length;

    passedStudents.textContent = formatNumber(passedCount);
  }

  if (pendingGrades) {
    const pendingCount = grades.filter(
      (grade) => grade.approved !== true,
    ).length;

    pendingGrades.textContent = formatNumber(pendingCount);
  }
}

// -------------------------------------
// 8. Approve Grade
// -------------------------------------

function approveGrade(id) {
  if (!canReviewGrades) {
    alert("شما اجازه تأیید نمرات را ندارید.");
    return;
  }

  refreshGrades();

  const grade = grades.find((item) => String(item.id) === String(id));

  if (!grade || grade.approved === true) {
    return;
  }

  const average = getGradeAverage(grade);

  if (average === null) {
    alert("این نمره ناقص یا نامعتبر است و امکان تأیید آن وجود ندارد.");
    return;
  }

  const confirmed = confirm(
    `آیا از تأیید نمرات ${grade.studentName} در کلاس ${grade.courseName} مطمئن هستید؟`,
  );

  if (!confirmed) return;

  grade.average = average;
  grade.finalAverage = average;
  grade.approved = true;
  grade.status = "تأیید شده";
  grade.reviewedAt = new Date().toISOString();

  if (!saveGrades()) return;

  renderGrades();

  alert("نمرات با موفقیت تأیید شدند.");
}

// -------------------------------------
// 9. Return Grade For Correction
// -------------------------------------

function returnGradeForCorrection(id) {
  if (!canReviewGrades) {
    alert("شما اجازه بازگرداندن نمرات را ندارید.");
    return;
  }

  refreshGrades();

  const grade = grades.find((item) => String(item.id) === String(id));

  if (!grade || grade.approved === true || grade.status === "نیازمند اصلاح") {
    return;
  }

  const confirmed = confirm(
    `نمرات ${grade.studentName} برای اصلاح به استاد بازگردانده شوند؟`,
  );

  if (!confirmed) return;

  grade.approved = false;
  grade.status = "نیازمند اصلاح";
  grade.reviewedAt = new Date().toISOString();

  if (!saveGrades()) return;

  renderGrades();

  alert("نمرات برای اصلاح به استاد بازگردانده شدند.");
}

// -------------------------------------
// 10. Search
// -------------------------------------

if (gradeSearch) {
  gradeSearch.addEventListener("input", renderGrades);
}

// -------------------------------------
// 11. Storage Synchronization
// -------------------------------------

window.addEventListener("storage", function (event) {
  if (event.key === "grades" || event.key === null) {
    renderGrades();
  }
});

// -------------------------------------
// 12. Initialize
// -------------------------------------

renderGrades();
