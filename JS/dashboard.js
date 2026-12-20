/* =====================================
   LINGUA - DASHBOARD
===================================== */

// -------------------------------------
// 1. Helpers
// -------------------------------------

const $ = (id) => document.getElementById(id);

function getStorageData(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error(`Error loading ${key}:`, error);
    return [];
  }
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("fa-IR");
}

function getTodayName() {
  return new Intl.DateTimeFormat("fa-IR", {
    weekday: "long",
    calendar: "persian",
  }).format(new Date());
}

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("currentUser")) || {};
  } catch (error) {
    return {};
  }
}

// -------------------------------------
// 2. Dashboard Role
// -------------------------------------

function isReception() {
  return getCurrentUser().role === "reception";
}

// -------------------------------------
// 3. Update Statistic Card
// -------------------------------------

function updateStatCard(id, titleText, descriptionText, value) {
  const element = $(id);

  if (!element) return;

  element.textContent = formatNumber(value);

  const card =
    element.closest(".stats > *") || element.parentElement?.parentElement;

  if (!card) return;

  const title = card.querySelector("span");
  const description = card.querySelector("small");

  if (title) title.textContent = titleText;

  if (description) {
    description.textContent = descriptionText;
  }
}

// -------------------------------------
// 4. Management Statistics
// -------------------------------------

function renderManagementStats() {
  const students = getStorageData("students");
  const teachers = getStorageData("teachers");
  const courses = getStorageData("courses");
  const tuitions = getStorageData("tuitions");

  const activeTeachers = teachers.filter(
    (teacher) => teacher.status === "فعال",
  );

  const activeCourses = courses.filter((course) => course.status === "فعال");

  const payments = getStorageData("payments");

  const remainingDebt = tuitions.reduce((sum, tuition) => {
    const amount = Number(tuition.amount) || 0;

    const recordedPayments = payments
      .filter((payment) => String(payment.tuitionId) === String(tuition.id))
      .reduce((paymentSum, payment) => {
        const paid = Number(payment.amount);
        return paymentSum + (Number.isFinite(paid) && paid > 0 ? paid : 0);
      }, 0);

    const paid = Math.max(Number(tuition.paid) || 0, recordedPayments);

    return sum + Math.max(0, amount - paid);
  }, 0);

  updateStatCard(
    "statStudents",
    "کل زبان‌آموزان",
    "تعداد پرونده‌های ثبت‌شده",
    students.length,
  );

  updateStatCard(
    "statTeachers",
    "اساتید فعال",
    "تعداد اساتید مشغول به کار",
    activeTeachers.length,
  );

  updateStatCard(
    "statCourses",
    "کلاس‌های فعال",
    "تعداد کلاس‌های در حال برگزاری",
    activeCourses.length,
  );

  updateStatCard(
    "statOverdue",
    "مانده شهریه‌ها",
    "مجموع بدهی باقی‌مانده زبان‌آموزان",
    remainingDebt,
  );
}

// -------------------------------------
// 5. Reception Statistics
// -------------------------------------

function renderReceptionStats() {
  const students = getStorageData("students");
  const placements = getStorageData("placements");

  const waiting = students.filter(
    (student) => student.status === "در انتظار تعیین سطح" || !student.status,
  ).length;

  const placed = students.filter(
    (student) =>
      student.level &&
      student.level !== "تعیین‌نشده" &&
      student.status === "تعیین سطح شده",
  ).length;

  updateStatCard(
    "statStudents",
    "کل زبان‌آموزان",
    "تعداد پرونده‌های ثبت‌شده",
    students.length,
  );

  updateStatCard(
    "statTeachers",
    "در انتظار تعیین سطح",
    "زبان‌آموزان منتظر آزمون",
    waiting,
  );

  updateStatCard(
    "statCourses",
    "آزمون‌های ثبت‌شده",
    "تعداد کل آزمون‌های تعیین سطح",
    placements.length,
  );

  updateStatCard(
    "statOverdue",
    "تعیین سطح‌شده‌ها",
    "زبان‌آموزان دارای سطح مشخص",
    placed,
  );
}

// -------------------------------------
// 6. Dashboard Statistics
// -------------------------------------

