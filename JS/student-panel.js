/* =====================================
   LINGUA - STUDENT PANEL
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

let students = getStorageData("students");
let enrollments = getStorageData("enrollments");
let courses = getStorageData("courses");
let attendance = getStorageData("attendance");
let grades = getStorageData("grades");
let notifications = getStorageData("notifications");
let tuitions = getStorageData("tuitions");
let payments = getStorageData("payments");

let student = null;

// -------------------------------------
// 2. Helpers
// -------------------------------------

const $ = (id) => document.getElementById(id);

function formatNumber(value) {
  return Number(value || 0).toLocaleString("fa-IR");
}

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
        ${escapeHTML(message)}
      </td>
    </tr>
  `;
}

function refreshData() {
  students = getStorageData("students");
  enrollments = getStorageData("enrollments");
  courses = getStorageData("courses");
  attendance = getStorageData("attendance");
  grades = getStorageData("grades");
  notifications = getStorageData("notifications");
  tuitions = getStorageData("tuitions");
  payments = getStorageData("payments");

  if (currentUser.role !== "student") {
    student = null;
    return;
  }

  student =
    students.find((item) => {
      // شناسه یکتا اولویت اصلی است.
      if (currentUser.studentId) {
        return (
          String(item.id) === String(currentUser.studentId) &&
          String(item.fileNumber) === String(currentUser.fileNumber)
        );
      }

      // سازگاری با حساب‌های قدیمی
      return String(item.fileNumber) === String(currentUser.fileNumber);
    }) || null;
}

function isMyStudentRecord(record) {
  if (!student || !record) return false;

  // اگر رکورد شناسه یکتا دارد، فقط همان شناسه معتبر است.
  if (record.studentId) {
    return String(record.studentId) === String(student.id);
  }

  // فقط رکوردهای قدیمی بدون studentId
  return (
    String(record.fileNumber ?? record.studentFileNumber) ===
    String(student.fileNumber)
  );
}

function getMyEnrollments() {
  if (!student) return [];

  return enrollments.filter((item) => isMyStudentRecord(item));
}

function getCourse(courseId) {
  return courses.find((item) => String(item.id) === String(courseId));
}

function getMyCourseIds() {
  return getMyEnrollments().map((item) => String(item.courseId));
}

// -------------------------------------
// 3. Date
// -------------------------------------

function showStudentDate() {
  if ($("studentDate")) {
    $("studentDate").textContent = new Intl.DateTimeFormat("fa-IR", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date());
  }
}

// -------------------------------------
// 4. Student Profile
// -------------------------------------

function showStudentInfo() {
  if (!student) {
    if ($("welcomeStudentName")) {
      $("welcomeStudentName").textContent = "حساب زبان‌آموز پیدا نشد";
    }

    if ($("sidebarStudentName")) {
      $("sidebarStudentName").textContent = "زبان‌آموز";
    }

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

  const fields = {
    welcomeStudentName: fullName,
    sidebarStudentName: fullName,
    profileName: fullName,
    profileFileNumber: student.fileNumber || "-",
    profilePhone: student.phone || "-",
    profileNationalId: student.nationalId || "-",
    profileLevel: student.level || "تعیین‌نشده",
    profileStatus: student.status || "-",
  };

  Object.entries(fields).forEach(([id, value]) => {
    if ($(id)) $(id).textContent = value;
  });

  const avatar = document.querySelector(".profile-avatar");

  if (avatar) {
    avatar.textContent = student.firstName?.charAt(0) || "ز";
  }

  return true;
}

// -------------------------------------
// 5. Classes and Schedule
// -------------------------------------

function showClasses() {
  const myEnrollments = getMyEnrollments();

  const table = $("myClassesTable");
  const scheduleTable = $("myScheduleTable");

  if (!table || !scheduleTable) return;

  table.innerHTML = "";
  scheduleTable.innerHTML = "";

  const myClasses = myEnrollments
    .map((enrollment) => ({
      enrollment,
      course: getCourse(enrollment.courseId),
    }))
    .filter((item) => item.course);

  if ($("myClassCount")) {
    $("myClassCount").textContent = formatNumber(myClasses.length);
  }

  if (!myClasses.length) {
    table.innerHTML = emptyRow(5, "هنوز در کلاسی ثبت‌نام نکرده‌اید.");

    scheduleTable.innerHTML = emptyRow(5, "برنامه‌ای ثبت نشده است.");

    return;
  }

  myClasses.forEach(({ course, enrollment }) => {
    table.innerHTML += `
      <tr>
        <td>${escapeHTML(course.name || enrollment.courseName || "-")}</td>
        <td>${escapeHTML(course.level || enrollment.level || "-")}</td>
        <td>${escapeHTML(course.teacher || enrollment.teacher || "-")}</td>
        <td>${escapeHTML(course.day || "-")}</td>
        <td>
          ${escapeHTML(course.startTime || "-")}
          تا
          ${escapeHTML(course.endTime || "-")}
        </td>
      </tr>
    `;
  });

  const weekdays = [
    "شنبه",
    "یکشنبه",
    "دوشنبه",
    "سه‌شنبه",
    "چهارشنبه",
    "پنجشنبه",
    "جمعه",
  ];

  myClasses.sort((a, b) => {
    const dayA = weekdays.indexOf(a.course.day);
    const dayB = weekdays.indexOf(b.course.day);

    if (dayA !== dayB) {
      return (dayA < 0 ? 99 : dayA) - (dayB < 0 ? 99 : dayB);
    }

    return String(a.course.startTime || "").localeCompare(
      String(b.course.startTime || ""),
    );
  });

  myClasses.forEach(({ course }) => {
    scheduleTable.innerHTML += `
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
// 6. Attendance
// -------------------------------------

function showAttendance() {
  const table = $("myAttendanceTable");

  if (!table || !student) return;

  attendance = getStorageData("attendance");

  const myCourseIds = getMyCourseIds();

  const records = attendance
    .filter(
      (record) =>
        isMyStudentRecord(record) &&
        myCourseIds.includes(String(record.courseId)),
    )
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));

  table.innerHTML = "";

  if (!records.length) {
    table.innerHTML = emptyRow(3, "هنوز گزارشی از حضور و غیاب ثبت نشده است.");
    return;
  }

  records.forEach((record) => {
    const course = getCourse(record.courseId);
    const status = record.status || "-";

    const row = document.createElement("tr");

    const values = [
      course?.name || record.courseName || "-",
      record.date || "-",
      status,
    ];

    values.forEach((value, index) => {
      const cell = document.createElement("td");

      cell.textContent = value;

      if (index === 2) {
        cell.className =
          status === "حاضر"
            ? "attendance-present"
            : status === "غایب"
              ? "attendance-absent"
              : "";
      }

      row.appendChild(cell);
    });

    table.appendChild(row);
  });
}

// -------------------------------------
// 7. Grades
// -------------------------------------

function showGrades() {
  const table = $("myGradesTable");

  if (!table || !student) return;

  grades = getStorageData("grades");

  const myCourseIds = getMyCourseIds();

  const records = grades.filter(
    (grade) =>
      isMyStudentRecord(grade) && myCourseIds.includes(String(grade.courseId)),
  );

  table.innerHTML = "";

  const approvedGrades = records.filter((grade) => grade.approved === true);

  const pendingGrades = records.filter((grade) => grade.approved !== true);

  if ($("approvedGradeCount")) {
    $("approvedGradeCount").textContent = formatNumber(approvedGrades.length);
  }

  if ($("pendingGradeCount")) {
    $("pendingGradeCount").textContent = formatNumber(pendingGrades.length);
  }

  if (!records.length) {
    table.innerHTML = emptyRow(7, "هنوز نمره‌ای برای شما ثبت نشده است.");
    return;
  }

  records
    .slice()
    .sort((a, b) =>
      String(a.courseName || "").localeCompare(
        String(b.courseName || ""),
        "fa",
      ),
    )
    .forEach((grade) => {
      const approved = grade.approved === true;

      const average = Number(grade.finalAverage ?? grade.average ?? 0);

      let status = "در انتظار تأیید";

      if (approved) {
        status = average >= 70 ? "قبول" : "مردود";
      } else if (grade.status === "نیازمند اصلاح") {
        status = "نیازمند اصلاح";
      }

      const values = [
        grade.courseName || "-",
        approved ? formatNumber(grade.quiz) : "-",
        approved ? formatNumber(grade.midterm) : "-",
        approved ? formatNumber(grade.final) : "-",
        approved ? formatNumber(grade.activity) : "-",
        approved ? average.toFixed(2) : "-",
        status,
      ];

      const row = document.createElement("tr");

      values.forEach((value, index) => {
        const cell = document.createElement("td");

        cell.textContent = value;

        if (index === 6) {
          cell.className = !approved
            ? "grade-pending"
            : average >= 70
              ? "grade-passed"
              : "grade-failed";
        }

        row.appendChild(cell);
      });

      table.appendChild(row);
    });
}

// -------------------------------------
// 8. Student Finance
// -------------------------------------

function isMyTuition(tuition) {
  if (!student || !tuition) return false;

  if (tuition.studentId) {
    return String(tuition.studentId) === String(student.id);
  }

  return String(tuition.fileNumber) === String(student.fileNumber);
}

function getMyTuitions() {
  return tuitions.filter(isMyTuition);
}

function getTuitionPaidAmount(tuition) {
  const recordedPayments = payments
    .filter((payment) => String(payment.tuitionId) === String(tuition.id))
    .reduce((sum, payment) => {
      const amount = Number(payment.amount);

      return sum + (Number.isFinite(amount) && amount > 0 ? amount : 0);
    }, 0);

  return Math.max(Number(tuition.paid) || 0, recordedPayments);
}

function formatMoney(value) {
  return `${formatNumber(value)} تومان`;
}

function showFinance() {
  if (!student) return;

  tuitions = getStorageData("tuitions");
  payments = getStorageData("payments");

  const tuitionTable = $("myTuitionTable");
  const paymentsTable = $("myPaymentsTable");

  if (!tuitionTable || !paymentsTable) return;

  const myTuitions = getMyTuitions();

  tuitionTable.innerHTML = "";
  paymentsTable.innerHTML = "";

  let totalTuition = 0;
  let totalPaid = 0;
  let totalDebt = 0;

  const myTuitionIds = new Set();

  myTuitions.forEach((tuition) => {
    const amount = Number(tuition.amount) || 0;
    const paid = getTuitionPaidAmount(tuition);
    const remaining = Math.max(0, amount - paid);

    totalTuition += amount;
    totalPaid += paid;
    totalDebt += remaining;

    myTuitionIds.add(String(tuition.id));

    const row = document.createElement("tr");

    const values = [
      tuition.courseName || "-",
      formatMoney(amount),
      formatMoney(paid),
      formatMoney(remaining),
      remaining === 0 ? "تسویه‌شده" : "بدهکار",
    ];

    values.forEach((value, index) => {
      const cell = document.createElement("td");

      cell.textContent = value;

      if (index === 4) {
        cell.className = remaining === 0 ? "grade-passed" : "grade-pending";
      }

      row.appendChild(cell);
    });

    tuitionTable.appendChild(row);
  });
  // Dashboard Financial Message
  const financeMessage = $("dashboardFinanceMessage");

  if (financeMessage) {
    if (!myTuitions.length) {
      financeMessage.innerHTML = `
      <p>هنوز وضعیت مالی برای شما ثبت نشده است.</p>
    `;
    } else if (totalDebt === 0) {
      financeMessage.innerHTML = `
      <p>وضعیت مالی شما تسویه شده است.</p>
    `;
    } else {
      financeMessage.innerHTML = `
      <p>برای مشاهده جزئیات بدهی به بخش امور مالی مراجعه کنید.</p>
    `;
    }
  }
  if (!myTuitions.length) {
    tuitionTable.innerHTML = emptyRow(
      5,
      "هنوز پرونده مالی برای شما ثبت نشده است.",
    );
  }

  // Financial statistics
  if ($("myTotalTuition")) {
    $("myTotalTuition").textContent = formatMoney(totalTuition);
  }

  if ($("myTotalPaid")) {
    $("myTotalPaid").textContent = formatMoney(totalPaid);
  }

  if ($("myTotalDebt")) {
    $("myTotalDebt").textContent = formatMoney(totalDebt);
  }
  // Dashboard Financial Statistics
  if ($("dashboardTotalTuition")) {
    $("dashboardTotalTuition").textContent = formatMoney(totalTuition);
  }

  if ($("dashboardTotalPaid")) {
    $("dashboardTotalPaid").textContent = formatMoney(totalPaid);
  }

  if ($("dashboardTotalDebt")) {
    $("dashboardTotalDebt").textContent = formatMoney(totalDebt);
  }

  // Only payments belonging to this student's tuition records
  const myPayments = payments
    .filter((payment) => myTuitionIds.has(String(payment.tuitionId)))
    .slice()
    .reverse();

  myPayments.forEach((payment) => {
    const row = document.createElement("tr");

    const values = [
      payment.trackingCode || "-",
      formatMoney(payment.amount),
      payment.method || "-",
      payment.date || "-",
      payment.description || "-",
    ];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    paymentsTable.appendChild(row);
  });

  if (!myPayments.length) {
    paymentsTable.innerHTML = emptyRow(
      5,
      "هنوز پرداختی برای شما ثبت نشده است.",
    );
  }
}

// -------------------------------------
// 9. Notifications
// -------------------------------------

function showNotifications() {
  notifications = getStorageData("notifications");

  const container = $("myNotifications");

  if (!container) return;

  const records = notifications.filter((item) => {
    const audience = item.audience || item.target;

    const isStudent =
      audience === "all" ||
      audience === "student" ||
      audience === "زبان‌آموزان";

    const isPublished =
      item.status === "منتشرشده" || item.status === "published";

    return isStudent && isPublished;
  });

  if ($("myNotificationCount")) {
    $("myNotificationCount").textContent = formatNumber(records.length);
  }

  container.innerHTML = "";

  if (!records.length) {
    container.innerHTML = `
      <p class="empty-message">
        اطلاعیه‌ای وجود ندارد.
      </p>
    `;
    return;
  }

  records
    .slice()
    .reverse()
    .forEach((notification) => {
      const article = document.createElement("article");
      article.className = "student-notification";

      const title = document.createElement("h3");
      title.textContent = notification.title || "اطلاعیه";

      const message = document.createElement("p");
      message.textContent = notification.message || "";

      const date = document.createElement("small");

      const notificationDate =
        notification.date || notification.createdAt || "";

      if (notificationDate) {
        const parsedDate = new Date(notificationDate);

        date.textContent = !Number.isNaN(parsedDate.getTime())
          ? new Intl.DateTimeFormat("fa-IR").format(parsedDate)
          : notificationDate;
      }

      article.append(title, message, date);
      container.appendChild(article);
    });
}

// -------------------------------------
// 9. Logout
// -------------------------------------

function setupLogout() {
  $("studentLogout")?.addEventListener("click", function () {
    if (!confirm("آیا از خروج از حساب خود مطمئن هستید؟")) {
      return;
    }

    localStorage.removeItem("currentUser");
    window.location.href = "login.html";
  });
}

// -------------------------------------
// 10. Navigation
// -------------------------------------

function setupNavigation() {
  const links = document.querySelectorAll(".student-nav a");
  const sections = document.querySelectorAll(".student-main > section[id]");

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

      if ($(targetId)) {
        showSection(targetId);
        history.replaceState(null, "", href);
      }
    });
  });

  const initialId = location.hash.slice(1);

  showSection(initialId && $(initialId) ? initialId : "overview");
}

// -------------------------------------
// 11. Storage Updates
// -------------------------------------

window.addEventListener("storage", function (event) {
  if (
    event.key === "grades" ||
    event.key === "attendance" ||
    event.key === "notifications" ||
    event.key === "enrollments" ||
    event.key === "courses" ||
    event.key === "students" ||
    event.key === "tuitions" ||
    event.key === "payments"
  ) {
    refreshData();

    showStudentInfo();
    showClasses();
    showAttendance();
    showGrades();
    showFinance();
    showNotifications();
  }
});

// -------------------------------------
// 12. Initialize
// -------------------------------------

function initStudentPanel() {
  refreshData();

  showStudentDate();

  if (!showStudentInfo()) return;

  showClasses();
  showAttendance();
  showGrades();
  showFinance();
  showNotifications();

  setupLogout();
  setupNavigation();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initStudentPanel);
} else {
  initStudentPanel();
}
