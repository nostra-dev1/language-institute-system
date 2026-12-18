/* =====================================
   LINGUA - ENROLLMENTS
===================================== */

// -------------------------------------
// 1. DOM Elements
// -------------------------------------

const enrollmentForm = document.getElementById("enrollmentForm");
const studentSelect = document.getElementById("enrollmentStudent");
const courseSelect = document.getElementById("enrollmentCourse");
const enrollmentsTable = document.getElementById("enrollmentsTable");

const enrollmentInfo = document.getElementById("enrollmentInfo");
const enrollmentSearch = document.getElementById("enrollmentSearch");
const emptyEnrollments = document.getElementById("emptyEnrollments");

const totalEnrollments = document.getElementById("totalEnrollments");
const availableClasses = document.getElementById("availableClasses");
const remainingSeats = document.getElementById("remainingSeats");

// -------------------------------------
// 2. Access Control
// -------------------------------------

const currentUser = (() => {
  try {
    return JSON.parse(localStorage.getItem("currentUser")) || {};
  } catch (error) {
    return {};
  }
})();

const allowedRoles = ["manager", "academic", "reception"];

const canManageEnrollments = allowedRoles.includes(currentUser.role);

if (!canManageEnrollments) {
  if (enrollmentForm) {
    enrollmentForm.style.display = "none";
  }

  if (enrollmentSearch) {
    enrollmentSearch.style.display = "none";
  }
}

// -------------------------------------
// 3. Data Management
// -------------------------------------

let students = [];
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
  students = getStorageData("students");
  courses = getStorageData("courses");
  enrollments = getStorageData("enrollments");
}

function saveData() {
  try {
    localStorage.setItem("enrollments", JSON.stringify(enrollments));
    localStorage.setItem("courses", JSON.stringify(courses));

    return true;
  } catch (error) {
    console.error("Error saving enrollment data:", error);
    alert("ذخیره اطلاعات با مشکل مواجه شد.");
    return false;
  }
}

// -------------------------------------
// 4. Helpers
// -------------------------------------

function normalizeDigits(value) {
  const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
  const arabicDigits = "٠١٢٣٤٥٦٧٨٩";

  return String(value ?? "")
    .replace(/[۰-۹]/g, (digit) => persianDigits.indexOf(digit))
    .replace(/[٠-٩]/g, (digit) => arabicDigits.indexOf(digit));
}

function normalizeText(value) {
  return String(value ?? "")
    .trim()
    .toLowerCase()
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک");
}

function getStudentName(student) {
  return `${student.firstName || ""} ${student.lastName || ""}`.trim();
}

function getCourseById(courseId) {
  return courses.find((course) => String(course.id) === String(courseId));
}

function getEnrollmentCount(courseId) {
  return enrollments.filter(
    (enrollment) => String(enrollment.courseId) === String(courseId),
  ).length;
}

function getRemainingCapacity(course) {
  const capacity = Number(course.capacity) || 0;

  return Math.max(0, capacity - getEnrollmentCount(course.id));
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("fa-IR");
}

// -------------------------------------
// 5. Time Helpers
// -------------------------------------

