/* =====================================
   LINGUA - TEACHER PANEL
===================================== */

// -------------------------------------
// 1. Load Data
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

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("currentUser")) || {};
  } catch {
    return {};
  }
}

const currentUser = getCurrentUser();

let teachers = getStorageData("teachers");
let students = getStorageData("students");
let courses = getStorageData("courses");
let enrollments = getStorageData("enrollments");
let attendance = getStorageData("attendance");
let grades = getStorageData("grades");
let notifications = getStorageData("notifications");

// -------------------------------------
// 2. Helpers
// -------------------------------------

const $ = (selector) => document.querySelector(selector);
const byId = (id) => document.getElementById(id);

function saveData(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch (error) {
    console.error(error);
    alert("ذخیره اطلاعات انجام نشد.");
    return false;
  }
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };

    return entities[char];
  });
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("fa-IR");
}

function emptyRow(message, colspan) {
  return `
    <tr>
      <td colspan="${colspan}" style="text-align:center;padding:20px;">
        ${escapeHTML(message)}
      </td>
    </tr>
  `;
}

function todayISO() {
  const date = new Date();
  const offset = date.getTimezoneOffset();

  return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10);
}

function formatDate(value) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("fa-IR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

// -------------------------------------
// 3. Identify Teacher
// -------------------------------------

function findCurrentTeacher() {
  teachers = getStorageData("teachers");

  const teacherId = String(currentUser.teacherId || "");
  const username = String(currentUser.username || "");
  const teacherName = String(currentUser.teacherName || "");

  return (
    teachers.find((teacher) => {
      const identifiers = [
        teacher.id,
        teacher.teacherId,
        teacher.nationalId,
      ].map((value) => String(value ?? ""));

      return (
        (teacherId && identifiers.includes(teacherId)) ||
        (username && String(teacher.username || "") === username) ||
        (username && String(teacher.nationalId || "") === username) ||
        (teacherName && teacher.name === teacherName)
      );
    }) || null
  );
}

let currentTeacher = findCurrentTeacher();

const teacherIdentifier = String(
  currentTeacher?.id ??
    currentTeacher?.teacherId ??
    currentTeacher?.nationalId ??
    currentUser.teacherId ??
    "",
);

const teacherDisplayName =
  currentTeacher?.name ||
  currentUser.teacherName ||
  currentUser.username ||
  "استاد";

// -------------------------------------
// 4. Get Teacher Courses
// -------------------------------------

function getMyCourses() {
  courses = getStorageData("courses");

  return courses.filter((course) => {
    const sameId = String(course.teacherId ?? "") === teacherIdentifier;

    const sameName =
      String(course.teacher || "").trim() === teacherDisplayName.trim();

    return sameId || sameName;
  });
}

let myCourses = getMyCourses();

function getCourseById(courseId) {
  myCourses = getMyCourses();

  return myCourses.find((course) => String(course.id) === String(courseId));
}

// -------------------------------------
// 5. Get Course Students
// -------------------------------------

function getCourseStudents(courseId) {
  students = getStorageData("students");
  enrollments = getStorageData("enrollments");

  const courseEnrollments = enrollments.filter(
    (enrollment) => String(enrollment.courseId) === String(courseId),
  );

  const result = [];
  const addedIds = new Set();

  courseEnrollments.forEach((enrollment) => {
    const student = enrollment.studentId
      ? students.find(
          (item) => String(item.id) === String(enrollment.studentId),
        )
      : students.find(
          (item) => String(item.fileNumber) === String(enrollment.fileNumber),
        );

    if (!student) return;

    const uniqueId = String(student.id || student.fileNumber);

    if (addedIds.has(uniqueId)) return;

    addedIds.add(uniqueId);

    result.push({
      ...student,
      name: `${student.firstName || ""} ${student.lastName || ""}`.trim(),
      phone: student.phone || "-",
      level: student.level || "-",
    });
  });

  return result;
}

// -------------------------------------
// 6. Teacher Information
// -------------------------------------

function showTeacherInfo() {
  ["welcomeTeacherName", "sidebarTeacherName", "profileTeacherName"].forEach(
    (id) => {
      const element = byId(id);
      if (element) element.textContent = teacherDisplayName;
    },
  );

  const fields = {
    profileTeacherPhone: currentTeacher?.phone || "-",
    profileTeacherDegree: currentTeacher?.degree || "-",
    profileTeacherSpecialty: currentTeacher?.specialty || "-",
    profileTeacherExperience: currentTeacher?.experience
      ? `${currentTeacher.experience} سال`
      : "-",
  };

  Object.entries(fields).forEach(([id, value]) => {
    const element = byId(id);
    if (element) element.textContent = value;
  });

  const avatar = $(".teacher-avatar");

  if (avatar) {
    const words = teacherDisplayName.trim().split(/\s+/);

    avatar.textContent =
      words.length > 1
        ? words[0][0] + words[1][0]
        : words[0]?.slice(0, 2) || "T";
  }

  const dateElement = byId("teacherDate");

  if (dateElement) {
    dateElement.textContent = new Intl.DateTimeFormat("fa-IR", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date());
  }
}

// -------------------------------------
// 7. Teacher Statistics
// -------------------------------------

function showTeacherStats() {
  myCourses = getMyCourses();
  attendance = getStorageData("attendance");

  const studentNumbers = new Set();

  myCourses.forEach((course) => {
    getCourseStudents(course.id).forEach((student) => {
      studentNumbers.add(String(student.id || student.fileNumber));
    });
  });

  const sessionKeys = new Set(
    attendance
      .filter((record) =>
        myCourses.some(
          (course) => String(course.id) === String(record.courseId),
        ),
      )
      .map((record) => `${record.courseId}-${record.date}`),
  );

  if (byId("teacherClassCount")) {
    byId("teacherClassCount").textContent = formatNumber(myCourses.length);
  }

  if (byId("teacherStudentCount")) {
    byId("teacherStudentCount").textContent = formatNumber(studentNumbers.size);
  }

  if (byId("teacherSessionCount")) {
    byId("teacherSessionCount").textContent = formatNumber(sessionKeys.size);
  }
}

// -------------------------------------
// 8. Render Classes
// -------------------------------------

function renderTeacherClasses() {
  myCourses = getMyCourses();

  const table = byId("teacherClassesTable");
  if (!table) return;

  table.innerHTML = "";

  if (!myCourses.length) {
    table.innerHTML = emptyRow("کلاسی برای شما ثبت نشده است.", 5);
    return;
  }

  myCourses.forEach((course) => {
    const studentCount = getCourseStudents(course.id).length;

    const row = document.createElement("tr");

    const values = [
      course.name || "-",
      course.level || "-",
      course.day || "-",
      `${course.startTime || "-"} تا ${course.endTime || "-"}`,
      `${studentCount} از ${course.capacity || 0}`,
    ];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    table.appendChild(row);
  });
}

// -------------------------------------
// 9. Weekly Schedule
// -------------------------------------

function renderTeacherSchedule() {
  myCourses = getMyCourses();

  const table = byId("teacherScheduleTable");
  if (!table) return;

  table.innerHTML = "";

  const days = [
    "شنبه",
    "یکشنبه",
    "دوشنبه",
    "سه‌شنبه",
    "چهارشنبه",
    "پنجشنبه",
    "جمعه",
  ];

  const sorted = [...myCourses].sort((a, b) => {
    const dayA = days.indexOf(a.day);
    const dayB = days.indexOf(b.day);

    if (dayA !== dayB) return dayA - dayB;

    return String(a.startTime || "").localeCompare(String(b.startTime || ""));
  });

  if (!sorted.length) {
    table.innerHTML = emptyRow("برنامه هفتگی خالی است.", 5);
    return;
  }

  sorted.forEach((course) => {
    const row = document.createElement("tr");

    const values = [
      course.day || "-",
      course.name || "-",
      course.startTime || "-",
      course.endTime || "-",
      course.room || "-",
    ];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    table.appendChild(row);
  });
}

// -------------------------------------
// 10. Teacher Students
// -------------------------------------

function renderTeacherStudents() {
  myCourses = getMyCourses();

  const table = byId("teacherStudentsTable");
  if (!table) return;

  table.innerHTML = "";

  const allStudents = [];

  myCourses.forEach((course) => {
    getCourseStudents(course.id).forEach((student) => {
      allStudents.push({
        ...student,
        courseName: course.name,
      });
    });
  });

  if (!allStudents.length) {
    table.innerHTML = emptyRow("زبان‌آموزی وجود ندارد.", 5);
    return;
  }

  allStudents.forEach((student) => {
    const row = document.createElement("tr");

    const values = [
      student.fileNumber,
      student.name,
      student.courseName,
      student.level,
      student.phone,
    ];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    table.appendChild(row);
  });
}

// -------------------------------------
// 11. Attendance Courses
// -------------------------------------

function loadAttendanceCourses() {
  myCourses = getMyCourses();

  const select = byId("attendanceClass");
  if (!select) return;

  select.innerHTML = '<option value="">انتخاب کلاس</option>';

  myCourses.forEach((course) => {
    const option = document.createElement("option");
    option.value = course.id;
    option.textContent = course.name;
    select.appendChild(option);
  });
}

// -------------------------------------
// 12. Render Attendance Students
// -------------------------------------

function renderAttendanceStudents() {
  const courseId = byId("attendanceClass")?.value;
  const date = byId("attendanceDate")?.value;
  const container = byId("teacherAttendanceStudents");

  if (!container) return;

  container.innerHTML = "";

  if (!courseId) {
    container.textContent = "ابتدا کلاس را انتخاب کنید.";
    return;
  }

  const courseStudents = getCourseStudents(courseId);

  if (!courseStudents.length) {
    container.textContent = "زبان‌آموزی در این کلاس ثبت نشده است.";
    return;
  }

  attendance = getStorageData("attendance");

  courseStudents.forEach((student) => {
    const record = attendance.find((item) => {
      const sameCourse = String(item.courseId) === String(courseId);

      const sameStudent = item.studentId
        ? String(item.studentId) === String(student.id)
        : String(item.fileNumber) === String(student.fileNumber);

      return sameCourse && sameStudent && item.date === date;
    });

    const status = record?.status || "حاضر";

    const item = document.createElement("div");
    item.className = "teacher-attendance-row";

    const info = document.createElement("div");

    const name = document.createElement("strong");
    name.textContent = student.name;

    const fileNumber = document.createElement("small");
    fileNumber.textContent = `شماره پرونده: ${student.fileNumber}`;

    info.append(name, fileNumber);

    const select = document.createElement("select");
    select.className = "attendance-status";
    select.dataset.fileNumber = student.fileNumber;
    select.dataset.studentId = student.id;

    ["حاضر", "غایب"].forEach((value) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      option.selected = value === status;
      select.appendChild(option);
    });

    item.append(info, select);
    container.appendChild(item);
  });
}

