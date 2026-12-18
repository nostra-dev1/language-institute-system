/* =====================================
   LINGUA - ATTENDANCE MANAGEMENT
===================================== */

// -------------------------------------
// 1. DOM Elements
// -------------------------------------

const courseSelect = document.getElementById("attendanceCourse");
const dateInput = document.getElementById("attendanceDate");
const attendanceForm = document.getElementById("attendanceForm");
const studentsTable = document.getElementById("attendanceStudents");
const historyTable = document.getElementById("attendanceHistory");

const emptyAttendance = document.getElementById("emptyAttendance");
const attendanceCount = document.getElementById("attendanceCount");
const presentCount = document.getElementById("presentCount");
const absentCount = document.getElementById("absentCount");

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

const allowedRoles = ["manager", "academic", "teacher"];

const canManageAttendance = allowedRoles.includes(currentUser.role);

// -------------------------------------
// 3. Data Management
// -------------------------------------

let courses = [];
let enrollments = [];
let students = [];
let attendanceRecords = [];

function getStorageData(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error(`Error loading ${key}:`, error);
    return [];
  }
}

function loadData() {
  courses = getStorageData("courses");
  enrollments = getStorageData("enrollments");
  students = getStorageData("students");
  attendanceRecords = getStorageData("attendance");
}

