const enrollmentForm = document.getElementById("enrollmentForm");
const studentSelect = document.getElementById("enrollmentStudent");
const courseSelect = document.getElementById("enrollmentCourse");
const enrollmentsTable = document.getElementById("enrollmentsTable");

let students = [];
let courses = [];
let enrollments = [];

// Load data
function loadData() {
  students = JSON.parse(localStorage.getItem("students")) || [];
  courses = JSON.parse(localStorage.getItem("courses")) || [];
  enrollments = JSON.parse(localStorage.getItem("enrollments")) || [];
}

// Save data
function saveData() {
  localStorage.setItem("enrollments", JSON.stringify(enrollments));
  localStorage.setItem("courses", JSON.stringify(courses));
}

// Convert time to minutes
function timeToMinutes(time) {
  if (!time || !time.includes(":")) return null;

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

// Check student schedule conflicts
function hasScheduleConflict(fileNumber, newCourse) {
  const newStart = timeToMinutes(newCourse.startTime);
  const newEnd = timeToMinutes(newCourse.endTime);

  if (newStart === null || newEnd === null || newStart >= newEnd) {
    return false;
  }

  return enrollments.some((enrollment) => {
    if (Number(enrollment.fileNumber) !== Number(fileNumber)) {
      return false;
    }

    const existingCourse = courses.find(
      (course) => Number(course.id) === Number(enrollment.courseId),
    );

    if (!existingCourse || existingCourse.day !== newCourse.day) {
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

// Load students who have completed placement
function loadStudents() {
  loadData();

  studentSelect.innerHTML = '<option value="">انتخاب زبان‌آموز</option>';

  students
    .filter((student) => student.level && student.level !== "تعیین‌نشده")
    .forEach((student) => {
      const option = document.createElement("option");

      option.value = student.fileNumber;
      option.textContent = `${student.firstName} ${student.lastName} - سطح ${student.level}`;

      studentSelect.appendChild(option);
    });
}

// Load suitable classes for selected student
function loadCourses() {
  loadData();

  const fileNumber = Number(studentSelect.value);

  const student = students.find((s) => Number(s.fileNumber) === fileNumber);

  courseSelect.innerHTML = '<option value="">انتخاب کلاس</option>';

  courseSelect.disabled = true;

  if (!student) {
    document.getElementById("enrollmentInfo").textContent =
      "ابتدا زبان‌آموز را انتخاب کن.";
    return;
  }

  const availableCourses = courses.filter((course) => {
    const alreadyEnrolled = enrollments.some(
      (enrollment) =>
        Number(enrollment.fileNumber) === fileNumber &&
        Number(enrollment.courseId) === Number(course.id),
    );

    return (
      course.level === student.level &&
      course.status === "فعال" &&
      (Number(course.enrolled) || 0) < Number(course.capacity) &&
      !alreadyEnrolled &&
      !hasScheduleConflict(fileNumber, course)
    );
  });

  availableCourses.forEach((course) => {
    const option = document.createElement("option");

    option.value = course.id;
    option.textContent = `${course.name} | ${course.day} | ${course.startTime} تا ${course.endTime} | ظرفیت: ${
      course.capacity - (course.enrolled || 0)
    }`;

    courseSelect.appendChild(option);
  });

  courseSelect.disabled = availableCourses.length === 0;

  document.getElementById("enrollmentInfo").textContent =
    availableCourses.length
      ? `سطح زبان‌آموز: ${student.level} — ${availableCourses.length} کلاس مناسب پیدا شد.`
      : "کلاس مناسبی با ظرفیت خالی و زمان‌بندی مناسب برای این زبان‌آموز پیدا نشد.";
}

// Display enrollment records
function renderEnrollments() {
  loadData();

  const search = document
    .getElementById("enrollmentSearch")
    .value.trim()
    .toLowerCase();

  const filtered = enrollments.filter(
    (enrollment) =>
      (enrollment.studentName || "").toLowerCase().includes(search) ||
      (enrollment.courseName || "").toLowerCase().includes(search) ||
      String(enrollment.fileNumber).includes(search),
  );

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
      const deleteBtn = document.createElement("button");

      deleteBtn.className = "delete-btn";
      deleteBtn.textContent = "لغو ثبت‌نام";
      deleteBtn.onclick = () => cancelEnrollment(enrollment.id);

      actions.appendChild(deleteBtn);
      row.appendChild(actions);

      enrollmentsTable.appendChild(row);
    });

  document.getElementById("emptyEnrollments").style.display = filtered.length
    ? "none"
    : "block";

  document.getElementById("totalEnrollments").textContent = enrollments.length;

  document.getElementById("availableClasses").textContent = courses.filter(
    (course) =>
      course.status === "فعال" &&
      (Number(course.enrolled) || 0) < Number(course.capacity),
  ).length;

  document.getElementById("remainingSeats").textContent = courses.reduce(
    (sum, course) =>
      sum +
      Math.max(0, Number(course.capacity) - (Number(course.enrolled) || 0)),
    0,
  );
}

// Register student in class
enrollmentForm.addEventListener("submit", function (event) {
  event.preventDefault();

  loadData();

  const fileNumber = Number(studentSelect.value);
  const courseId = Number(courseSelect.value);

  const student = students.find((s) => Number(s.fileNumber) === fileNumber);

  const course = courses.find((c) => Number(c.id) === courseId);

  if (!student || !course) {
    alert("لطفاً زبان‌آموز و کلاس را انتخاب کنید.");
    return;
  }

  if (!student.level || student.level !== course.level) {
    alert("سطح زبان‌آموز با سطح کلاس مطابقت ندارد.");
    return;
  }

  const duplicate = enrollments.some(
    (enrollment) =>
      Number(enrollment.fileNumber) === fileNumber &&
      Number(enrollment.courseId) === courseId,
  );

  if (duplicate) {
    alert("این زبان‌آموز قبلاً در این کلاس ثبت‌نام شده است.");
    loadCourses();
    return;
  }

  if (
    course.status !== "فعال" ||
    (Number(course.enrolled) || 0) >= Number(course.capacity)
  ) {
    alert("این کلاس غیرفعال است یا ظرفیت آن تکمیل شده است.");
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
    fileNumber: student.fileNumber,
    studentName: `${student.firstName} ${student.lastName}`,
    courseId: course.id,
    courseName: course.name,
    level: course.level,
    teacher: course.teacher,
    date: new Date().toLocaleDateString("fa-IR"),
  };

  enrollments.push(enrollment);

  course.enrolled = (Number(course.enrolled) || 0) + 1;

  saveData();

  enrollmentForm.reset();
  courseSelect.disabled = true;

  document.getElementById("enrollmentInfo").textContent =
    "ابتدا زبان‌آموز را انتخاب کن تا کلاس‌های مناسب نمایش داده شوند.";

  loadStudents();
  renderEnrollments();

  alert("ثبت‌نام با موفقیت انجام شد.");
});

// Cancel enrollment
function cancelEnrollment(id) {
  if (!confirm("آیا از لغو ثبت‌نام مطمئن هستید؟")) {
    return;
  }

  loadData();

  const enrollment = enrollments.find((e) => Number(e.id) === Number(id));

  if (enrollment) {
    const course = courses.find(
      (c) => Number(c.id) === Number(enrollment.courseId),
    );

    if (course) {
      course.enrolled = Math.max(0, (Number(course.enrolled) || 0) - 1);
    }
  }

  enrollments = enrollments.filter((e) => Number(e.id) !== Number(id));

  saveData();

  loadStudents();
  loadCourses();
  renderEnrollments();
}

// Event listeners
studentSelect.addEventListener("change", loadCourses);

document
  .getElementById("enrollmentSearch")
  .addEventListener("input", renderEnrollments);

// Initial load
loadData();
loadStudents();
renderEnrollments();