// -------------------------------------
// 12.5 Attendance History
// -------------------------------------

function loadAttendanceHistoryCourses() {
  myCourses = getMyCourses();

  const select = byId("attendanceHistoryClass");
  if (!select) return;

  select.innerHTML = '<option value="">انتخاب کلاس</option>';

  myCourses.forEach((course) => {
    const option = document.createElement("option");
    option.value = course.id;
    option.textContent = course.name;
    select.appendChild(option);
  });
}

function renderAttendanceHistory() {
  const courseId = byId("attendanceHistoryClass")?.value;
  const table = byId("teacherAttendanceHistoryTable");

  if (!table) return;

  table.innerHTML = "";

  if (!courseId) {
    table.innerHTML = emptyRow("ابتدا کلاس را انتخاب کنید.", 4);
    return;
  }

  attendance = getStorageData("attendance");

  const records = attendance
    .filter((record) => String(record.courseId) === String(courseId))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));

  if (!records.length) {
    table.innerHTML = emptyRow("هنوز حضور و غیابی ثبت نشده است.", 4);
    return;
  }

  records.forEach((record) => {
    const row = document.createElement("tr");

    const values = [
      formatDate(record.date),
      record.studentName || "-",
      record.fileNumber || "-",
      record.status || "-",
    ];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    table.appendChild(row);
  });
}

