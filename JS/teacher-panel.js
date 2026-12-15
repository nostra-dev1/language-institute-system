/* =====================================
   LINGUA - TEACHER PANEL
===================================== */

// -------------------------------------
// Load Data
// -------------------------------------

const currentUser = JSON.parse(localStorage.getItem("currentUser")) || {};

const teachers = JSON.parse(localStorage.getItem("teachers")) || [];
const students = JSON.parse(localStorage.getItem("students")) || [];
const courses = JSON.parse(localStorage.getItem("courses")) || [];
const enrollments = JSON.parse(localStorage.getItem("enrollments")) || [];

let attendance = JSON.parse(localStorage.getItem("attendance")) || [];
let grades = JSON.parse(localStorage.getItem("grades")) || [];

const notifications = JSON.parse(localStorage.getItem("notifications")) || [];

const $ = (id) => document.getElementById(id);

const toPersianNumber = (value) => Number(value || 0).toLocaleString("fa-IR");

const saveData = (key, data) => {
  localStorage.setItem(key, JSON.stringify(data));
};

function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[char],
  );
}

function emptyRow(columns, message) {
  return `
    <tr>
      <td colspan="${columns}" class="empty-message">
        ${message}
      </td>
    </tr>
  `;
}

// -------------------------------------
// Find Current Teacher
// -------------------------------------

const username = String(currentUser.username || "").trim();

const teacher = teachers.find((item) =>
  [item.id, item.teacherId, item.nationalId, item.phone, item.name].some(
    (value) => String(value || "").trim() === username,
  ),
);

const myCourses = teacher
  ? courses.filter(
      (course) =>
        String(course.teacherId) === String(teacher.id) ||
        String(course.teacher || "").trim() ===
          String(teacher.name || "").trim(),
    )
  : [];

const myCourseIds = myCourses.map((course) => String(course.id));

// -------------------------------------
// Get Students of a Course
// -------------------------------------

function getCourseStudents(courseId) {
  const courseEnrollments = enrollments.filter(
    (item) => String(item.courseId) === String(courseId),
  );

  return courseEnrollments.map((enrollment) => {
    const student = students.find(
      (item) => String(item.fileNumber) === String(enrollment.fileNumber),
    );

    return {
      fileNumber: enrollment.fileNumber,
      name: student
        ? `${student.firstName || ""} ${student.lastName || ""}`.trim()
        : enrollment.studentName || "-",
    };
  });
}

// -------------------------------------
// Date
// -------------------------------------

if ($("teacherDate")) {
  $("teacherDate").textContent = new Intl.DateTimeFormat("fa-IR", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date());
}

// -------------------------------------
// Teacher Profile
// -------------------------------------

function showTeacherInfo() {
  if (!teacher) {
    if ($("welcomeTeacherName")) {
      $("welcomeTeacherName").textContent = "حساب استاد پیدا نشد";
    }

    if ($("sidebarTeacherName")) {
      $("sidebarTeacherName").textContent = "استاد";
    }

    return false;
  }

  const name = teacher.name || "-";

  if ($("sidebarTeacherName")) {
    $("sidebarTeacherName").textContent = name;
  }

  if ($("welcomeTeacherName")) {
    $("welcomeTeacherName").textContent = name;
  }

  if ($("profileTeacherName")) {
    $("profileTeacherName").textContent = name;
  }

  if ($("profileTeacherPhone")) {
    $("profileTeacherPhone").textContent = teacher.phone || "-";
  }

  if ($("profileTeacherDegree")) {
    $("profileTeacherDegree").textContent = teacher.degree || "-";
  }

  if ($("profileTeacherSpecialty")) {
    $("profileTeacherSpecialty").textContent = teacher.specialty || "-";
  }

  if ($("profileTeacherExperience")) {
    $("profileTeacherExperience").textContent = teacher.experience || "-";
  }

  return true;
}

// -------------------------------------
// Teacher Statistics
// -------------------------------------

function showTeacherStats() {
  if ($("teacherClassCount")) {
    $("teacherClassCount").textContent = toPersianNumber(myCourses.length);
  }

  const myStudents = new Set();

  myCourseIds.forEach((courseId) => {
    getCourseStudents(courseId).forEach((student) => {
      myStudents.add(String(student.fileNumber));
    });
  });

  if ($("teacherStudentCount")) {
    $("teacherStudentCount").textContent = toPersianNumber(myStudents.size);
  }

  attendance = JSON.parse(localStorage.getItem("attendance")) || [];

  const sessions = new Set(
    attendance
      .filter((record) => myCourseIds.includes(String(record.courseId)))
      .map((record) => `${record.courseId}-${record.date}`),
  );

  if ($("teacherSessionCount")) {
    $("teacherSessionCount").textContent = toPersianNumber(sessions.size);
  }
}

