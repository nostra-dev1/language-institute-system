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

function calculateAverage(quiz, midterm, final, activity) {
  return (
    quiz * weights.quiz +
    midterm * weights.midterm +
    final * weights.final +
    activity * weights.activity
  );
}

function loadCourses() {
  courseSelect.innerHTML = '<option value="">انتخاب کلاس</option>';

  courses.forEach((course) => {
    const hasStudents = enrollments.some(
      (e) => Number(e.courseId) === Number(course.id),
    );

    if (!hasStudents) return;

    const option = document.createElement("option");
    option.value = course.id;
    option.textContent = `${course.name} - ${course.level}`;
    courseSelect.appendChild(option);
  });
}

function loadStudents() {
  const courseId = Number(courseSelect.value);

  studentSelect.innerHTML = '<option value="">انتخاب زبان‌آموز</option>';

  studentSelect.disabled = true;

  if (!courseId) return;

  const classStudents = enrollments.filter(
    (e) => Number(e.courseId) === courseId,
  );

  classStudents.forEach((student) => {
    const option = document.createElement("option");
    option.value = student.fileNumber;
    option.textContent = student.studentName;
    studentSelect.appendChild(option);
  });

  studentSelect.disabled = classStudents.length === 0;
}

function updateAverage() {
  const quiz = Number(document.getElementById("quizGrade").value);
  const midterm = Number(document.getElementById("midtermGrade").value);
  const final = Number(document.getElementById("finalGrade").value);
  const activity = Number(document.getElementById("activityGrade").value);

  const fields = ["quizGrade", "midtermGrade", "finalGrade", "activityGrade"];

  if (fields.some((id) => document.getElementById(id).value === "")) {
    document.getElementById("finalAverage").textContent = "-";
    return;
  }

  if ([quiz, midterm, final, activity].some((n) => n < 0 || n > 100)) {
    document.getElementById("finalAverage").textContent = "نامعتبر";
    return;
  }

  document.getElementById("finalAverage").textContent = calculateAverage(
    quiz,
    midterm,
    final,
    activity,
  ).toFixed(2);
}

function renderGrades() {
  const search = document
    .getElementById("gradeSearch")
    .value.trim()
    .toLowerCase();

  gradesTable.innerHTML = "";

  const filtered = grades.filter(
    (grade) =>
      grade.studentName.toLowerCase().includes(search) ||
      grade.courseName.toLowerCase().includes(search),
  );

  filtered.forEach((grade) => {
    const row = document.createElement("tr");

    const values = [
      grade.studentName,
      grade.courseName,
      grade.quiz,
      grade.midterm,
      grade.final,
      grade.activity,
      grade.average.toFixed(2),
      grade.average >= 70 ? "قبول" : "مردود",
      grade.approved ? "تأیید شده" : "در انتظار تأیید",
    ];

    values.forEach((value, index) => {
      const cell = document.createElement("td");
      cell.textContent = value;

      if (index === 8 && !grade.approved) {
        const approveBtn = document.createElement("button");
        approveBtn.className = "edit-btn";
        approveBtn.textContent = "تأیید";
        approveBtn.onclick = () => approveGrade(grade.id);

        cell.textContent = "";
        cell.appendChild(approveBtn);
      }

      row.appendChild(cell);
    });

    gradesTable.appendChild(row);
  });

  document.getElementById("emptyGrades").style.display = filtered.length
    ? "none"
    : "block";

  document.getElementById("totalGrades").textContent = grades.length;

  document.getElementById("passedStudents").textContent = grades.filter(
    (g) => g.approved && g.average >= 70,
  ).length;

  document.getElementById("pendingGrades").textContent = grades.filter(
    (g) => !g.approved,
  ).length;
}

gradeForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const courseId = Number(courseSelect.value);
  const fileNumber = Number(studentSelect.value);

  const course = courses.find((c) => Number(c.id) === courseId);
  const enrollment = enrollments.find(
    (e) =>
      Number(e.courseId) === courseId && Number(e.fileNumber) === fileNumber,
  );

  if (!course || !enrollment) {
    alert("لطفاً کلاس و زبان‌آموز را انتخاب کنید.");
    return;
  }

  const quiz = Number(document.getElementById("quizGrade").value);
  const midterm = Number(document.getElementById("midtermGrade").value);
  const final = Number(document.getElementById("finalGrade").value);
  const activity = Number(document.getElementById("activityGrade").value);

  if (
    [quiz, midterm, final, activity].some(
      (n) => !Number.isFinite(n) || n < 0 || n > 100,
    )
  ) {
    alert("تمام نمرات باید بین صفر تا صد باشند.");
    return;
  }

  const average = calculateAverage(quiz, midterm, final, activity);

  const existingIndex = grades.findIndex(
    (g) =>
      Number(g.courseId) === courseId && Number(g.fileNumber) === fileNumber,
  );

  const grade = {
    id: existingIndex >= 0 ? grades[existingIndex].id : Date.now(),
    courseId,
    fileNumber,
    studentName: enrollment.studentName,
    courseName: course.name,
    quiz,
    midterm,
    final,
    activity,
    average,
    notes: document.getElementById("gradeNotes").value.trim(),
    approved: false,
    updatedAt: new Date().toISOString(),
  };

  if (existingIndex >= 0) {
    grades[existingIndex] = grade;
  } else {
    grades.push(grade);
  }

  localStorage.setItem("grades", JSON.stringify(grades));

  gradeForm.reset();
  studentSelect.disabled = true;
  document.getElementById("finalAverage").textContent = "-";

  renderGrades();
  alert("نمرات با موفقیت ثبت شد و برای تأیید آماده است.");
});

function approveGrade(id) {
  const grade = grades.find((g) => g.id === id);
  if (!grade) return;

  grade.approved = true;

  localStorage.setItem("grades", JSON.stringify(grades));
  renderGrades();
}

["quizGrade", "midtermGrade", "finalGrade", "activityGrade"].forEach((id) => {
  document.getElementById(id).addEventListener("input", updateAverage);
});

courseSelect.addEventListener("change", loadStudents);

document.getElementById("gradeSearch").addEventListener("input", renderGrades);

loadCourses();
renderGrades();
