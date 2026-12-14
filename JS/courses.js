// =====================================
// LINGUA - COURSE & CLASS MANAGEMENT
// =====================================

const courseForm = document.getElementById("courseForm");
const coursesTable = document.getElementById("coursesTable");

let courses = JSON.parse(localStorage.getItem("courses")) || [];

// Load registered teachers

function loadTeachers() {
  const teacherSelect = document.getElementById("courseTeacher");
  const teachers = JSON.parse(localStorage.getItem("teachers")) || [];

  teacherSelect.innerHTML = '<option value="">انتخاب استاد</option>';

  teachers
    .filter((teacher) => teacher.status === "فعال")
    .forEach((teacher) => {
      const option = document.createElement("option");
      option.value = teacher.id;
      option.textContent = teacher.name;
      teacherSelect.appendChild(option);
    });
}

// Save courses

function saveCourses() {
  localStorage.setItem("courses", JSON.stringify(courses));
}

// Display courses

function renderCourses() {
  const search = document
    .getElementById("courseSearch")
    .value.trim()
    .toLowerCase();

  const level = document.getElementById("levelFilter").value;

  const filtered = courses.filter((course) => {
    const matchesSearch =
      course.name.toLowerCase().includes(search) ||
      course.teacher.toLowerCase().includes(search);

    const matchesLevel = level === "all" || course.level === level;

    return matchesSearch && matchesLevel;
  });

  coursesTable.innerHTML = "";

  filtered.forEach((course) => {
    const row = document.createElement("tr");

    const values = [
      course.id,
      course.name,
      course.level,
      course.teacher,
      course.day,
      `${course.startTime} تا ${course.endTime}`,
      `${course.enrolled || 0} از ${course.capacity}`,
    ];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    const actions = document.createElement("td");
    actions.className = "student-actions";

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "حذف";
    deleteBtn.onclick = () => deleteCourse(course.id);

    actions.appendChild(deleteBtn);
    row.appendChild(actions);

    coursesTable.appendChild(row);
  });

  document.getElementById("emptyCourses").style.display = filtered.length
    ? "none"
    : "block";

  document.getElementById("totalClasses").textContent = courses.length;

  document.getElementById("activeClasses").textContent = courses.filter(
    (c) => c.status === "فعال",
  ).length;

  document.getElementById("remainingSeats").textContent = courses.reduce(
    (sum, c) => sum + Math.max(0, c.capacity - (c.enrolled || 0)),
    0,
  );
}

// Register new course

courseForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const name = document.getElementById("courseName").value.trim();
  const level = document.getElementById("courseLevel").value;
  const book = document.getElementById("courseBook").value.trim();

  const teacherId = Number(document.getElementById("courseTeacher").value);

  const teachers = JSON.parse(localStorage.getItem("teachers")) || [];

  const selectedTeacher = teachers.find(
    (teacher) => Number(teacher.id) === teacherId,
  );

  const teacher = selectedTeacher ? selectedTeacher.name : "";

  const day = document.getElementById("courseDay").value;
  const startTime = document.getElementById("courseStart").value;
  const endTime = document.getElementById("courseEnd").value;

  const capacity = Number(document.getElementById("courseCapacity").value);

  const room = document.getElementById("courseRoom").value.trim();

  // Validate required fields

  if (
    !name ||
    !level ||
    !book ||
    !teacher ||
    !day ||
    !Number.isInteger(capacity) ||
    capacity < 1 ||
    capacity > 40
  ) {
    alert("لطفاً اطلاعات الزامی را به‌درستی وارد کنید.");
    return;
  }

  // Validate class time

  if (!startTime || !endTime || startTime >= endTime) {
    alert("ساعت شروع و پایان کلاس را درست وارد کنید.");
    return;
  }

  // Check teacher schedule conflict

  const hasConflict = courses.some((existingCourse) => {
    const sameTeacher = Number(existingCourse.teacherId) === teacherId;

    const sameDay = existingCourse.day === day;

    const overlaps =
      startTime < existingCourse.endTime && endTime > existingCourse.startTime;

    return sameTeacher && sameDay && overlaps;
  });

  if (hasConflict) {
    alert("این استاد در این روز و ساعت کلاس دیگری دارد.");
    return;
  }

  // Create course object

  const course = {
    id: courses.length
      ? Math.max(...courses.map((c) => Number(c.id) || 0)) + 1
      : 1001,

    name,
    level,
    book,
    teacherId,
    teacher,
    day,
    startTime,
    endTime,
    capacity,
    room,

    description: document.getElementById("courseDescription").value.trim(),

    enrolled: 0,
    status: "فعال",
  };

  // Save course

  courses.push(course);

  saveCourses();
  renderCourses();

  courseForm.reset();

  alert("کلاس با موفقیت ثبت شد.");
});

// Delete course

function deleteCourse(id) {
  if (!confirm("از حذف این کلاس مطمئن هستید؟")) return;

  courses = courses.filter((course) => course.id !== id);

  saveCourses();
  renderCourses();
}

// Search and filter

document
  .getElementById("courseSearch")
  .addEventListener("input", renderCourses);

document
  .getElementById("levelFilter")
  .addEventListener("change", renderCourses);

// Initial setup

loadTeachers();
renderCourses();
