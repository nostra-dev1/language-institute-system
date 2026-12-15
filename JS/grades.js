/* =====================================
   LINGUA - GRADES MANAGEMENT
===================================== */

// -------------------------------------
// Load Data
// -------------------------------------

const gradeForm = document.getElementById("gradeForm");
const courseSelect = document.getElementById("gradeCourse");
const studentSelect = document.getElementById("gradeStudent");
const gradesTable = document.getElementById("gradesTable");

let courses = JSON.parse(localStorage.getItem("courses")) || [];
let enrollments = JSON.parse(localStorage.getItem("enrollments")) || [];
let grades = JSON.parse(localStorage.getItem("grades")) || [];

const weights = {
  quiz: 0.15,
  midterm: 0.25,
  final: 0.4,
  activity: 0.2,
};

// -------------------------------------
// Helpers
// -------------------------------------

function saveGrades() {
  localStorage.setItem("grades", JSON.stringify(grades));
}

function calculateAverage(quiz, midterm, final, activity) {
  return (
    quiz * weights.quiz +
    midterm * weights.midterm +
    final * weights.final +
    activity * weights.activity
  );
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("fa-IR");
}

// -------------------------------------
// Load Courses
// -------------------------------------

function loadCourses() {
  courseSelect.innerHTML = '<option value="">انتخاب کلاس</option>';

  courses.forEach((course) => {
    const hasStudents = enrollments.some(
      (e) => String(e.courseId) === String(course.id),
    );

    if (!hasStudents) return;

    const option = document.createElement("option");
    option.value = course.id;
    option.textContent = `${course.name} - ${course.level || ""}`;

    courseSelect.appendChild(option);
  });
}

// -------------------------------------
// Load Students
// -------------------------------------

function loadStudents() {
  const courseId = courseSelect.value;

  studentSelect.innerHTML = '<option value="">انتخاب زبان‌آموز</option>';

  studentSelect.disabled = true;

  if (!courseId) return;

  const classStudents = enrollments.filter(
    (e) => String(e.courseId) === String(courseId),
  );

  classStudents.forEach((student) => {
    const option = document.createElement("option");

    option.value = student.fileNumber;
    option.textContent = student.studentName;

    studentSelect.appendChild(option);
  });

  studentSelect.disabled = classStudents.length === 0;
}

// -------------------------------------
// Average Preview
// -------------------------------------

function updateAverage() {
  const fields = ["quizGrade", "midtermGrade", "finalGrade", "activityGrade"];

  const values = fields.map((id) => document.getElementById(id).value);

  const preview = document.getElementById("finalAverage");

  if (values.some((value) => value === "")) {
    preview.textContent = "-";
    return;
  }

  const numbers = values.map(Number);

  if (
    numbers.some(
      (number) => !Number.isFinite(number) || number < 0 || number > 100,
    )
  ) {
    preview.textContent = "نامعتبر";
    return;
  }

  preview.textContent = calculateAverage(
    numbers[0],
    numbers[1],
    numbers[2],
    numbers[3],
  ).toFixed(2);
}

// -------------------------------------
// Render Grades
// -------------------------------------