function saveAttendance() {
  try {
    localStorage.setItem("attendance", JSON.stringify(attendanceRecords));
    return true;
  } catch (error) {
    console.error("Error saving attendance:", error);
    alert("ذخیره اطلاعات حضور و غیاب انجام نشد.");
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
  return String(value ?? "")
    .trim()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک");
}

function getTodayDate() {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function findStudentForEnrollment(enrollment) {
  if (enrollment.studentId) {
    return (
      students.find(
        (student) => String(student.id) === String(enrollment.studentId),
      ) || null
    );
  }

  // Compatibility with old enrollments
  return (
    students.find(
      (student) => String(student.fileNumber) === String(enrollment.fileNumber),
    ) || null
  );
}

function getStudentName(enrollment) {
  const student = findStudentForEnrollment(enrollment);

  if (student) {
    return `${student.firstName || ""} ${student.lastName || ""}`.trim();
  }

  return enrollment.studentName || "-";
}

function getTeacherId(course) {
  return course.teacherId ?? course.teacherID ?? "";
}

function isCourseAccessible(course) {
  if (course.status !== "فعال") return false;

  if (currentUser.role !== "teacher") return true;

  const teacherId = getTeacherId(course);

  return (
    teacherId !== "" && String(teacherId) === String(currentUser.teacherId)
  );
}

// -------------------------------------
// 5. Get Course Students
// -------------------------------------

function getCourseStudents(courseId) {
  const classEnrollments = enrollments.filter(
    (enrollment) => String(enrollment.courseId) === String(courseId),
  );

  const uniqueStudents = new Map();

  classEnrollments.forEach((enrollment) => {
    const student = findStudentForEnrollment(enrollment);

    if (!student) return;

    const uniqueId = String(student.id || student.fileNumber);

    if (uniqueStudents.has(uniqueId)) return;

    uniqueStudents.set(uniqueId, {
      ...enrollment,
      studentId: student.id,
      fileNumber: student.fileNumber,
      studentName: getStudentName(enrollment),
    });
  });

  return [...uniqueStudents.values()];
}

// -------------------------------------
// 6. Attendance Record Matching
// -------------------------------------

function isSameAttendanceStudent(record, student) {
  if (record.studentId) {
    return String(record.studentId) === String(student.studentId);
  }

  // Compatibility with old attendance records
  return String(record.fileNumber) === String(student.fileNumber);
}

function isSameAttendanceSession(record, courseId, date) {
  return (
    String(record.courseId) === String(courseId) &&
    String(record.date) === String(date)
  );
}

// -------------------------------------
// 7. Date Initialization
// -------------------------------------

if (dateInput) {
  dateInput.value = getTodayDate();
  dateInput.max = getTodayDate();
}

// -------------------------------------
// 8. Load Courses
// -------------------------------------

function loadCourses() {
  if (!courseSelect) return;

  loadData();

  const previousCourse = courseSelect.value;

  courseSelect.innerHTML = "";

  const defaultOption = document.createElement("option");
  defaultOption.value = "";
  defaultOption.textContent = "انتخاب کلاس";

  courseSelect.appendChild(defaultOption);

  courses
    .filter(isCourseAccessible)
    .filter((course) => getCourseStudents(course.id).length > 0)
    .forEach((course) => {
      const option = document.createElement("option");

      option.value = course.id;
      option.textContent = `${course.name} - ${course.level || ""}`;

      courseSelect.appendChild(option);
    });

  if (
    previousCourse &&
    [...courseSelect.options].some((option) => option.value === previousCourse)
  ) {
    courseSelect.value = previousCourse;
  }
}

// -------------------------------------
// 9. Render Students
// -------------------------------------

function renderStudents() {
  if (!studentsTable) return;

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

  const courseId = courseSelect.value;

  const course = courses.find((item) => String(item.id) === String(courseId));

  if (!course || !isCourseAccessible(course)) {
    studentsTable.innerHTML = `
      <tr>
        <td colspan="3" class="empty-message">
          دسترسی به این کلاس امکان‌پذیر نیست.
        </td>
      </tr>`;
    return;
  }

  const classStudents = getCourseStudents(courseId);

  if (classStudents.length === 0) {
    studentsTable.innerHTML = `
      <tr>
        <td colspan="3" class="empty-message">
          زبان‌آموزی در این کلاس ثبت‌نام نشده است.
        </td>
      </tr>`;
    return;
  }

  const date = dateInput.value;

  classStudents.forEach((enrollment) => {
    const previousRecord = attendanceRecords.find(
      (record) =>
        isSameAttendanceSession(record, courseId, date) &&
        isSameAttendanceStudent(record, enrollment),
    );

    const row = document.createElement("tr");

    const fileCell = document.createElement("td");
    fileCell.textContent = enrollment.fileNumber || "-";

    const nameCell = document.createElement("td");
    nameCell.textContent = getStudentName(enrollment);

    const statusCell = document.createElement("td");

    const select = document.createElement("select");

    select.className = "attendance-status";
    select.dataset.fileNumber = enrollment.fileNumber;
    select.dataset.studentId = enrollment.studentId || "";
    select.required = true;

    const options = [
      { value: "", label: "انتخاب وضعیت" },
      { value: "حاضر", label: "حاضر" },
      { value: "غایب", label: "غایب" },
    ];

    options.forEach((item) => {
      const option = document.createElement("option");
      option.value = item.value;
      option.textContent = item.label;
      select.appendChild(option);
    });

    if (previousRecord) {
      select.value = previousRecord.status;
    }

    statusCell.appendChild(select);

    row.append(fileCell, nameCell, statusCell);
    studentsTable.appendChild(row);
  });
}

// -------------------------------------
// 10. Save Attendance
// -------------------------------------

if (attendanceForm) {
  attendanceForm.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!canManageAttendance) {
      alert("شما اجازه ثبت حضور و غیاب را ندارید.");
      return;
    }

    loadData();

    const courseId = courseSelect.value;
    const date = dateInput.value;

    const course = courses.find((item) => String(item.id) === String(courseId));

    if (!course || !isCourseAccessible(course)) {
      alert("کلاس انتخاب‌شده معتبر نیست یا به آن دسترسی ندارید.");
      return;
    }

    if (!date || date > getTodayDate()) {
      alert("لطفاً تاریخ معتبر جلسه را انتخاب کنید.");
      return;
    }

    const classStudents = getCourseStudents(courseId);

    if (classStudents.length === 0) {
      alert("برای این کلاس زبان‌آموزی ثبت‌نام نشده است.");
      return;
    }

    const statusSelects = [
      ...studentsTable.querySelectorAll(".attendance-status"),
    ];

    if (statusSelects.length !== classStudents.length) {
      renderStudents();
      alert("اطلاعات کلاس تغییر کرده است. لطفاً دوباره بررسی کنید.");
      return;
    }

    const newRecords = [];

    for (const select of statusSelects) {
      if (!["حاضر", "غایب"].includes(select.value)) {
        alert("وضعیت حضور تمام زبان‌آموزان را مشخص کنید.");
        return;
      }

      const studentId = select.dataset.studentId;
      const fileNumber = select.dataset.fileNumber;

      const enrollment = classStudents.find((item) => {
        if (studentId) {
          return String(item.studentId) === String(studentId);
        }

        return String(item.fileNumber) === String(fileNumber);
      });

      if (!enrollment) {
        alert("اطلاعات یکی از زبان‌آموزان معتبر نیست.");
        return;
      }

      newRecords.push({
        id: `${courseId}-${date}-${enrollment.studentId || fileNumber}`,
        courseId,
        courseName: course.name,
        date,
        studentId: enrollment.studentId || null,
        fileNumber: enrollment.fileNumber,
        studentName: getStudentName(enrollment),
        status: select.value,
      });
    }

    if (newRecords.length !== classStudents.length) {
      alert("ثبت حضور و غیاب کامل نیست.");
      return;
    }

    // Remove only records belonging to these students in this session.
    // Unrelated records and other sessions remain untouched.
    const updatedRecords = attendanceRecords.filter((record) => {
      if (!isSameAttendanceSession(record, courseId, date)) {
        return true;
      }

      const belongsToCurrentClass = newRecords.some((newRecord) => {
        if (record.studentId) {
          return String(record.studentId) === String(newRecord.studentId);
        }

        return String(record.fileNumber) === String(newRecord.fileNumber);
      });

      return !belongsToCurrentClass;
    });

    updatedRecords.push(...newRecords);

    const previousRecords = attendanceRecords;
    attendanceRecords = updatedRecords;

    if (!saveAttendance()) {
      attendanceRecords = previousRecords;
      return;
    }

    renderStudents();
    renderHistory();

    alert("حضور و غیاب با موفقیت ثبت شد.");
  });
}

