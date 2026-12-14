// =====================================
// LINGUA - FINANCE MANAGEMENT
// =====================================

const tuitionForm = document.getElementById("tuitionForm");
const paymentForm = document.getElementById("paymentForm");

let enrollments = JSON.parse(localStorage.getItem("enrollments")) || [];
let tuitions = JSON.parse(localStorage.getItem("tuitions")) || [];
let payments = JSON.parse(localStorage.getItem("payments")) || [];

const studentSelect = document.getElementById("tuitionStudent");
const courseSelect = document.getElementById("tuitionCourse");
const paymentTuitionSelect = document.getElementById("paymentTuition");

function saveFinance() {
  localStorage.setItem("tuitions", JSON.stringify(tuitions));
  localStorage.setItem("payments", JSON.stringify(payments));
}

// Load enrolled students
function loadStudents() {
  studentSelect.innerHTML = '<option value="">انتخاب زبان‌آموز</option>';

  const uniqueStudents = new Map();

  enrollments.forEach((enrollment) => {
    uniqueStudents.set(Number(enrollment.fileNumber), enrollment);
  });

  uniqueStudents.forEach((student) => {
    const option = document.createElement("option");
    option.value = student.fileNumber;
    option.textContent = `${student.studentName} - پرونده ${student.fileNumber}`;
    studentSelect.appendChild(option);
  });
}

// Load courses for selected student
function loadStudentCourses() {
  const fileNumber = Number(studentSelect.value);

  courseSelect.innerHTML = '<option value="">انتخاب کلاس</option>';
  courseSelect.disabled = true;

  if (!fileNumber) return;

  const studentCourses = enrollments.filter(
    (enrollment) => Number(enrollment.fileNumber) === fileNumber,
  );

  studentCourses.forEach((enrollment) => {
    const option = document.createElement("option");
    option.value = enrollment.courseId;
    option.textContent = enrollment.courseName;
    courseSelect.appendChild(option);
  });

  courseSelect.disabled = studentCourses.length === 0;
}

// Load unpaid or partially paid tuition records
function loadPaymentTuitions() {
  paymentTuitionSelect.innerHTML = '<option value="">انتخاب پرونده</option>';

  tuitions
    .filter((tuition) => tuition.paid < tuition.amount)
    .forEach((tuition) => {
      const option = document.createElement("option");
      option.value = tuition.id;
      option.textContent = `${tuition.studentName} - ${tuition.courseName} - مانده: ${formatMoney(tuition.amount - tuition.paid)}`;
      paymentTuitionSelect.appendChild(option);
    });
}

function formatMoney(value) {
  return Number(value).toLocaleString("fa-IR");
}

// Register tuition
tuitionForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const fileNumber = Number(studentSelect.value);
  const courseId = Number(courseSelect.value);
  const enrollment = enrollments.find(
    (e) =>
      Number(e.fileNumber) === fileNumber && Number(e.courseId) === courseId,
  );

  const amount = Number(document.getElementById("tuitionAmount").value);
  const plan = document.getElementById("paymentPlan").value;

  if (!enrollment || !Number.isSafeInteger(amount) || amount <= 0) {
    alert("اطلاعات شهریه را بررسی کنید.");
    return;
  }

  const duplicate = tuitions.some(
    (tuition) =>
      Number(tuition.fileNumber) === fileNumber &&
      Number(tuition.courseId) === courseId,
  );

  if (duplicate) {
    alert("برای این زبان‌آموز و کلاس قبلاً شهریه ثبت شده است.");
    return;
  }

  let firstPayment = 0;
  let installmentCount = 1;

  if (plan === "installment") {
    installmentCount = Number(
      document.getElementById("installmentCount").value,
    );
    firstPayment = Number(document.getElementById("firstPayment").value);

    if (
      !Number.isInteger(installmentCount) ||
      installmentCount < 2 ||
      installmentCount > 12 ||
      !Number.isSafeInteger(firstPayment) ||
      firstPayment < 0 ||
      firstPayment >= amount
    ) {
      alert("تعداد اقساط یا مبلغ پرداخت اولیه معتبر نیست.");
      return;
    }
  }

  const tuition = {
    id: Date.now(),
    fileNumber,
    studentName: enrollment.studentName,
    courseId,
    courseName: enrollment.courseName,
    amount,
    paid: firstPayment,
    plan,
    installmentCount,
    status: firstPayment >= amount ? "تسویه‌شده" : "بدهکار",
    createdAt: new Date().toISOString(),
  };

  tuitions.push(tuition);

  // Record initial payment if any
  if (firstPayment > 0) {
    payments.push({
      id: Date.now() + 1,
      tuitionId: tuition.id,
      studentName: tuition.studentName,
      amount: firstPayment,
      method: "پرداخت اولیه",
      date: new Date().toLocaleDateString("fa-IR"),
      trackingCode: "LG-" + Math.floor(100000 + Math.random() * 900000),
    });
  }

  saveFinance();
  tuitionForm.reset();
  document.getElementById("installmentFields").style.display = "none";

  renderFinance();
  loadPaymentTuitions();

  alert("پرونده شهریه با موفقیت ثبت شد.");
});

