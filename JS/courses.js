/* =====================================
   LINGUA - COURSE & CLASS MANAGEMENT
===================================== */

// -------------------------------------
// 1. HTML Elements
// -------------------------------------

const courseForm = document.getElementById("courseForm");
const coursesTable = document.getElementById("coursesTable");

const courseSearch = document.getElementById("courseSearch");
const levelFilter = document.getElementById("levelFilter");

const emptyCourses = document.getElementById("emptyCourses");

// -------------------------------------
// 2. User Permissions
// -------------------------------------

let currentUser = null;

try {
  currentUser = JSON.parse(localStorage.getItem("currentUser"));
} catch (error) {
  currentUser = null;
}

const canManageCourses = ["manager", "academic"].includes(currentUser?.role);

// -------------------------------------
// 3. Storage Helpers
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

let courses = getStorageData("courses");
let teachers = getStorageData("teachers");
let enrollments = getStorageData("enrollments");

function saveCourses() {
  try {
    localStorage.setItem("courses", JSON.stringify(courses));
    return true;
  } catch (error) {
    console.error("Error saving courses:", error);
    alert("ذخیره اطلاعات کلاس انجام نشد.");
    return false;
  }
}

// -------------------------------------
// 4. Helpers
// -------------------------------------

function normalizeText(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

function normalizeDigits(value) {
  const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
  const arabicDigits = "٠١٢٣٤٥٦٧٨٩";

  return String(value ?? "")
    .replace(/[۰-۹]/g, (digit) => persianDigits.indexOf(digit))
    .replace(/[٠-٩]/g, (digit) => arabicDigits.indexOf(digit));
}

function getTeacherById(id) {
  return teachers.find(
    (teacher) =>
      String(teacher.id) === String(id) ||
      String(teacher.teacherId) === String(id),
  );
}

function hasTimeOverlap(start1, end1, start2, end2) {
  return start1 < end2 && end1 > start2;
}

function getEnrolledCount(course) {
  const actualCount = enrollments.filter(
    (enrollment) => String(enrollment.courseId) === String(course.id),
  ).length;

  return Math.max(Number(course.enrolled) || 0, actualCount);
}

// -------------------------------------
// 5. Load Teachers
// -------------------------------------

function loadTeachers() {
  const teacherSelect = document.getElementById("courseTeacher");

  if (!teacherSelect) return;

  teachers = getStorageData("teachers");

  const selectedValue = teacherSelect.value;

  teacherSelect.innerHTML = '<option value="">انتخاب استاد</option>';

  teachers
    .filter((teacher) => teacher.status === "فعال")
    .forEach((teacher) => {
      const option = document.createElement("option");

      option.value = teacher.id;
      option.textContent = teacher.name;

      teacherSelect.appendChild(option);
    });

  if (
    [...teacherSelect.options].some((option) => option.value === selectedValue)
  ) {
    teacherSelect.value = selectedValue;
  }
}

// -------------------------------------
// 6. Statistics
// -------------------------------------

function renderStatistics() {
  document.getElementById("totalClasses").textContent =
    courses.length.toLocaleString("fa-IR");

  document.getElementById("activeClasses").textContent = courses
    .filter((course) => course.status === "فعال")
    .length.toLocaleString("fa-IR");

  const remainingSeats = courses
    .filter((course) => course.status === "فعال")
    .reduce((sum, course) => {
      return (
        sum + Math.max(0, Number(course.capacity) - getEnrolledCount(course))
      );
    }, 0);

  document.getElementById("remainingSeats").textContent =
    remainingSeats.toLocaleString("fa-IR");
}

// -------------------------------------
// 7. Render Courses
// -------------------------------------

function renderCourses() {
  if (!coursesTable) return;

  courses = getStorageData("courses");
  enrollments = getStorageData("enrollments");

  const search = normalizeText(courseSearch?.value);
  const normalizedSearch = normalizeDigits(search);

  const level = levelFilter?.value || "all";

  const filtered = courses.filter((course) => {
    const matchesSearch =
      normalizeText(course.name).includes(search) ||
      normalizeText(course.teacher).includes(search) ||
      normalizeDigits(course.id).includes(normalizedSearch);

    const matchesLevel = level === "all" || course.level === level;

    return matchesSearch && matchesLevel;
  });

  coursesTable.innerHTML = "";

  if (emptyCourses) {
    emptyCourses.style.display = filtered.length ? "none" : "block";

    emptyCourses.textContent = courses.length
      ? "کلاسی مطابق جست‌وجوی شما پیدا نشد."
      : "هنوز کلاسی ثبت نشده است.";
  }

  filtered.forEach((course) => {
    const row = document.createElement("tr");

    const values = [
      course.id,
      course.name,
      course.level,
      course.teacher,
      course.day,
      `${course.startTime} تا ${course.endTime}`,
      `${getEnrolledCount(course)} از ${course.capacity}`,
    ];

    values.forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value ?? "-";
      row.appendChild(cell);
    });

    const actions = document.createElement("td");
    actions.className = "student-actions";

    if (canManageCourses) {
      const deleteBtn = document.createElement("button");

      deleteBtn.type = "button";
      deleteBtn.className = "delete-btn";
      deleteBtn.textContent = "حذف";

      deleteBtn.addEventListener("click", () => {
        deleteCourse(course.id);
      });

      actions.appendChild(deleteBtn);
    } else {
      actions.textContent = "-";
    }

    row.appendChild(actions);
    coursesTable.appendChild(row);
  });

  renderStatistics();
}