// -------------------------------------
// 13. Save Attendance
// -------------------------------------

function saveAttendance(event) {
  event.preventDefault();

  const courseId = byId("attendanceClass")?.value;
  const date = byId("attendanceDate")?.value;

  if (!courseId || !date) {
    alert("لطفاً کلاس و تاریخ را انتخاب کنید.");
    return;
  }

  const course = getCourseById(courseId);

  if (!course) {
    alert("کلاس معتبر نیست.");
    return;
  }

  const courseStudents = getCourseStudents(courseId);

  const statusElements = document.querySelectorAll(".attendance-status");

  if (!courseStudents.length || !statusElements.length) {
    alert("زبان‌آموزی برای ثبت حضور و غیاب وجود ندارد.");
    return;
  }

  attendance = getStorageData("attendance");

  courseStudents.forEach((student) => {
    const select = Array.from(statusElements).find(
      (element) => String(element.dataset.studentId) === String(student.id),
    );

    if (!select) return;

    const index = attendance.findIndex((record) => {
      const sameCourse = String(record.courseId) === String(courseId);

      const sameStudent = record.studentId
        ? String(record.studentId) === String(student.id)
        : String(record.fileNumber) === String(student.fileNumber);

      return sameCourse && sameStudent && record.date === date;
    });

    const record = {
      id:
        index >= 0
          ? attendance[index].id
          : Date.now() + Math.floor(Math.random() * 100000),

      courseId: course.id,
      courseName: course.name,
      date,
      studentId: student.id,
      fileNumber: student.fileNumber,
      studentName: student.name,
      status: select.value,
    };

    if (index >= 0) {
      attendance[index] = record;
    } else {
      attendance.push(record);
    }
  });

  if (!saveData("attendance", attendance)) return;

  showTeacherStats();

  alert("حضور و غیاب با موفقیت ثبت شد.");
}

