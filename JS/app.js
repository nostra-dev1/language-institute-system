// 1. Select HTML Elements

const modal = document.getElementById("studentModal");
const openBtn = document.getElementById("openStudentForm");
const closeBtn = document.getElementById("closeStudentForm");
const cancelBtn = document.getElementById("cancelStudentForm");
const studentForm = document.getElementById("studentForm");
const studentsTable = document.getElementById("studentsTableBody");

// 2. Open and Close the Form

openBtn.addEventListener("click", function () {
  modal.style.display = "flex";
});

function closeModal() {
  modal.style.display = "none";
  studentForm.reset();
}

closeBtn.addEventListener("click", closeModal);
cancelBtn.addEventListener("click", closeModal);

// Close modal when clicking outside the form

modal.addEventListener("click", function (event) {
  if (event.target === modal) {
    closeModal();
  }
});

// 3. Get Saved Students from Local Storage

let students = JSON.parse(localStorage.getItem("students")) || [];

function saveStudents() {
  localStorage.setItem("students", JSON.stringify(students));
}

// 4. Display Saved Students

function displayStudent(student) {
  const row = document.createElement("tr");

  const values = [
    student.fileNumber,
    student.name,
    "تعیین‌نشده",
    student.phone,
    "در انتظار تعیین سطح",
  ];

  values.forEach(function (value, index) {
    const cell = document.createElement("td");
    cell.textContent = value;

    if (index === 4) {
      const status = document.createElement("span");
      status.className = "status pending-status";
      status.textContent = value;

      cell.textContent = "";
      cell.appendChild(status);
    }

    row.appendChild(cell);
  });

  studentsTable.appendChild(row);
}

// Display previously saved students

students.forEach(function (student) {
  displayStudent(student);
});

// 5. Register a New Student

studentForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const name = document.getElementById("studentName").value.trim();
  const nationalId = document.getElementById("nationalId").value.trim();
  const phone = document.getElementById("studentPhone").value.trim();
  const photo = document.getElementById("studentPhoto").files[0];

  // Validate National ID

  if (!/^\d{10}$/.test(nationalId)) {
    alert("کد ملی باید دقیقاً ۱۰ رقم باشد.");
    return;
  }

  // Validate Phone Number

  if (!/^09\d{9}$/.test(phone)) {
    alert("شماره موبایل باید با 09 شروع شود و ۱۱ رقم باشد.");
    return;
  }

  // Check for Duplicate National ID

  const duplicate = students.some(function (student) {
    return student.nationalId === nationalId;
  });

  if (duplicate) {
    alert("این کد ملی قبلاً ثبت شده است.");
    return;
  }

  // Check Photo

  if (!photo) {
    alert("لطفاً تصویر زبان‌آموز را انتخاب کنید.");
    return;
  }

  // Create Student Object

  const student = {
    fileNumber: 1001 + studentsTable.rows.length,
    name: name,
    nationalId: nationalId,
    phone: phone,
  };

  // Save Student

  students.push(student);
  saveStudents();

  // Display Student in Table

  displayStudent(student);

  alert("زبان‌آموز با موفقیت ثبت شد.");

  closeModal();
});
