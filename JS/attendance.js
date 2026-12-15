// =====================================
// LINGUA - ATTENDANCE MANAGEMENT
// =====================================

const courseSelect = document.getElementById("attendanceCourse");
const dateInput = document.getElementById("attendanceDate");
const attendanceForm = document.getElementById("attendanceForm");
const studentsTable = document.getElementById("attendanceStudents");
const historyTable = document.getElementById("attendanceHistory");

// Data
let courses = [];
let enrollments = [];
let attendanceRecords = [];

// Load data from localStorage
function loadData() {
  courses = JSON.parse(localStorage.getItem("courses")) || [];
  enrollments = JSON.parse(localStorage.getItem("enrollments")) || [];
  attendanceRecords = JSON.parse(localStorage.getItem("attendance")) || [];
}

// Save attendance records
function saveData() {
  localStorage.setItem("attendance", JSON.stringify(attendanceRecords));
}

// Get today's local date
function getTodayDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Set today's date
dateInput.value = getTodayDate();

// Load classes
function loadCourses() {
  loadData();

  const previousCourse = courseSelect.value;

  courseSelect.innerHTML = '<option value="">انتخاب کلاس</option>';

  courses.forEach((course) => {
    const classEnrollments = enrollments.filter(
      (enrollment) => Number(enrollment.courseId) === Number(course.id),
    );

    if (classEnrollments.length === 0) return;

    const option = document.createElement("option");

    option.value = course.id;
    option.textContent = `${course.name} - ${course.level}`;

    courseSelect.appendChild(option);
  });

  if (
    previousCourse &&
    [...courseSelect.options].some((option) => option.value === previousCourse)
  ) {
    courseSelect.value = previousCourse;
  }
}

// Get students of selected class
function getClassStudents() {
  const courseId = Number(courseSelect.value);

  return enrollments.filter(
    (enrollment) => Number(enrollment.courseId) === courseId,
  );
}

// Display students for attendance
function renderStudents() {
  loadData();

  studentsTable.innerHTML = "";

  if (!courseSelect.value) {
    studentsTable.innerHTML = `
      <tr>
        <td colspan="3" class="empty-message">
          ابتدا کلاس را انتخاب کنید.
        </td>
      </tr>`;
    return;
  }

  const classStudents = getClassStudents();

  if (classStudents.length === 0) {
    studentsTable.innerHTML = `
      <tr>
        <td colspan="3" class="empty-message">
          زبان‌آموزی در این کلاس ثبت‌نام نشده است.
        </td>
      </tr>`;
    return;
  }

  const courseId = Number(courseSelect.value);
  const date = dateInput.value;

  classStudents.forEach((student) => {
    const previousRecord = attendanceRecords.find(
      (record) =>
        Number(record.courseId) === courseId &&
        Number(record.fileNumber) === Number(student.fileNumber) &&
        record.date === date,
    );

    const row = document.createElement("tr");

    const fileCell = document.createElement("td");
    fileCell.textContent = student.fileNumber;

    const nameCell = document.createElement("td");
    nameCell.textContent = student.studentName;

    const statusCell = document.createElement("td");

    const select = document.createElement("select");

    select.className = "attendance-status";
    select.dataset.fileNumber = student.fileNumber;
    select.required = true;

    select.innerHTML = `
      <option value="">انتخاب وضعیت</option>
      <option value="حاضر">حاضر</option>
      <option value="غایب">غایب</option>
    `;

    if (previousRecord) {
      select.value = previousRecord.status;
    }

    statusCell.appendChild(select);

    row.append(fileCell, nameCell, statusCell);
    studentsTable.appendChild(row);
  });
}

// Save attendance
attendanceForm.addEventListener("submit", function (event) {
  event.preventDefault();

  loadData();

  const courseId = Number(courseSelect.value);
  const date = dateInput.value;

  const course = courses.find((c) => Number(c.id) === courseId);

  if (!course || !date) {
    alert("لطفاً کلاس و تاریخ جلسه را انتخاب کنید.");
    return;
  }

  const classStudents = enrollments.filter(
    (enrollment) => Number(enrollment.courseId) === courseId,
  );

  if (classStudents.length === 0) {
    alert("برای این کلاس زبان‌آموزی ثبت‌نام نشده است.");
    return;
  }

  const statusSelects = studentsTable.querySelectorAll(".attendance-status");

  if (statusSelects.length !== classStudents.length) {
    renderStudents();
    alert("اطلاعات کلاس تغییر کرده است. لطفاً دوباره بررسی کنید.");
    return;
  }

  const newRecords = [];

  for (const select of statusSelects) {
    if (!select.value) {
      alert("وضعیت حضور تمام زبان‌آموزان را مشخص کنید.");
      return;
    }

    const fileNumber = Number(select.dataset.fileNumber);

    const student = classStudents.find(
      (enrollment) => Number(enrollment.fileNumber) === fileNumber,
    );

    if (!student) continue;

    newRecords.push({
      id: `${courseId}-${date}-${fileNumber}`,
      courseId,
      courseName: course.name,
      date,
      fileNumber,
      studentName: student.studentName,
      status: select.value,
    });
  }
  if (newRecords.length !== classStudents.length) {
    alert("ثبت حضور و غیاب کامل نیست. لطفاً دوباره بررسی کنید.");
    return;
  }

  // Preserve previous records of students
  // who are no longer enrolled in this class.
  const currentStudentNumbers = classStudents.map((student) =>
    Number(student.fileNumber),
  );

  attendanceRecords = attendanceRecords.filter((record) => {
    const sameCourse = Number(record.courseId) === courseId;
    const sameDate = record.date === date;

    if (!sameCourse || !sameDate) {
      return true;
    }

    return !currentStudentNumbers.includes(Number(record.fileNumber));
  });

  // Add updated records
  attendanceRecords.push(...newRecords);

  saveData();

  renderStudents();
  renderHistory();

  alert("حضور و غیاب با موفقیت ثبت شد.");
});

// Display attendance history
function renderHistory() {
  loadData();

  historyTable.innerHTML = "";

  const sortedRecords = [...attendanceRecords].sort((a, b) =>
    b.date.localeCompare(a.date),
  );

  sortedRecords.forEach((record) => {
    const row = document.createElement("tr");

    const values = [
      record.date,
      record.courseName,
      record.studentName,
      record.status,
    ];

    values.forEach((value, index) => {
      const cell = document.createElement("td");

      cell.textContent = value || "-";

      if (index === 3) {
        const badge = document.createElement("span");

        badge.className = "status";
        badge.textContent = value;

        badge.style.background = value === "حاضر" ? "#e8f5e9" : "#ffebee";

        badge.style.color = value === "حاضر" ? "#2e7d32" : "#c62828";

        cell.textContent = "";
        cell.appendChild(badge);
      }

      row.appendChild(cell);
    });

    historyTable.appendChild(row);
  });

  document.getElementById("emptyAttendance").style.display =
    attendanceRecords.length ? "none" : "block";

  document.getElementById("attendanceCount").textContent =
    attendanceRecords.length;

  document.getElementById("presentCount").textContent =
    attendanceRecords.filter((record) => record.status === "حاضر").length;

  document.getElementById("absentCount").textContent = attendanceRecords.filter(
    (record) => record.status === "غایب",
  ).length;
}

// Events
courseSelect.addEventListener("change", renderStudents);

dateInput.addEventListener("change", renderStudents);

// Initial setup
loadData();
loadCourses();
renderStudents();
renderHistory();