function renderGrades() {
  const searchInput = document.getElementById("gradeSearch");

  const search = searchInput ? searchInput.value.trim().toLowerCase() : "";

  gradesTable.innerHTML = "";

  const filtered = grades.filter(
    (grade) =>
      String(grade.studentName || "")
        .toLowerCase()
        .includes(search) ||
      String(grade.courseName || "")
        .toLowerCase()
        .includes(search),
  );

  filtered.forEach((grade) => {
    const average = Number(grade.finalAverage ?? grade.average ?? 0);

    const approved = grade.approved === true;

    const row = document.createElement("tr");

    const values = [
      grade.studentName || "-",
      grade.courseName || "-",
      grade.quiz ?? "-",
      grade.midterm ?? "-",
      grade.final ?? "-",
      grade.activity ?? "-",
      average.toFixed(2),
      average >= 70 ? "قبول" : "مردود",
      approved ? "تأیید شده" : "در انتظار تأیید",
    ];

    values.forEach((value, index) => {
      const cell = document.createElement("td");

      cell.textContent = value;

      if (index === 8 && !approved) {
        const approveBtn = document.createElement("button");

        approveBtn.className = "edit-btn";
        approveBtn.textContent = "تأیید";

        approveBtn.addEventListener("click", () => {
          approveGrade(grade.id);
        });

        cell.textContent = "";
        cell.appendChild(approveBtn);
      }

      row.appendChild(cell);
    });

    gradesTable.appendChild(row);
  });

  const emptyGrades = document.getElementById("emptyGrades");

  if (emptyGrades) {
    emptyGrades.style.display = filtered.length ? "none" : "block";
  }

  const totalGrades = document.getElementById("totalGrades");
  const passedStudents = document.getElementById("passedStudents");
  const pendingGrades = document.getElementById("pendingGrades");

  if (totalGrades) {
    totalGrades.textContent = formatNumber(grades.length);
  }

  if (passedStudents) {
    passedStudents.textContent = formatNumber(
      grades.filter((grade) => {
        const average = Number(grade.finalAverage ?? grade.average ?? 0);

        return grade.approved === true && average >= 70;
      }).length,
    );
  }

  if (pendingGrades) {
    pendingGrades.textContent = formatNumber(
      grades.filter((grade) => grade.approved !== true).length,
    );
  }
}

// -------------------------------------
// Save Grade
// -------------------------------------

gradeForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const courseId = courseSelect.value;
  const fileNumber = studentSelect.value;

  const course = courses.find((c) => String(c.id) === String(courseId));

  const enrollment = enrollments.find(
    (e) =>
      String(e.courseId) === String(courseId) &&
      String(e.fileNumber) === String(fileNumber),
  );

  if (!course || !enrollment) {
    alert("لطفاً کلاس و زبان‌آموز را انتخاب کنید.");
    return;
  }

  const quiz = Number(document.getElementById("quizGrade").value);
  const midterm = Number(document.getElementById("midtermGrade").value);
  const finalExam = Number(document.getElementById("finalGrade").value);
  const activity = Number(document.getElementById("activityGrade").value);

  const values = [quiz, midterm, finalExam, activity];

  if (
    values.some(
      (number) => !Number.isFinite(number) || number < 0 || number > 100,
    )
  ) {
    alert("تمام نمرات باید بین صفر تا صد باشند.");
    return;
  }

  const average = calculateAverage(quiz, midterm, finalExam, activity);

  const existingIndex = grades.findIndex(
    (grade) =>
      String(grade.courseId) === String(courseId) &&
      String(grade.fileNumber || grade.studentFileNumber) ===
        String(fileNumber),
  );

  const existingGrade = existingIndex >= 0 ? grades[existingIndex] : null;

  const grade = {
    id: existingGrade ? existingGrade.id : Date.now(),

    courseId,
    fileNumber,
    studentFileNumber: fileNumber,

    studentName: enrollment.studentName,
    courseName: course.name,

    quiz,
    midterm,
    final: finalExam,
    activity,

    average,
    finalAverage: average,

    notes: document.getElementById("gradeNotes").value.trim(),

    approved: false,
    status: "در انتظار تأیید",

    updatedAt: new Date().toISOString(),
  };

  if (existingIndex >= 0) {
    grades[existingIndex] = grade;
  } else {
    grades.push(grade);
  }

  saveGrades();

  gradeForm.reset();

  studentSelect.disabled = true;
  document.getElementById("finalAverage").textContent = "-";

  renderGrades();

  alert("نمرات با موفقیت ثبت شد و برای تأیید آماده است.");
});

// -------------------------------------
// Approve Grade
// -------------------------------------

function approveGrade(id) {
  const grade = grades.find((item) => String(item.id) === String(id));

  if (!grade) return;

  grade.approved = true;
  grade.status = "تأیید شده";

  saveGrades();
  renderGrades();
}

// -------------------------------------
// Event Listeners
// -------------------------------------

["quizGrade", "midtermGrade", "finalGrade", "activityGrade"].forEach((id) => {
  document.getElementById(id).addEventListener("input", updateAverage);
});

courseSelect.addEventListener("change", loadStudents);

const gradeSearch = document.getElementById("gradeSearch");

if (gradeSearch) {
  gradeSearch.addEventListener("input", renderGrades);
}

// -------------------------------------
// Initialize
// -------------------------------------

loadCourses();
renderGrades();