// -------------------------------------
// 14. Grade Courses
// -------------------------------------

function loadGradeCourses() {
  myCourses = getMyCourses();

  const select = byId("gradeClass");
  if (!select) return;

  select.innerHTML = '<option value="">انتخاب کلاس</option>';

  myCourses.forEach((course) => {
    const option = document.createElement("option");
    option.value = course.id;
    option.textContent = course.name;
    select.appendChild(option);
  });
}

// -------------------------------------
// 15. Grade Form Helpers
// -------------------------------------

function clearGradeForm() {
  [
    "gradeQuiz",
    "gradeMidterm",
    "gradeFinal",
    "gradeActivity",
    "gradeNotes",
  ].forEach((id) => {
    if (byId(id)) byId(id).value = "";
  });

  if (byId("gradeAveragePreview")) {
    byId("gradeAveragePreview").textContent = "۰";
  }
}

function loadGradeStudents() {
  const courseId = byId("gradeClass")?.value;
  const select = byId("gradeStudent");

  if (!select) return;

  select.innerHTML = '<option value="">انتخاب زبان‌آموز</option>';

  clearGradeForm();

  if (!courseId) return;

  getCourseStudents(courseId).forEach((student) => {
    const option = document.createElement("option");
    option.value = student.fileNumber;
    option.textContent = student.name;
    option.dataset.studentId = student.id;

    select.appendChild(option);
  });
}

// -------------------------------------
// 16. Load Existing Grade
// -------------------------------------

function loadExistingGrade() {
  const courseId = byId("gradeClass")?.value;
  const fileNumber = byId("gradeStudent")?.value;

  if (!courseId || !fileNumber) {
    clearGradeForm();
    return;
  }

  const selectedStudent = getCourseStudents(courseId).find(
    (student) => String(student.fileNumber) === String(fileNumber),
  );

  if (!selectedStudent) {
    clearGradeForm();
    return;
  }

  grades = getStorageData("grades");

  const existingGrade = grades.find((grade) => {
    const sameCourse = String(grade.courseId) === String(courseId);

    const sameStudent = grade.studentId
      ? String(grade.studentId) === String(selectedStudent.id)
      : String(grade.fileNumber ?? grade.studentFileNumber) ===
        String(fileNumber);

    return sameCourse && sameStudent;
  });

  if (!existingGrade) {
    clearGradeForm();
    return;
  }

  if (existingGrade.approved === true) {
    clearGradeForm();

    alert("این نمره قبلاً توسط مدیر تأیید شده و امکان ویرایش آن وجود ندارد.");

    return;
  }

  byId("gradeQuiz").value = existingGrade.quiz ?? "";
  byId("gradeMidterm").value = existingGrade.midterm ?? "";
  byId("gradeFinal").value = existingGrade.final ?? "";
  byId("gradeActivity").value = existingGrade.activity ?? "";

  if (byId("gradeNotes")) {
    byId("gradeNotes").value = existingGrade.notes || "";
  }

  calculateGradeAverage();
}