function timeToMinutes(time) {
  if (!time || !/^\d{2}:\d{2}$/.test(time)) {
    return null;
  }

  const [hours, minutes] = time.split(":").map(Number);

  if (
    !Number.isFinite(hours) ||
    !Number.isFinite(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }

  return hours * 60 + minutes;
}

// -------------------------------------
// 6. Schedule Conflict
// -------------------------------------

function hasScheduleConflict(fileNumber, newCourse) {
  const newStart = timeToMinutes(newCourse.startTime);
  const newEnd = timeToMinutes(newCourse.endTime);

  if (newStart === null || newEnd === null || newStart >= newEnd) {
    return true;
  }

  return enrollments.some((enrollment) => {
    if (
      String(enrollment.fileNumber) !== String(fileNumber) ||
      String(enrollment.courseId) === String(newCourse.id)
    ) {
      return false;
    }

    const existingCourse = getCourseById(enrollment.courseId);

    if (!existingCourse) {
      return false;
    }

    if (existingCourse.day !== newCourse.day) {
      return false;
    }

    const oldStart = timeToMinutes(existingCourse.startTime);
    const oldEnd = timeToMinutes(existingCourse.endTime);

    if (oldStart === null || oldEnd === null || oldStart >= oldEnd) {
      return false;
    }

    return newStart < oldEnd && oldStart < newEnd;
  });
}

// -------------------------------------
// 7. Load Students
// -------------------------------------

function loadStudents() {
  if (!studentSelect) return;

  loadData();

  const previousValue = studentSelect.value;

  studentSelect.innerHTML = '<option value="">انتخاب زبان‌آموز</option>';

  const eligibleStudents = students
    .filter(
      (student) =>
        student.fileNumber && student.level && student.level !== "تعیین‌نشده",
    )
    .sort((a, b) => getStudentName(a).localeCompare(getStudentName(b), "fa"));

  eligibleStudents.forEach((student) => {
    const option = document.createElement("option");

    option.value = student.fileNumber;
    option.textContent = `${getStudentName(student)} - سطح ${student.level}`;

    studentSelect.appendChild(option);
  });

  if (
    previousValue &&
    eligibleStudents.some(
      (student) => String(student.fileNumber) === previousValue,
    )
  ) {
    studentSelect.value = previousValue;
  }
}

// -------------------------------------
// 8. Load Suitable Courses
// -------------------------------------

function loadCourses() {
  if (!courseSelect || !studentSelect) return;

  loadData();

  const fileNumber = studentSelect.value;

  const student = students.find(
    (item) => String(item.fileNumber) === String(fileNumber),
  );

  courseSelect.innerHTML = '<option value="">انتخاب کلاس</option>';

  courseSelect.disabled = true;

  if (!student) {
    if (enrollmentInfo) {
      enrollmentInfo.textContent = "ابتدا زبان‌آموز را انتخاب کنید.";
    }

    return;
  }

  const suitableCourses = courses.filter((course) => {
    const correctLevel = course.level === student.level;

    const active = course.status === "فعال";

    const hasCapacity = getRemainingCapacity(course) > 0;

    const alreadyEnrolled = enrollments.some(
      (enrollment) =>
        String(enrollment.fileNumber) === String(fileNumber) &&
        String(enrollment.courseId) === String(course.id),
    );

    const scheduleConflict = hasScheduleConflict(fileNumber, course);

    return (
      correctLevel &&
      active &&
      hasCapacity &&
      !alreadyEnrolled &&
      !scheduleConflict
    );
  });

  suitableCourses.forEach((course) => {
    const option = document.createElement("option");

    option.value = course.id;

    option.textContent =
      `${course.name} | ${course.day} | ` +
      `${course.startTime} تا ${course.endTime} | ` +
      `ظرفیت باقی‌مانده: ${formatNumber(getRemainingCapacity(course))}`;

    courseSelect.appendChild(option);
  });

  courseSelect.disabled = suitableCourses.length === 0;

  if (enrollmentInfo) {
    enrollmentInfo.textContent = suitableCourses.length
      ? `سطح زبان‌آموز: ${student.level} — ` +
        `${formatNumber(suitableCourses.length)} کلاس مناسب پیدا شد.`
      : "کلاس مناسبی با ظرفیت خالی و زمان‌بندی مناسب پیدا نشد.";
  }
}

// -------------------------------------
// 9. Render Enrollments
// -------------------------------------

function renderEnrollments() {
  if (!enrollmentsTable) return;

  loadData();

  const search = normalizeText(normalizeDigits(enrollmentSearch?.value || ""));

  const filtered = enrollments.filter((enrollment) => {
    const studentName = normalizeText(enrollment.studentName);
    const courseName = normalizeText(enrollment.courseName);
    const fileNumber = normalizeDigits(enrollment.fileNumber);

    return (
      studentName.includes(search) ||
      courseName.includes(search) ||
      fileNumber.includes(search)
    );
  });

  enrollmentsTable.innerHTML = "";

  filtered
    .slice()
    .reverse()
    .forEach((enrollment) => {
      const row = document.createElement("tr");

      const values = [
        enrollment.fileNumber,
        enrollment.studentName,
        enrollment.courseName,
        enrollment.level,
        enrollment.teacher,
        enrollment.date,
      ];

      values.forEach((value) => {
        const cell = document.createElement("td");

        cell.textContent = value || "-";

        row.appendChild(cell);
      });

      const actions = document.createElement("td");

      if (canManageEnrollments) {
        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.className = "delete-btn";
        deleteButton.textContent = "لغو ثبت‌نام";

        deleteButton.addEventListener("click", () => {
          cancelEnrollment(enrollment.id);
        });

        actions.appendChild(deleteButton);
      } else {
        actions.textContent = "-";
      }

      row.appendChild(actions);

      enrollmentsTable.appendChild(row);
    });

  if (emptyEnrollments) {
    emptyEnrollments.style.display = filtered.length ? "none" : "block";
  }

  if (totalEnrollments) {
    totalEnrollments.textContent = formatNumber(enrollments.length);
  }

  const activeCourses = courses.filter((course) => course.status === "فعال");

  if (availableClasses) {
    availableClasses.textContent = formatNumber(
      activeCourses.filter((course) => getRemainingCapacity(course) > 0).length,
    );
  }

  if (remainingSeats) {
    const totalSeats = activeCourses.reduce(
      (sum, course) => sum + getRemainingCapacity(course),
      0,
    );

    remainingSeats.textContent = formatNumber(totalSeats);
  }
}

// -------------------------------------
// 10. Register Enrollment
// -------------------------------------

function registerEnrollment(event) {
  event.preventDefault();

  if (!canManageEnrollments) {
    alert("شما اجازه ثبت‌نام در کلاس را ندارید.");
    return;
  }

  loadData();

  const fileNumber = studentSelect.value;
  const courseId = courseSelect.value;

  const student = students.find(
    (item) => String(item.fileNumber) === String(fileNumber),
  );

  const course = getCourseById(courseId);

  if (!student || !course) {
    alert("لطفاً زبان‌آموز و کلاس را انتخاب کنید.");
    return;
  }

  if (
    !student.level ||
    student.level === "تعیین‌نشده" ||
    student.level !== course.level
  ) {
    alert("سطح زبان‌آموز با سطح کلاس مطابقت ندارد.");
    return;
  }

  const duplicate = enrollments.some(
    (enrollment) =>
      String(enrollment.fileNumber) === String(fileNumber) &&
      String(enrollment.courseId) === String(courseId),
  );

  if (duplicate) {
    alert("این زبان‌آموز قبلاً در این کلاس ثبت‌نام شده است.");
    loadCourses();
    return;
  }

  if (course.status !== "فعال") {
    alert("این کلاس غیرفعال است.");
    loadCourses();
    return;
  }

  if (getRemainingCapacity(course) <= 0) {
    alert("ظرفیت این کلاس تکمیل شده است.");
    loadCourses();
    renderEnrollments();
    return;
  }

  if (hasScheduleConflict(fileNumber, course)) {
    alert("این زبان‌آموز در این روز و ساعت کلاس دیگری دارد.");
    return;
  }

  const enrollment = {
    id: Date.now(),

    studentId: student.id,
    fileNumber: student.fileNumber,

    studentName: getStudentName(student),

    courseId: course.id,
    courseName: course.name,
    level: course.level,
    teacher: course.teacher || "",

    date: new Date().toLocaleDateString("fa-IR"),
  };

  enrollments.push(enrollment);

  course.enrolled = getEnrollmentCount(course.id);

  if (!saveData()) {
    enrollments.pop();
    return;
  }

  enrollmentForm.reset();

  courseSelect.innerHTML =
    '<option value="">ابتدا زبان‌آموز را انتخاب کنید</option>';

  courseSelect.disabled = true;

  if (enrollmentInfo) {
    enrollmentInfo.textContent =
      "ابتدا زبان‌آموز را انتخاب کنید تا کلاس‌های مناسب نمایش داده شوند.";
  }

  loadStudents();
  renderEnrollments();

  alert("ثبت‌نام با موفقیت انجام شد.");
}

// -------------------------------------
// 11. Cancel Enrollment
// -------------------------------------

function cancelEnrollment(id) {
  if (!canManageEnrollments) {
    alert("شما اجازه لغو ثبت‌نام را ندارید.");
    return;
  }

  const confirmed = confirm(
    "آیا از لغو ثبت‌نام مطمئن هستید؟\n" +
      "سوابق مالی مرتبط به‌صورت خودکار حذف نخواهند شد.",
  );

  if (!confirmed) return;

  loadData();

  const enrollment = enrollments.find((item) => String(item.id) === String(id));

  if (!enrollment) {
    alert("ثبت‌نام موردنظر پیدا نشد.");
    renderEnrollments();
    return;
  }

  const oldEnrollments = [...enrollments];

  const course = getCourseById(enrollment.courseId);

  enrollments = enrollments.filter((item) => String(item.id) !== String(id));

  if (course) {
    course.enrolled = getEnrollmentCount(course.id);
  }

  if (!saveData()) {
    enrollments = oldEnrollments;
    return;
  }

  loadStudents();
  loadCourses();
  renderEnrollments();

  alert("ثبت‌نام با موفقیت لغو شد.");
}

// -------------------------------------
// 12. Event Listeners
// -------------------------------------

if (enrollmentForm) {
  enrollmentForm.addEventListener("submit", registerEnrollment);
}

if (studentSelect) {
  studentSelect.addEventListener("change", loadCourses);
}

if (enrollmentSearch) {
  enrollmentSearch.addEventListener("input", renderEnrollments);
}

// -------------------------------------
// 13. Storage Synchronization
// -------------------------------------

window.addEventListener("storage", function (event) {
  const relevantKeys = ["students", "courses", "enrollments"];

  if (relevantKeys.includes(event.key) || event.key === null) {
    loadStudents();
    loadCourses();
    renderEnrollments();
  }
});

// -------------------------------------
// 14. Initial Load
// -------------------------------------

loadData();
loadStudents();
renderEnrollments();