function renderDashboardStats() {
  if (isReception()) {
    renderReceptionStats();
  } else {
    renderManagementStats();
  }
}

// -------------------------------------
// 7. Recent Students
// -------------------------------------

function renderRecentStudents() {
  const table = $("studentsTableBody");

  if (!table) return;

  const students = getStorageData("students");

  table.innerHTML = "";

  const recentStudents = [...students]
    .sort((a, b) => {
      return (
        new Date(b.createdAt || 0).getTime() -
        new Date(a.createdAt || 0).getTime()
      );
    })
    .slice(0, 5);

  if (recentStudents.length === 0) {
    table.innerHTML = `
      <tr>
        <td colspan="5">هنوز زبان‌آموزی ثبت نشده است.</td>
      </tr>
    `;
    return;
  }

  recentStudents.forEach((student) => {
    const row = document.createElement("tr");

    const values = [
      student.fileNumber || "-",
      `${student.firstName || ""} ${student.lastName || ""}`.trim() || "-",
      student.level || "تعیین‌نشده",
      student.phone || "-",
      student.status || "-",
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
// 8. Today's Classes
// -------------------------------------

function renderTodayClasses() {
  const table = $("todayClassesTable");

  if (!table) return;

  const courses = getStorageData("courses");
  const teachers = getStorageData("teachers");

  table.innerHTML = "";

  const today = getTodayName();

  const todayCourses = courses.filter(
    (course) => course.status === "فعال" && course.day === today,
  );

  todayCourses.sort((a, b) => {
    return String(a.startTime || "").localeCompare(String(b.startTime || ""));
  });

  if (todayCourses.length === 0) {
    table.innerHTML = `
      <tr>
        <td colspan="4">برای امروز کلاسی ثبت نشده است.</td>
      </tr>
    `;
    return;
  }

  todayCourses.forEach((course) => {
    const row = document.createElement("tr");

    const teacher = teachers.find(
      (item) => Number(item.id) === Number(course.teacherId),
    );

    const values = [
      course.name || "-",
      teacher?.name || course.teacher || "-",
      `${course.startTime || "-"} تا ${course.endTime || "-"}`,
      `${formatNumber(course.enrolled)} از ${formatNumber(course.capacity)}`,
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
// 9. Reception Quick Actions
// -------------------------------------
function updateReceptionQuickActions() {
  if (!isReception()) return;

  const actions = document.querySelectorAll(".quick-actions a");

  actions.forEach((action) => {
    const href = action.getAttribute("href") || "";
    const title = action.querySelector("strong");
    const description = action.querySelector("small");

    if (href.includes("courses.html")) {
      action.href = "pages/placement.html";

      if (title) title.textContent = "تعیین سطح زبان‌آموز";
      if (description) {
        description.textContent = "ثبت و پیگیری درخواست تعیین سطح";
      }
    } else if (href.includes("finance.html")) {
      action.href = "pages/enrollments.html";

      if (title) title.textContent = "ثبت‌نام در کلاس";
      if (description) {
        description.textContent = "ثبت زبان‌آموز در کلاس موردنظر";
      }
    }
  });
}

// -------------------------------------
// 10. Initialize Dashboard
// -------------------------------------

function updateReceptionHeader() {
  if (!isReception()) return;

  const title = document.querySelector(".page-title h1");
  const description = document.querySelector(".page-title p");

  if (title) title.textContent = "داشبورد پذیرش";
  if (description) {
    description.textContent = "مدیریت پرونده‌ها و امور پذیرش زبان‌آموزان";
  }
}

function initDashboard() {
  renderDashboardStats();
  renderRecentStudents();
  renderTodayClasses();
  updateReceptionQuickActions();
  updateReceptionHeader();
}

// -------------------------------------
// 11. Initial Load
// -------------------------------------

document.addEventListener("DOMContentLoaded", initDashboard);

// -------------------------------------
// 12. Storage Events
// -------------------------------------

window.addEventListener("storage", function (event) {
  if (
    ["students", "teachers", "courses", "tuitions", "placements"].includes(
      event.key,
    ) ||
    event.key === null
  ) {
    initDashboard();
  }
});

// -------------------------------------
// 13. Focus Update
// -------------------------------------

window.addEventListener("focus", initDashboard);
