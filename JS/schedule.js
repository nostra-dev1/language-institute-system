// =====================================
// LINGUA - WEEKLY CLASS SCHEDULE
// =====================================

const scheduleTable = document.getElementById("scheduleTable");
const searchInput = document.getElementById("scheduleSearch");
const dayFilter = document.getElementById("scheduleDay");

let courses = JSON.parse(localStorage.getItem("courses")) || [];

const weekDays = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
];

// Display schedule
function renderSchedule() {
  // Read the latest saved classes
  courses = JSON.parse(localStorage.getItem("courses")) || [];

  const search = searchInput.value.trim().toLowerCase();
  const selectedDay = dayFilter.value;

  const filtered = courses.filter((course) => {
    const matchesSearch =
      String(course.name || "")
        .toLowerCase()
        .includes(search) ||
      String(course.teacher || "")
        .toLowerCase()
        .includes(search);

    const matchesDay = selectedDay === "all" || course.day === selectedDay;

    return matchesSearch && matchesDay;
  });

  // Sort by day and start time
  filtered.sort((a, b) => {
    const dayA = weekDays.indexOf(a.day);
    const dayB = weekDays.indexOf(b.day);

    if (dayA !== dayB) return dayA - dayB;

    return String(a.startTime || "").localeCompare(String(b.startTime || ""));
  });

  scheduleTable.innerHTML = "";

  filtered.forEach((course) => {
    const row = document.createElement("tr");

    const values = [
      course.day || "-",
      course.startTime || "-",
      course.endTime || "-",
      course.name || "-",
      course.level || "-",
      course.teacher || "-",
      course.room || "-",
      `${course.enrolled || 0} از ${course.capacity || 0}`,
      course.status || "-",
    ];

    values.forEach((value, index) => {
      const cell = document.createElement("td");
      cell.textContent = value;

      if (index === 8) {
        const badge = document.createElement("span");
        badge.className =
          course.status === "فعال"
            ? "status active-status"
            : "status pending-status";
        badge.textContent = value;
        cell.textContent = "";
        cell.appendChild(badge);
      }

      row.appendChild(cell);
    });

    scheduleTable.appendChild(row);
  });

  document.getElementById("emptySchedule").style.display = filtered.length
    ? "none"
    : "block";

  document.getElementById("scheduleTotal").textContent = courses.length;

  document.getElementById("scheduleActive").textContent = courses.filter(
    (course) => course.status === "فعال",
  ).length;

  const teachers = new Set(
    courses.map((course) => course.teacher).filter(Boolean),
  );

  document.getElementById("scheduleTeachers").textContent = teachers.size;
}

// Search and filter
searchInput.addEventListener("input", renderSchedule);
dayFilter.addEventListener("change", renderSchedule);

// Initial display
renderSchedule();