// Register payment
paymentForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const tuitionId = Number(paymentTuitionSelect.value);
  const tuition = tuitions.find((t) => Number(t.id) === tuitionId);
  const amount = Number(document.getElementById("paymentAmount").value);
  const method = document.getElementById("paymentMethod").value;

  if (!tuition || !Number.isSafeInteger(amount) || amount <= 0) {
    alert("اطلاعات پرداخت معتبر نیست.");
    return;
  }

  const remaining = tuition.amount - tuition.paid;

  if (amount > remaining) {
    alert("مبلغ پرداختی بیشتر از مانده شهریه است.");
    return;
  }

  tuition.paid += amount;
  tuition.status = tuition.paid >= tuition.amount ? "تسویه‌شده" : "بدهکار";

  payments.push({
    id: Date.now(),
    tuitionId,
    studentName: tuition.studentName,
    amount,
    method,
    date: new Date().toLocaleDateString("fa-IR"),
    trackingCode: "LG-" + Math.floor(100000 + Math.random() * 900000),
    description: document.getElementById("paymentDescription").value.trim(),
  });

  saveFinance();
  paymentForm.reset();

  renderFinance();
  loadPaymentTuitions();

  alert("پرداخت با موفقیت ثبت شد.");
});

// Render tuition and payment tables
function renderFinance() {
  const search = document
    .getElementById("financeSearch")
    .value.trim()
    .toLowerCase();

  const tuitionTable = document.getElementById("tuitionTable");
  const paymentsTable = document.getElementById("paymentsTable");

  tuitionTable.innerHTML = "";
  paymentsTable.innerHTML = "";

  const filtered = tuitions.filter(
    (tuition) =>
      tuition.studentName.toLowerCase().includes(search) ||
      String(tuition.fileNumber).includes(search),
  );

  filtered.forEach((tuition) => {
    const row = document.createElement("tr");

    const remaining = tuition.amount - tuition.paid;

    const values = [
      tuition.studentName,
      tuition.courseName,
      formatMoney(tuition.amount),
      formatMoney(tuition.paid),
      formatMoney(remaining),
      tuition.status,
    ];

    values.forEach((value, index) => {
      const cell = document.createElement("td");
      cell.textContent = value;

      if (index === 5) {
        const badge = document.createElement("span");
        badge.className = "status";
        badge.textContent = value;
        badge.style.background =
          tuition.status === "تسویه‌شده" ? "#e8f5e9" : "#ffebee";
        badge.style.color =
          tuition.status === "تسویه‌شده" ? "#2e7d32" : "#c62828";

        cell.textContent = "";
        cell.appendChild(badge);
      }

      row.appendChild(cell);
    });

    tuitionTable.appendChild(row);
  });

  [...payments].reverse().forEach((payment) => {
    const row = document.createElement("tr");

    [
      payment.trackingCode,
      payment.studentName,
      formatMoney(payment.amount),
      payment.method,
      payment.date,
    ].forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value;
      row.appendChild(cell);
    });

    paymentsTable.appendChild(row);
  });

  document.getElementById("emptyTuition").style.display = filtered.length
    ? "none"
    : "block";

  document.getElementById("emptyPayments").style.display = payments.length
    ? "none"
    : "block";

  document.getElementById("totalTuition").textContent = formatMoney(
    tuitions.reduce((sum, t) => sum + t.amount, 0),
  );

  document.getElementById("totalPaid").textContent = formatMoney(
    tuitions.reduce((sum, t) => sum + t.paid, 0),
  );

  document.getElementById("totalDebt").textContent = formatMoney(
    tuitions.reduce((sum, t) => sum + t.amount - t.paid, 0),
  );
}

// Show/hide installment fields
document.getElementById("paymentPlan").addEventListener("change", function () {
  document.getElementById("installmentFields").style.display =
    this.value === "installment" ? "grid" : "none";
});

studentSelect.addEventListener("change", loadStudentCourses);

document
  .getElementById("financeSearch")
  .addEventListener("input", renderFinance);

loadStudents();
loadPaymentTuitions();
renderFinance();
