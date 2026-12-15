/* =====================================
   LINGUA - STUDENT PANEL
===================================== */

// -------------------------------------
// Load Data
// -------------------------------------

const currentUser = JSON.parse(localStorage.getItem("currentUser")) || {};

const students = JSON.parse(localStorage.getItem("students")) || [];
const enrollments = JSON.parse(localStorage.getItem("enrollments")) || [];
const courses = JSON.parse(localStorage.getItem("courses")) || [];
const attendance = JSON.parse(localStorage.getItem("attendance")) || [];
const grades = JSON.parse(localStorage.getItem("grades")) || [];
const tuitions = JSON.parse(localStorage.getItem("tuitions")) || [];
const payments = JSON.parse(localStorage.getItem("payments")) || [];
const notifications = JSON.parse(localStorage.getItem("notifications")) || [];

const username = String(currentUser.username || "").trim();

const student = students.find((item) =>
  [item.fileNumber, item.phone, item.nationalId].some(
    (value) => String(value || "").trim() === username,
  ),
);

// -------------------------------------
// Helpers
// -------------------------------------

const money = (value) =>
  new Intl.NumberFormat("fa-IR").format(Number(value) || 0);

const $ = (id) => document.getElementById(id);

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

function getMyEnrollments() {
  if (!student) return [];

  return enrollments.filter(
    (item) => String(item.fileNumber) === String(student.fileNumber),
  );
}

function getMyCourseIds() {
  return getMyEnrollments().map((item) => String(item.courseId));
}

// -------------------------------------
// Date
// -------------------------------------

if ($("studentDate")) {
  $("studentDate").textContent = new Intl.DateTimeFormat("fa-IR", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date());
}

// -------------------------------------
// Student Profile
// -------------------------------------

function showStudentInfo() {
  if (!student) {
    $("welcomeStudentName").textContent = "حساب زبان‌آموز پیدا نشد";
    $("sidebarStudentName").textContent = "زبان‌آموز";

    [
      "profileName",
      "profileFileNumber",
      "profilePhone",
      "profileNationalId",
      "profileLevel",
      "profileStatus",
    ].forEach((id) => {
      if ($(id)) $(id).textContent = "-";
    });

    return false;
  }

  const fullName =
    `${student.firstName || ""} ${student.lastName || ""}`.trim();

  $("welcomeStudentName").textContent = fullName;
  $("sidebarStudentName").textContent = fullName;

  if (document.querySelector(".profile-avatar")) {
    document.querySelector(".profile-avatar").textContent =
      student.firstName?.charAt(0) || "ز";
  }

  $("profileName").textContent = fullName;
  $("profileFileNumber").textContent = student.fileNumber || "-";
  $("profilePhone").textContent = student.phone || "-";
  $("profileNationalId").textContent = student.nationalId || "-";
  $("profileLevel").textContent = student.level || "تعیین نشده";
  $("profileStatus").textContent = student.status || "-";

  return true;
}

// -------------------------------------
// Classes and Schedule
// -------------------------------------

function showClasses() {
  const myEnrollments = getMyEnrollments();

  $("myClassCount").textContent = money(myEnrollments.length);

  const table = $("myClassesTable");
  const scheduleTable = $("myScheduleTable");

  table.innerHTML = "";
  scheduleTable.innerHTML = "";

  if (!myEnrollments.length) {
    table.innerHTML = emptyRow(5, "هنوز در کلاسی ثبت‌نام نکرده‌اید.");
    scheduleTable.innerHTML = emptyRow(5, "برنامه‌ای ثبت نشده است.");
    return;
  }

  myEnrollments.forEach((enrollment) => {
    const course = courses.find(
      (item) => String(item.id) === String(enrollment.courseId),
    );

    if (!course) return;

    table.innerHTML += `
      <tr>
        <td>${escapeHTML(course.name)}</td>
        <td>${escapeHTML(course.level)}</td>
        <td>${escapeHTML(course.teacher || "-")}</td>
        <td>${escapeHTML(course.day || "-")}</td>
        <td>
          ${escapeHTML(course.startTime || "-")}
          تا
          ${escapeHTML(course.endTime || "-")}
        </td>
      </tr>
    `;

    scheduleTable.innerHTML += `
      <tr>
        <td>${escapeHTML(course.day || "-")}</td>
        <td>${escapeHTML(course.name)}</td>
        <td>${escapeHTML(course.startTime || "-")}</td>
        <td>${escapeHTML(course.endTime || "-")}</td>
        <td>${escapeHTML(course.room || "-")}</td>
      </tr>
    `;
  });

  if (!table.innerHTML) {
    table.innerHTML = emptyRow(5, "اطلاعات کلاس‌ها در دسترس نیست.");
    scheduleTable.innerHTML = emptyRow(5, "برنامه‌ای ثبت نشده است.");
  }
}

// -------------------------------------
// Attendance
// -------------------------------------

function showAttendance() {
  const myCourseIds = getMyCourseIds();

  const myRecords = attendance.filter(
    (record) =>
      myCourseIds.includes(String(record.courseId)) &&
      String(record.fileNumber) === String(student.fileNumber),
  );

  $("mySessionCount").textContent = money(myRecords.length);

  const table = $("myAttendanceTable");
  table.innerHTML = "";

  if (!myRecords.length) {
    table.innerHTML = emptyRow(3, "سابقه حضور و غیاب ثبت نشده است.");
    return;
  }

  myRecords
    .slice()
    .reverse()
    .forEach((record) => {
      const course = courses.find(
        (item) => String(item.id) === String(record.courseId),
      );

      table.innerHTML += `
      <tr>
        <td>${escapeHTML(course?.name || record.courseName || "-")}</td>
        <td>${escapeHTML(record.date || "-")}</td>
        <td>${escapeHTML(record.status || "-")}</td>
      </tr>
    `;
    });
}

