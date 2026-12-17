/* =====================================
   LINGUA - WEEKLY CLASS SCHEDULE
===================================== */

// -------------------------------------
// 1. DOM Elements
// -------------------------------------

const scheduleTable = document.getElementById("scheduleTable");
const searchInput = document.getElementById("scheduleSearch");
const dayFilter = document.getElementById("scheduleDay");

const emptySchedule = document.getElementById("emptySchedule");

const scheduleTotal = document.getElementById("scheduleTotal");
const scheduleActive = document.getElementById("scheduleActive");
const scheduleTeachers = document.getElementById("scheduleTeachers");

// -------------------------------------
// 2. Data Management
// -------------------------------------

let courses = [];
let enrollments = [];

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
}

// -------------------------------------
// 3. Helpers
// -------------------------------------

const weekDays = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
];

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
  return Number(value || 0).toLocaleString("fa-IR");
}

// -------------------------------------
// 4. Enrollment Count
// -------------------------------------

function getEnrollmentCount(course) {
  const actualCount = enrollments.filter(
    (enrollment) => String(enrollment.courseId) === String(course.id),
  ).length;

  return actualCount;
}

function getCourseCapacity(course) {
  return Math.max(0, Number(course.capacity) || 0);
}

// -------------------------------------
// 5. Render Schedule
// -------------------------------------

function renderSchedule() {
  if (!scheduleTable) return;

  loadData();

  const search = normalizeText(searchInput?.value || "");
  const selectedDay = dayFilter?.value || "all";

  const filtered = courses.filter((course) => {
    const courseName = normalizeText(course.name);
    const teacherName = normalizeText(course.teacher);
    const room = normalizeText(course.room);

    const matchesSearch =
      courseName.includes(search) ||
      teacherName.includes(search) ||
      room.includes(search);

    const matchesDay = selectedDay === "all" || course.day === selectedDay;

    return matchesSearch && matchesDay;
  });

  // Sort by weekday and start time
  filtered.sort((a, b) => {
    const dayA = weekDays.indexOf(a.day);
    const dayB = weekDays.indexOf(b.day);

    const validDayA = dayA === -1 ? 99 : dayA;
    const validDayB = dayB === -1 ? 99 : dayB;

    if (validDayA !== validDayB) {
      return validDayA - validDayB;
    }

    return String(a.startTime || "").localeCompare(String(b.startTime || ""));
  });

  scheduleTable.innerHTML = "";

  filtered.forEach((course) => {
    const row = document.createElement("tr");

    const enrolledCount = getEnrollmentCount(course);
    const capacity = getCourseCapacity(course);

    const values = [
      course.day || "-",
      course.startTime || "-",
      course.endTime || "-",
      course.name || "-",
      course.level || "-",
      course.teacher || "-",
      course.room || "-",
      `${formatNumber(enrolledCount)} از ${formatNumber(capacity)}`,
    ];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    // Status
    const statusCell = document.createElement("td");
    const badge = document.createElement("span");

    badge.className =
      course.status === "فعال"
        ? "status active-status"
        : "status pending-status";

    badge.textContent = course.status || "نامشخص";

    statusCell.appendChild(badge);
    row.appendChild(statusCell);

    scheduleTable.appendChild(row);
  });

  // Empty state
  if (emptySchedule) {
    emptySchedule.style.display = filtered.length ? "none" : "block";

    emptySchedule.textContent = courses.length
      ? "کلاسی با مشخصات جست‌وجوشده پیدا نشد."
      : "هنوز کلاسی تعریف نشده است. ابتدا از بخش دوره‌ها و کلاس‌ها کلاس جدید ایجاد کنید.";
  }

  // -------------------------------------
  // 6. Statistics
  // -------------------------------------

  if (scheduleTotal) {
    scheduleTotal.textContent = formatNumber(courses.length);
  }

  if (scheduleActive) {
    scheduleActive.textContent = formatNumber(
      courses.filter((course) => course.status === "فعال").length,
    );
  }

  if (scheduleTeachers) {
    const teachers = new Set(
      courses
        .filter((course) => course.status === "فعال")
        .map((course) => normalizeText(course.teacher))
        .filter(Boolean),
    );

    scheduleTeachers.textContent = formatNumber(teachers.size);
  }
}

// -------------------------------------
// 7. Event Listeners
// -------------------------------------

if (searchInput) {
  searchInput.addEventListener("input", renderSchedule);
}

if (dayFilter) {
  dayFilter.addEventListener("change", renderSchedule);
}

// -------------------------------------
// 8. Storage Synchronization
// -------------------------------------

window.addEventListener("storage", function (event) {
  if (
    event.key === "courses" ||
    event.key === "enrollments" ||
    event.key === null
  ) {
    renderSchedule();
  }
});

// -------------------------------------
// 9. Initial Load
// -------------------------------------

loadData();
renderSchedule();
