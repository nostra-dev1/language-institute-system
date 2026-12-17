/* =====================================
   LINGUA - GRADES REVIEW & APPROVAL
===================================== */

// -------------------------------------
// Elements
// -------------------------------------

const gradesTable = document.getElementById("gradesTable");

let grades = getStorageData("grades");

// -------------------------------------
// Helpers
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

function refreshGrades() {
  grades = getStorageData("grades");
}

function formatNumber(value) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  const number = Number(value);

  return Number.isFinite(number) ? number.toLocaleString("fa-IR") : "-";
}

function createCell(value) {
  const cell = document.createElement("td");
  cell.textContent = value;
  return cell;
}

function getGradeAverage(grade) {
  const values = [grade.quiz, grade.midterm, grade.final, grade.activity].map(
    Number,
  );

  if (
    values.some(
      (value, index) =>
        !Number.isFinite(value) ||
        value < 0 ||
        value > 100 ||
        [grade.quiz, grade.midterm, grade.final, grade.activity][index] ===
          "" ||
        [grade.quiz, grade.midterm, grade.final, grade.activity][index] ===
          null ||
        [grade.quiz, grade.midterm, grade.final, grade.activity][index] ===
          undefined,
    )
  ) {
    return null;
  }

  return (
    values[0] * 0.15 + values[1] * 0.25 + values[2] * 0.4 + values[3] * 0.2
  );
}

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
// Render Grades
// -------------------------------------

function renderGrades() {
  if (!gradesTable) return;

  refreshGrades();

  const searchInput = document.getElementById("gradeSearch");

  const search = searchInput ? searchInput.value.trim().toLowerCase() : "";

  const filtered = grades.filter((grade) => {
    const studentName = String(grade.studentName || "").toLowerCase();

    const courseName = String(grade.courseName || "").toLowerCase();

    return studentName.includes(search) || courseName.includes(search);
  });

  gradesTable.innerHTML = "";

  filtered
    .slice()
    .reverse()
    .forEach((grade) => {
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
        average === null ? "-" : average.toFixed(2),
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

      // Actions
      const actions = document.createElement("td");
      actions.className = "student-actions";

      if (!approved) {
        const approveButton = document.createElement("button");

        approveButton.className = "edit-btn";
        approveButton.textContent = "تأیید نمره";
        approveButton.disabled = average === null;

        approveButton.addEventListener("click", () => {
          approveGrade(grade.id);
        });

        const returnButton = document.createElement("button");

        returnButton.className = "delete-btn";
        returnButton.textContent = "درخواست اصلاح";

        returnButton.addEventListener("click", () => {
          returnGradeForCorrection(grade.id);
        });

        actions.append(approveButton, returnButton);
      } else {
        const approvedLabel = document.createElement("span");

        approvedLabel.className = "status active-status";
        approvedLabel.textContent = "نهایی شده";

        actions.appendChild(approvedLabel);
      }

      row.appendChild(actions);
      gradesTable.appendChild(row);
    });

  // Empty message
  const emptyGrades = document.getElementById("emptyGrades");

  if (emptyGrades) {
    emptyGrades.style.display = filtered.length ? "none" : "block";
  }

  // Statistics
  const totalGrades = document.getElementById("totalGrades");
  const passedStudents = document.getElementById("passedStudents");
  const pendingGrades = document.getElementById("pendingGrades");

  if (totalGrades) {
    totalGrades.textContent = formatNumber(grades.length);
  }

  if (passedStudents) {
    passedStudents.textContent = formatNumber(
      grades.filter((grade) => {
        const average = getGradeAverage(grade);

        return grade.approved === true && average !== null && average >= 70;
      }).length,
    );
  }

  if (pendingGrades) {
    pendingGrades.textContent = formatNumber(
      grades.filter((grade) => grade.approved !== true).length,
    );
  }
}

// -------------------------------------
// Approve Grade
// -------------------------------------

function approveGrade(id) {
  refreshGrades();

  const grade = grades.find((item) => String(item.id) === String(id));

  if (!grade || grade.approved === true) return;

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
// Return Grade For Correction
// -------------------------------------

function returnGradeForCorrection(id) {
  refreshGrades();

  const grade = grades.find((item) => String(item.id) === String(id));

  if (!grade || grade.approved === true) return;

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
// Search
// -------------------------------------

const gradeSearch = document.getElementById("gradeSearch");

if (gradeSearch) {
  gradeSearch.addEventListener("input", renderGrades);
}

// -------------------------------------
// Storage Updates
// -------------------------------------

window.addEventListener("storage", function (event) {
  if (event.key === "grades") {
    renderGrades();
  }
});

// -------------------------------------
// Initialize
// -------------------------------------

renderGrades();