// -------------------------------------
// Grades
// -------------------------------------

function showGrades() {
  const table = $("myGradesTable");

  // فقط نمرات متعلق به همین زبان‌آموز
  // و فقط نمرات تأییدشده
  const records = grades.filter(
    (item) =>
      String(item.studentFileNumber || item.fileNumber || "") ===
        String(student.fileNumber) && item.approved === true,
  );

  table.innerHTML = "";

  if (!records.length) {
    table.innerHTML = emptyRow(4, "کارنامه تأییدشده‌ای وجود ندارد.");
    $("myAverage").textContent = "-";
    return;
  }

  records.forEach((record) => {
    const course = courses.find(
      (item) => String(item.id) === String(record.courseId),
    );

    const average = Number(record.finalAverage ?? record.average ?? 0);

    table.innerHTML += `
      <tr>
        <td>${escapeHTML(course?.name || record.courseName || "-")}</td>
        <td>${money(average)}</td>
        <td>تأیید شده</td>
        <td>${average >= 70 ? "قبول" : "نیازمند تلاش بیشتر"}</td>
      </tr>
    `;
  });

  const average =
    records.reduce(
      (sum, item) => sum + Number(item.finalAverage ?? item.average ?? 0),
      0,
    ) / records.length;

  $("myAverage").textContent = average.toFixed(1);
}

// -------------------------------------
// Finance
// -------------------------------------
function showFinance() {
  // شهریه‌های مربوط به زبان‌آموز
  const records = tuitions.filter(
    (item) =>
      String(item.fileNumber || item.studentFileNumber || "") ===
      String(student.fileNumber),
  );

  // پرداخت‌های مربوط به همین شهریه‌ها
  const studentPayments = payments.filter((payment) =>
    records.some((tuition) => String(tuition.id) === String(payment.tuitionId)),
  );

  // محاسبه بدهی کل
  const totalDebt = records.reduce(
    (sum, item) =>
      sum + Math.max(0, Number(item.amount || 0) - Number(item.paid || 0)),
    0,
  );

  $("myDebt").textContent = money(totalDebt) + " تومان";

  // جدول شهریه‌ها
  const financeTable = $("myFinanceTable");
  financeTable.innerHTML = "";

  if (!records.length) {
    financeTable.innerHTML = emptyRow(5, "اطلاعات مالی ثبت نشده است.");
  } else {
    records.forEach((record) => {
      const amount = Number(record.amount || 0);
      const paid = Number(record.paid || 0);
      const balance = Math.max(0, amount - paid);

      financeTable.innerHTML += `
        <tr>
          <td>${escapeHTML(record.courseName || "-")}</td>
          <td>${money(amount)} تومان</td>
          <td>${money(paid)} تومان</td>
          <td>${money(balance)} تومان</td>
          <td>${escapeHTML(
            record.status || (balance === 0 ? "تسویه‌شده" : "بدهکار"),
          )}</td>
        </tr>
      `;
    });
  }

  // جدول تاریخچه پرداخت‌ها
  const paymentsTable = $("myPaymentsTable");
  paymentsTable.innerHTML = "";

  if (!studentPayments.length) {
    paymentsTable.innerHTML = emptyRow(5, "هنوز پرداختی ثبت نشده است.");
    return;
  }

  studentPayments
    .slice()
    .reverse()
    .forEach((payment) => {
      const tuition = records.find(
        (item) => String(item.id) === String(payment.tuitionId),
      );

      paymentsTable.innerHTML += `
      <tr>
        <td>${escapeHTML(payment.trackingCode || "-")}</td>
        <td>${escapeHTML(tuition?.courseName || "-")}</td>
        <td>${money(payment.amount)} تومان</td>
        <td>${escapeHTML(payment.method || "-")}</td>
        <td>${escapeHTML(payment.date || "-")}</td>
      </tr>
    `;
    });
}
// -------------------------------------
// Notifications
// -------------------------------------

function showNotifications() {
  const container = $("myNotifications");

  const records = notifications.filter(
    (item) => item.audience === "all" || item.audience === "student",
  );

  if (!records.length) {
    container.innerHTML = '<p class="empty-message">اطلاعیه‌ای وجود ندارد.</p>';
    return;
  }

  container.innerHTML = "";

  records
    .slice()
    .reverse()
    .forEach((item) => {
      container.innerHTML += `
      <article class="student-notification">
        <h3>${escapeHTML(item.title || "اطلاعیه")}</h3>
        <p>${escapeHTML(item.message || "")}</p>
        <small>${escapeHTML(item.date || "")}</small>
      </article>
    `;
    });
}

// -------------------------------------
// Logout
// -------------------------------------

$("studentLogout").addEventListener("click", function () {
  localStorage.removeItem("currentUser");
  window.location.href = "index.html";
});

// -------------------------------------
// Sidebar Navigation
// -------------------------------------

document.querySelectorAll(".student-nav a").forEach((link) => {
  link.addEventListener("click", function () {
    document
      .querySelectorAll(".student-nav a")
      .forEach((item) => item.classList.remove("active"));

    this.classList.add("active");
  });
});

// -------------------------------------
// Initialize
// -------------------------------------

if (showStudentInfo()) {
  showClasses();
  showAttendance();
  showGrades();
  showFinance();
  showNotifications();
}