// -------------------------------------
// Teacher Classes
// -------------------------------------

function showTeacherClasses() {
  const table = $("teacherClassesTable");

  if (!table) return;

  table.innerHTML = "";

  if (!myCourses.length) {
    table.innerHTML = emptyRow(5, "کلاسی برای شما ثبت نشده است.");
    return;
  }

  myCourses.forEach((course) => {
    const studentCount = getCourseStudents(course.id).length;

    table.innerHTML += `
      <tr>
        <td>${escapeHTML(course.name)}</td>
        <td>${escapeHTML(course.level || "-")}</td>
        <td>${toPersianNumber(studentCount)}</td>
        <td>${escapeHTML(course.day || "-")}</td>
        <td>
          ${escapeHTML(course.startTime || "-")}
          تا
          ${escapeHTML(course.endTime || "-")}
        </td>
      </tr>
    `;
  });
}

// -------------------------------------
// Teacher Schedule
// -------------------------------------

function showTeacherSchedule() {
  const table = $("teacherScheduleTable");

  if (!table) return;

  table.innerHTML = "";

  if (!myCourses.length) {
    table.innerHTML = emptyRow(5, "برنامه کلاسی ثبت نشده است.");
    return;
  }

  myCourses.forEach((course) => {
    table.innerHTML += `
      <tr>
        <td>${escapeHTML(course.day || "-")}</td>
        <td>${escapeHTML(course.name || "-")}</td>
        <td>${escapeHTML(course.startTime || "-")}</td>
        <td>${escapeHTML(course.endTime || "-")}</td>
        <td>${escapeHTML(course.room || "-")}</td>
      </tr>
    `;
  });
}

// -------------------------------------
// Teacher Students
// -------------------------------------

function showTeacherStudents() {
  const table = $("teacherStudentsTable");

  if (!table) return;

  table.innerHTML = "";

  const allStudents = [];

  myCourseIds.forEach((courseId) => {
    const course = myCourses.find(
      (item) => String(item.id) === String(courseId),
    );

    getCourseStudents(courseId).forEach((student) => {
      allStudents.push({
        ...student,
        courseName: course?.name || "-",
      });
    });
  });

  if (!allStudents.length) {
    table.innerHTML = emptyRow(3, "زبان‌آموزی ثبت نشده است.");
    return;
  }

  allStudents.forEach((student) => {
    table.innerHTML += `
      <tr>
        <td>${escapeHTML(student.name)}</td>
        <td>${escapeHTML(student.fileNumber || "-")}</td>
        <td>${escapeHTML(student.courseName)}</td>
      </tr>
    `;
  });
}

// -------------------------------------
// Attendance Class Selection
// -------------------------------------

const attendanceClass = $("attendanceClass");

if (attendanceClass) {
  attendanceClass.innerHTML = '<option value="">انتخاب کلاس</option>';

  myCourses.forEach((course) => {
    attendanceClass.innerHTML += `
      <option value="${course.id}">
        ${escapeHTML(course.name)}
      </option>
    `;
  });
}

// -------------------------------------
// Attendance Students
// -------------------------------------

function renderAttendanceStudents() {
  const courseId = attendanceClass?.value;
  const date = $("attendanceDate")?.value;
  const container = $("teacherAttendanceStudents");

  if (!container) return;

  if (!courseId || !date) {
    container.innerHTML = "";
    return;
  }

  attendance = JSON.parse(localStorage.getItem("attendance")) || [];

  const courseStudents = getCourseStudents(courseId);

  if (!courseStudents.length) {
    container.innerHTML =
      '<p class="teacher-empty">زبان‌آموزی در این کلاس ثبت‌نام نکرده است.</p>';
    return;
  }

  container.innerHTML = courseStudents
    .map((student) => {
      const previousRecord = attendance.find(
        (record) =>
          String(record.courseId) === String(courseId) &&
          String(record.date) === String(date) &&
          String(record.fileNumber) === String(student.fileNumber),
      );

      return `
      <div class="teacher-attendance-row">
        <span>
          ${escapeHTML(student.name)}
          (${escapeHTML(student.fileNumber)})
        </span>

        <select
          class="attendance-status"
          data-file="${escapeHTML(student.fileNumber)}"
        >
          <option value="حاضر"
            ${previousRecord?.status === "حاضر" ? "selected" : ""}>
            حاضر
          </option>

          <option value="غایب"
            ${previousRecord?.status === "غایب" ? "selected" : ""}>
            غایب
          </option>

          <option value="تأخیر"
            ${previousRecord?.status === "تأخیر" ? "selected" : ""}>
            تأخیر
          </option>
        </select>
      </div>
    `;
    })
    .join("");
}