// -------------------------------------
// 17. Calculate Average
// -------------------------------------

function calculateGradeAverage() {
  const quiz = Number(byId("gradeQuiz")?.value || 0);
  const midterm = Number(byId("gradeMidterm")?.value || 0);
  const finalExam = Number(byId("gradeFinal")?.value || 0);
  const activity = Number(byId("gradeActivity")?.value || 0);

  const average =
    quiz * 0.15 + midterm * 0.25 + finalExam * 0.4 + activity * 0.2;

  const preview = byId("gradeAveragePreview");

  if (preview) {
    preview.textContent = average.toFixed(2);
  }

  return Number(average.toFixed(2));
}

// -------------------------------------
// 18. Save Grade
// -------------------------------------

function saveGrade(event) {
  event.preventDefault();

  const courseId = byId("gradeClass")?.value;
  const fileNumber = byId("gradeStudent")?.value;

  if (!courseId || !fileNumber) {
    alert("لطفاً کلاس و زبان‌آموز را انتخاب کنید.");
    return;
  }

  const course = getCourseById(courseId);

  const selectedStudent = getCourseStudents(courseId).find(
    (student) => String(student.fileNumber) === String(fileNumber),
  );

  if (!course || !selectedStudent) {
    alert("اطلاعات کلاس یا زبان‌آموز معتبر نیست.");
    return;
  }

  const fieldIds = ["gradeQuiz", "gradeMidterm", "gradeFinal", "gradeActivity"];

  const values = fieldIds.map((id) => {
    const element = byId(id);

    if (!element || element.value.trim() === "") {
      return NaN;
    }

    return Number(element.value);
  });

  if (
    values.some((value) => !Number.isFinite(value) || value < 0 || value > 100)
  ) {
    alert("لطفاً تمام نمرات را با عددی بین ۰ تا ۱۰۰ وارد کنید.");
    return;
  }

  const [quiz, midterm, finalExam, activity] = values;

  const average = Number(
    (quiz * 0.15 + midterm * 0.25 + finalExam * 0.4 + activity * 0.2).toFixed(
      2,
    ),
  );

  const notes = byId("gradeNotes")?.value.trim() || "";

  grades = getStorageData("grades");

  const existingIndex = grades.findIndex((grade) => {
    const sameCourse = String(grade.courseId) === String(courseId);

    const sameStudent = grade.studentId
      ? String(grade.studentId) === String(selectedStudent.id)
      : String(grade.fileNumber ?? grade.studentFileNumber) ===
        String(fileNumber);

    return sameCourse && sameStudent;
  });

  if (existingIndex !== -1 && grades[existingIndex].approved === true) {
    alert("این نمره قبلاً تأیید شده و امکان تغییر آن وجود ندارد.");
    return;
  }

  const oldGrade = existingIndex >= 0 ? grades[existingIndex] : null;

  const record = {
    id: oldGrade?.id ?? Date.now(),

    courseId: course.id,

    studentId: selectedStudent.id,
    fileNumber: selectedStudent.fileNumber,
    studentFileNumber: selectedStudent.fileNumber,

    courseName: course.name,
    studentName: selectedStudent.name,

    quiz,
    midterm,
    final: finalExam,
    activity,

    average,
    finalAverage: average,

    notes,

    approved: false,
    status: "در انتظار تأیید",

    createdAt: oldGrade?.createdAt || new Date().toISOString(),

    updatedAt: new Date().toISOString(),
  };

  if (existingIndex >= 0) {
    grades[existingIndex] = record;
  } else {
    grades.push(record);
  }

  if (!saveData("grades", grades)) return;

  alert("نمرات با موفقیت ثبت و برای بررسی مدیر ارسال شدند.");

  byId("teacherGradeForm")?.reset();

  loadGradeStudents();
}

// -------------------------------------
// 19. Notifications
// -------------------------------------

