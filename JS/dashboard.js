/* =====================================
   LINGUA - DASHBOARD
===================================== */

// -------------------------------------
// Helpers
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

// -------------------------------------
// Statistics
// -------------------------------------

function renderDashboardStats() {
  const students = getStorageData("students");
  const teachers = getStorageData("teachers");
  const courses = getStorageData("courses");
  const tuitions = getStorageData("tuitions");

  const activeTeachers = teachers.filter(
    (teacher) => teacher.status === "فعال",
  );

  const activeCourses = courses.filter((course) => course.status === "فعال");

  const remainingDebt = tuitions.reduce((sum, tuition) => {
    const amount = Number(tuition.amount) || 0;
    const paid = Number(tuition.paid) || 0;

    return sum + Math.max(0, amount - paid);
  }, 0);

  if ($("statStudents")) {
    $("statStudents").textContent = formatNumber(students.length);
  }

  if ($("statTeachers")) {
    $("statTeachers").textContent = formatNumber(activeTeachers.length);
  }

  if ($("statCourses")) {
    $("statCourses").textContent = formatNumber(activeCourses.length);
  }

  if ($("statOverdue")) {
    $("statOverdue").textContent = formatNumber(remainingDebt);
  }

  const debtCard = $("statOverdue")?.parentElement;

  if (debtCard) {
    const title = debtCard.querySelector("span");
    const description = debtCard.querySelector("small");

    if (title) title.textContent = "مانده شهریه‌ها";

    if (description) {
      description.textContent = "مجموع بدهی باقی‌مانده زبان‌آموزان";
    }
  }
}

// -------------------------------------
// Recent Students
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
// Today's Classes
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
// Initialize Dashboard
// -------------------------------------

function initDashboard() {
  renderDashboardStats();
  renderRecentStudents();
  renderTodayClasses();
}

// Initial Load
document.addEventListener("DOMContentLoaded", initDashboard);

// Update when another tab changes localStorage
window.addEventListener("storage", function (event) {
  if (
    ["students", "teachers", "courses", "tuitions"].includes(event.key) ||
    event.key === null
  ) {
    initDashboard();
  }
});

// Update when data changes in the current tab
window.addEventListener("focus", initDashboard);
