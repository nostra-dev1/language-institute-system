const enrollmentForm = document.getElementById("enrollmentForm");
const studentSelect = document.getElementById("enrollmentStudent");
const courseSelect = document.getElementById("enrollmentCourse");
const enrollmentsTable = document.getElementById("enrollmentsTable");

let students = JSON.parse(localStorage.getItem("students")) || [];
let courses = JSON.parse(localStorage.getItem("courses")) || [];
let enrollments = JSON.parse(localStorage.getItem("enrollments")) || [];

function saveData() {
  localStorage.setItem("enrollments", JSON.stringify(enrollments));
  localStorage.setItem("courses", JSON.stringify(courses));
}

// Load students who have completed placement
function loadStudents() {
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
      (course.enrolled || 0) < course.capacity &&
      !alreadyEnrolled
    );
  });

  availableCourses.forEach((course) => {
    const option = document.createElement("option");
    option.value = course.id;
    option.textContent = `${course.name} | ${course.day} | ${course.startTime} تا ${course.endTime} | ظرفیت: ${course.capacity - (course.enrolled || 0)}`;
    courseSelect.appendChild(option);
  });

  courseSelect.disabled = availableCourses.length === 0;

  document.getElementById("enrollmentInfo").textContent =
    availableCourses.length
      ? `سطح زبان‌آموز: ${student.level} — ${availableCourses.length} کلاس مناسب پیدا شد.`
      : "کلاس مناسبی با ظرفیت خالی برای این زبان‌آموز پیدا نشد.";
}

// Display enrollment records
function renderEnrollments() {
  const search = document
    .getElementById("enrollmentSearch")
    .value.trim()
    .toLowerCase();

  const filtered = enrollments.filter(
    (enrollment) =>
      enrollment.studentName.toLowerCase().includes(search) ||
      enrollment.courseName.toLowerCase().includes(search) ||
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
      course.status === "فعال" && (course.enrolled || 0) < course.capacity,
  ).length;

  document.getElementById("remainingSeats").textContent = courses.reduce(
    (sum, course) =>
      sum + Math.max(0, course.capacity - (course.enrolled || 0)),
    0,
  );
}

// Register student in class
enrollmentForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const fileNumber = Number(studentSelect.value);
  const courseId = Number(courseSelect.value);

  const student = students.find((s) => Number(s.fileNumber) === fileNumber);

  const course = courses.find((c) => Number(c.id) === courseId);

  if (!student || !course) {
    alert("لطفاً زبان‌آموز و کلاس را انتخاب کنید.");
    return;
  }

  if (student.level !== course.level) {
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
    return;
  }

  if (course.status !== "فعال" || (course.enrolled || 0) >= course.capacity) {
    alert("این کلاس غیرفعال است یا ظرفیت آن تکمیل شده است.");
    loadCourses();
    renderEnrollments();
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
  course.enrolled = (course.enrolled || 0) + 1;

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
  if (!confirm("آیا از لغو ثبت‌نام مطمئن هستید؟")) return;

  const enrollment = enrollments.find((e) => e.id === id);

  if (enrollment) {
    const course = courses.find(
      (c) => Number(c.id) === Number(enrollment.courseId),
    );

    if (course) {
      course.enrolled = Math.max(0, (course.enrolled || 0) - 1);
    }
  }

  enrollments = enrollments.filter((e) => e.id !== id);

  saveData();
  loadCourses();
  renderEnrollments();
}

studentSelect.addEventListener("change", loadCourses);

document
  .getElementById("enrollmentSearch")
  .addEventListener("input", renderEnrollments);

loadStudents();
renderEnrollments();