// -------------------------------------
// 8. Check Schedule Conflicts
// -------------------------------------

function hasScheduleConflict(courseData) {
  return courses.some((existingCourse) => {
    if (existingCourse.status !== "فعال") return false;

    const sameDay = existingCourse.day === courseData.day;

    if (!sameDay) return false;

    const overlaps = hasTimeOverlap(
      courseData.startTime,
      courseData.endTime,
      existingCourse.startTime,
      existingCourse.endTime,
    );

    if (!overlaps) return false;

    const sameTeacher =
      String(existingCourse.teacherId) === String(courseData.teacherId);

    const sameRoom =
      normalizeText(existingCourse.room) === normalizeText(courseData.room);

    return sameTeacher || sameRoom;
  });
}

// -------------------------------------
// 9. Submit Course Form
// -------------------------------------

if (courseForm) {
  courseForm.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!canManageCourses) {
      alert("شما اجازه مدیریت کلاس‌ها را ندارید.");
      return;
    }

    const name = document.getElementById("courseName").value.trim();

    const level = document.getElementById("courseLevel").value;

    const book = document.getElementById("courseBook").value.trim();

    const teacherId = document.getElementById("courseTeacher").value;

    const day = document.getElementById("courseDay").value;

    const startTime = document.getElementById("courseStart").value;

    const endTime = document.getElementById("courseEnd").value;

    const capacityValue = document.getElementById("courseCapacity").value;

    const capacity = Number(capacityValue);

    const tuitionValue = document.getElementById("courseTuition").value;
    const tuition = Number(tuitionValue);

    const room = document.getElementById("courseRoom").value.trim();

    const description = document
      .getElementById("courseDescription")
      .value.trim();

    teachers = getStorageData("teachers");

    const selectedTeacher = getTeacherById(teacherId);

    if (
      !name ||
      !level ||
      !book ||
      !teacherId ||
      !selectedTeacher ||
      selectedTeacher.status !== "فعال" ||
      !day ||
      !room ||
      !capacityValue ||
      !Number.isInteger(capacity) ||
      capacity < 1 ||
      capacity > 40 ||
      !tuitionValue ||
      !Number.isFinite(tuition) ||
      tuition <= 0
    ) {
      alert("لطفاً اطلاعات الزامی را به‌درستی وارد کنید.");
      return;
    }

    if (!startTime || !endTime || startTime >= endTime) {
      alert("ساعت شروع و پایان کلاس را درست وارد کنید.");
      return;
    }

    courses = getStorageData("courses");

    if (
      hasScheduleConflict({
        teacherId,
        day,
        startTime,
        endTime,
        room,
      })
    ) {
      alert("استاد یا اتاق انتخاب‌شده در این روز و ساعت کلاس دیگری دارد.");
      return;
    }

    const nextId = courses.length
      ? Math.max(...courses.map((course) => Number(course.id) || 0)) + 1
      : 1001;

    const course = {
      id: nextId,
      name,
      level,
      book,
      teacherId,
      teacher: selectedTeacher.name,
      day,
      startTime,
      endTime,
      capacity,
      room,
      description,
      tuition,
      enrolled: 0,
      status: "فعال",
    };

    courses.push(course);

    if (!saveCourses()) {
      courses.pop();
      return;
    }

    courseForm.reset();

    loadTeachers();
    renderCourses();

    alert("کلاس با موفقیت ثبت شد.");
  });
}

// -------------------------------------
// 10. Delete Course
// -------------------------------------

function deleteCourse(id) {
  if (!canManageCourses) {
    alert("شما اجازه حذف کلاس را ندارید.");
    return;
  }

  courses = getStorageData("courses");
  enrollments = getStorageData("enrollments");

  const course = courses.find((item) => String(item.id) === String(id));

  if (!course) return;

  const hasEnrollments = enrollments.some(
    (enrollment) => String(enrollment.courseId) === String(id),
  );

  if (hasEnrollments) {
    alert(
      "این کلاس زبان‌آموز ثبت‌نام‌شده دارد. ابتدا وضعیت ثبت‌نام‌ها را مشخص کنید.",
    );
    return;
  }

  if (!confirm("از حذف این کلاس مطمئن هستید؟")) return;

  const previousCourses = [...courses];

  courses = courses.filter((item) => String(item.id) !== String(id));

  if (!saveCourses()) {
    courses = previousCourses;
    return;
  }

  renderCourses();

  alert("کلاس با موفقیت حذف شد.");
}

// -------------------------------------
// 11. Search And Filter
// -------------------------------------

courseSearch?.addEventListener("input", renderCourses);

levelFilter?.addEventListener("change", renderCourses);

// -------------------------------------
// 12. Permissions UI
// -------------------------------------

if (!canManageCourses && courseForm) {
  const formSection = courseForm.closest(".content-section");

  if (formSection) {
    formSection.style.display = "none";
  }
}

// -------------------------------------
// 13. Storage Events
// -------------------------------------

window.addEventListener("storage", (event) => {
  if (
    event.key === "teachers" ||
    event.key === "courses" ||
    event.key === "enrollments" ||
    event.key === null
  ) {
    courses = getStorageData("courses");
    teachers = getStorageData("teachers");
    enrollments = getStorageData("enrollments");

    loadTeachers();
    renderCourses();
  }
});

// -------------------------------------
// 14. Initial Setup
// -------------------------------------

loadTeachers();
renderCourses();