if (attendanceClass) {
  attendanceClass.addEventListener("change", renderAttendanceStudents);
}

if ($("attendanceDate")) {
  $("attendanceDate").addEventListener("change", renderAttendanceStudents);
}

// -------------------------------------
// Save Attendance
// -------------------------------------

if ($("teacherAttendanceForm")) {
  $("teacherAttendanceForm").addEventListener("submit", function (event) {
    event.preventDefault();

    const courseId = attendanceClass?.value;
    const date = $("attendanceDate")?.value;

    if (!courseId || !date) {
      alert("کلاس و تاریخ جلسه را انتخاب کن.");
      return;
    }

    const course = myCourses.find(
      (item) => String(item.id) === String(courseId),
    );

    if (!course) {
      alert("کلاس معتبر نیست.");
      return;
    }

    const statusInputs = document.querySelectorAll(".attendance-status");
    const classStudents = getCourseStudents(courseId);

    if (!classStudents.length || !statusInputs.length) {
      alert("ابتدا یک کلاس دارای زبان‌آموز انتخاب کن.");
      return;
    }

    if (statusInputs.length !== classStudents.length) {
      alert("اطلاعات حضور و غیاب کامل نیست. دوباره کلاس را انتخاب کن.");
      return;
    }

    attendance = JSON.parse(localStorage.getItem("attendance")) || [];

    const newRecords = Array.from(statusInputs).map((input) => {
      const fileNumber = input.dataset.file;

      const student = classStudents.find(
        (item) => String(item.fileNumber) === String(fileNumber),
      );

      if (!student) return null;

      return {
        id: `${courseId}-${date}-${fileNumber}`,
        courseId,
        courseName: course.name,
        date,
        fileNumber,
        studentName: student.name,
        status: input.value,
      };
    });

    if (newRecords.some((record) => !record)) {
      alert("ثبت حضور و غیاب کامل نیست. دوباره بررسی کن.");
      return;
    }

    // حذف سوابق قبلی همین کلاس و تاریخ
    attendance = attendance.filter(
      (record) =>
        String(record.courseId) !== String(courseId) ||
        String(record.date) !== String(date),
    );

    // ثبت رکوردهای جدید
    attendance.push(...newRecords);

    saveData("attendance", attendance);

    alert("حضور و غیاب با موفقیت ثبت شد.");

    showTeacherStats();

    this.reset();

    if ($("teacherAttendanceStudents")) {
      $("teacherAttendanceStudents").innerHTML = "";
    }
  });
}

// -------------------------------------
// Grade Class Selection
// -------------------------------------

const gradeClass = $("gradeClass");
const gradeStudent = $("gradeStudent");

if (gradeClass) {
  gradeClass.innerHTML = '<option value="">انتخاب کلاس</option>';

  myCourses.forEach((course) => {
    gradeClass.innerHTML += `
      <option value="${course.id}">
        ${escapeHTML(course.name)}
      </option>
    `;
  });
}

// -------------------------------------
// Grade Student Selection
// -------------------------------------

function loadGradeStudents() {
  if (!gradeClass || !gradeStudent) return;

  const courseId = gradeClass.value;

  gradeStudent.innerHTML = '<option value="">انتخاب زبان‌آموز</option>';

  if (!courseId) return;

  getCourseStudents(courseId).forEach((student) => {
    gradeStudent.innerHTML += `
      <option value="${escapeHTML(student.fileNumber)}">
        ${escapeHTML(student.name)}
      </option>
    `;
  });
}

if (gradeClass) {
  gradeClass.addEventListener("change", loadGradeStudents);
}

// -------------------------------------
// Grade Average Preview
// -------------------------------------

function calculateGradeAverage() {
  const quiz = Number($("gradeQuiz")?.value || 0);
  const midterm = Number($("gradeMidterm")?.value || 0);
  const finalExam = Number($("gradeFinal")?.value || 0);
  const activity = Number($("gradeActivity")?.value || 0);

  const average =
    quiz * 0.15 + midterm * 0.25 + finalExam * 0.4 + activity * 0.2;

  const preview = $("gradeAveragePreview") || $("gradeAverage");

  if (preview) {
    preview.textContent = average.toFixed(1);
  }

  return average;
}

["gradeQuiz", "gradeMidterm", "gradeFinal", "gradeActivity"].forEach((id) => {
  if ($(id)) {
    $(id).addEventListener("input", calculateGradeAverage);
  }
});