// -------------------------------------
// 11. Render Attendance History
// -------------------------------------

function renderHistory() {
  if (!historyTable) return;

  loadData();

  historyTable.innerHTML = "";

  const visibleRecords = attendanceRecords.filter((record) => {
    if (currentUser.role !== "teacher") return true;

    const course = courses.find(
      (item) => String(item.id) === String(record.courseId),
    );

    return course && isCourseAccessible(course);
  });

  const sortedRecords = [...visibleRecords].sort((a, b) =>
    String(b.date || "").localeCompare(String(a.date || "")),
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

      if (index !== 3) {
        cell.textContent = value || "-";
      } else {
        const badge = document.createElement("span");

        badge.className = "status";
        badge.textContent = value || "-";

        badge.style.background = value === "حاضر" ? "#e8f5e9" : "#ffebee";

        badge.style.color = value === "حاضر" ? "#2e7d32" : "#c62828";

        cell.appendChild(badge);
      }

      row.appendChild(cell);
    });

    historyTable.appendChild(row);
  });

  if (emptyAttendance) {
    emptyAttendance.style.display = visibleRecords.length ? "none" : "block";
  }

  if (attendanceCount) {
    attendanceCount.textContent = visibleRecords.length.toLocaleString("fa-IR");
  }

  if (presentCount) {
    presentCount.textContent = visibleRecords
      .filter((record) => record.status === "حاضر")
      .length.toLocaleString("fa-IR");
  }

  if (absentCount) {
    absentCount.textContent = visibleRecords
      .filter((record) => record.status === "غایب")
      .length.toLocaleString("fa-IR");
  }
}

// -------------------------------------
// 12. Event Listeners
// -------------------------------------

if (courseSelect) {
  courseSelect.addEventListener("change", renderStudents);
}

if (dateInput) {
  dateInput.addEventListener("change", renderStudents);
}

// -------------------------------------
// 13. Storage Synchronization
// -------------------------------------

window.addEventListener("storage", function (event) {
  if (
    ["courses", "enrollments", "students", "attendance", null].includes(
      event.key,
    )
  ) {
    loadCourses();
    renderStudents();
    renderHistory();
  }
});

// -------------------------------------
// 14. Initial Setup
// -------------------------------------

if (!canManageAttendance) {
  if (attendanceForm) {
    attendanceForm.style.display = "none";
  }

  alert("شما اجازه دسترسی به بخش حضور و غیاب را ندارید.");
} else {
  loadData();
  loadCourses();
  renderStudents();
  renderHistory();
}