function renderTeacherNotifications() {
  notifications = getStorageData("notifications");

  const container = byId("teacherNotifications");
  if (!container) return;

  container.innerHTML = "";

  const filtered = notifications.filter((item) => {
    const audience = item.audience || item.target;

    const isTeacher =
      audience === "all" || audience === "teacher" || audience === "اساتید";

    const isPublished =
      item.status === "منتشرشده" || item.status === "published";

    return isTeacher && isPublished;
  });

  if (!filtered.length) {
    container.textContent = "اطلاعیه‌ای برای نمایش وجود ندارد.";
    return;
  }

  filtered.forEach((notification) => {
    const item = document.createElement("div");
    item.className = "teacher-notice";

    const title = document.createElement("strong");
    title.textContent = notification.title || "اعلان";

    const message = document.createElement("p");
    message.textContent = notification.message || "";

    const date = document.createElement("small");

    const notificationDate = notification.date || notification.createdAt || "";

    date.textContent = notificationDate
      ? formatDate(String(notificationDate).slice(0, 10))
      : "";

    item.append(title, message, date);
    container.appendChild(item);
  });
}

// -------------------------------------
// 20. Sidebar Navigation
// -------------------------------------

function setupTeacherNavigation() {
  const links = document.querySelectorAll(".teacher-nav a");

  const sections = document.querySelectorAll(".teacher-main > section[id]");

  function showSection(targetId) {
    sections.forEach((section) => {
      section.style.display = section.id === targetId ? "block" : "none";
    });

    links.forEach((link) => {
      link.classList.toggle(
        "active",
        link.getAttribute("href") === `#${targetId}`,
      );
    });
  }

  links.forEach((link) => {
    link.addEventListener("click", function (event) {
      const href = this.getAttribute("href");

      if (!href || !href.startsWith("#")) return;

      event.preventDefault();

      const targetId = href.slice(1);

      if (byId(targetId)) {
        showSection(targetId);
        history.replaceState(null, "", href);
      }
    });
  });

  const initialId = location.hash.slice(1);

  if (initialId && byId(initialId)) {
    showSection(initialId);
  } else {
    showSection("overview");
  }
}

// -------------------------------------
// 21. Logout
// -------------------------------------

function setupTeacherLogout() {
  byId("teacherLogout")?.addEventListener("click", function () {
    if (!confirm("آیا از خروج از حساب خود مطمئن هستید؟")) {
      return;
    }

    localStorage.removeItem("currentUser");
    window.location.href = "login.html";
  });
}

// -------------------------------------
// 22. Event Listeners
// -------------------------------------

function setupTeacherEvents() {
  byId("attendanceClass")?.addEventListener("change", renderAttendanceStudents);

  byId("attendanceDate")?.addEventListener("change", renderAttendanceStudents);

  byId("teacherAttendanceForm")?.addEventListener("submit", saveAttendance);

  byId("gradeClass")?.addEventListener("change", loadGradeStudents);

  byId("gradeStudent")?.addEventListener("change", loadExistingGrade);

  byId("teacherGradeForm")?.addEventListener("submit", saveGrade);
  byId("attendanceHistoryClass")?.addEventListener(
    "change",
    renderAttendanceHistory,
  );

  ["gradeQuiz", "gradeMidterm", "gradeFinal", "gradeActivity"].forEach((id) => {
    byId(id)?.addEventListener("input", calculateGradeAverage);
  });
}

// -------------------------------------
// 23. Initialize
// -------------------------------------

function initTeacherPanel() {
  showTeacherInfo();

  if (byId("attendanceDate") && !byId("attendanceDate").value) {
    byId("attendanceDate").value = todayISO();
  }

  showTeacherStats();

  renderTeacherClasses();
  renderTeacherSchedule();
  renderTeacherStudents();

  loadAttendanceCourses();
  loadGradeCourses();
  loadAttendanceHistoryCourses();
  renderAttendanceHistory();

  renderTeacherNotifications();

  setupTeacherEvents();
  setupTeacherNavigation();
  setupTeacherLogout();
}

// -------------------------------------
// 24. Start
// -------------------------------------

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initTeacherPanel);
} else {
  initTeacherPanel();
}