// -------------------------------------
// Save Grade
// -------------------------------------

if ($("teacherGradeForm")) {
  $("teacherGradeForm").addEventListener("submit", function (event) {
    event.preventDefault();

    const courseId = gradeClass?.value;
    const fileNumber = gradeStudent?.value;

    if (!courseId || !fileNumber) {
      alert("کلاس و زبان‌آموز را انتخاب کن.");
      return;
    }

    const course = myCourses.find(
      (item) => String(item.id) === String(courseId),
    );

    const student = getCourseStudents(courseId).find(
      (item) => String(item.fileNumber) === String(fileNumber),
    );

    if (!course || !student) {
      alert("اطلاعات کلاس یا زبان‌آموز معتبر نیست.");
      return;
    }

    const inputs = [
      $("gradeQuiz"),
      $("gradeMidterm"),
      $("gradeFinal"),
      $("gradeActivity"),
    ];

    if (inputs.some((input) => !input || input.value.trim() === "")) {
      alert("لطفاً تمام نمرات را وارد کن.");
      return;
    }

    const quiz = Number($("gradeQuiz").value);
    const midterm = Number($("gradeMidterm").value);
    const finalExam = Number($("gradeFinal").value);
    const activity = Number($("gradeActivity").value);

    const values = [quiz, midterm, finalExam, activity];

    if (
      values.some(
        (value) => !Number.isFinite(value) || value < 0 || value > 100,
      )
    ) {
      alert("نمرات باید بین صفر تا صد باشند.");
      return;
    }

    const average = calculateGradeAverage();

    // بارگذاری آخرین اطلاعات ذخیره‌شده
    grades = JSON.parse(localStorage.getItem("grades")) || [];

    const existingIndex = grades.findIndex(
      (item) =>
        String(item.courseId) === String(courseId) &&
        String(item.fileNumber || item.studentFileNumber) ===
          String(fileNumber),
    );

    const existingGrade = existingIndex >= 0 ? grades[existingIndex] : null;

    const grade = {
      id: existingGrade?.id || Date.now(),
      courseId,
      courseName: course.name,
      studentFileNumber: fileNumber,
      fileNumber,
      studentName: student.name,
      quiz,
      midterm,
      final: finalExam,
      activity,
      average,
      finalAverage: average,
      notes: $("gradeNotes")?.value.trim() || "",
      approved: false,
      status: "در انتظار تأیید",
      updatedAt: new Date().toISOString(),
    };

    if (existingIndex >= 0) {
      grades[existingIndex] = grade;
    } else {
      grades.push(grade);
    }

    saveData("grades", grades);

    alert("نمره با موفقیت ثبت شد و در انتظار تأیید مدیر آموزشی است.");

    this.reset();

    if ($("gradeAveragePreview")) {
      $("gradeAveragePreview").textContent = "0";
    }

    if ($("gradeAverage")) {
      $("gradeAverage").textContent = "0";
    }

    loadGradeStudents();
  });
}

// -------------------------------------
// Teacher Notifications
// -------------------------------------

function showTeacherNotifications() {
  const container = $("teacherNotifications");

  if (!container) return;

  const records = notifications.filter(
    (item) => item.audience === "all" || item.audience === "teacher",
  );

  container.innerHTML = "";

  if (!records.length) {
    container.innerHTML = '<p class="empty-message">اطلاعیه‌ای وجود ندارد.</p>';
    return;
  }

  records
    .slice()
    .reverse()
    .forEach((item) => {
      container.innerHTML += `
      <article class="teacher-notification">
        <h3>${escapeHTML(item.title || "اطلاعیه")}</h3>
        <p>${escapeHTML(item.message || "")}</p>
        <small>${escapeHTML(item.date || "")}</small>
      </article>
    `;
    });
}

// -------------------------------------
// Navigation
// -------------------------------------

document.querySelectorAll(".teacher-nav a").forEach((link) => {
  link.addEventListener("click", function () {
    document.querySelectorAll(".teacher-nav a").forEach((item) => {
      item.classList.remove("active");
    });

    this.classList.add("active");
  });
});

// -------------------------------------
// Logout
// -------------------------------------

if ($("teacherLogout")) {
  $("teacherLogout").addEventListener("click", function () {
    localStorage.removeItem("currentUser");
    window.location.href = "index.html";
  });
}

// -------------------------------------
// Initialize Panel
// -------------------------------------

if (showTeacherInfo()) {
  showTeacherStats();
  showTeacherClasses();
  showTeacherSchedule();
  showTeacherStudents();
  showTeacherNotifications();
}
