/* =====================================
   LINGUA - STUDENT MANAGEMENT
===================================== */

// -------------------------------------
// 1. Select HTML Elements
// -------------------------------------

const modal = document.getElementById("studentModal");
const openBtn = document.getElementById("openStudentForm");
const closeBtn = document.getElementById("closeStudentForm");
const cancelBtn = document.getElementById("cancelStudentForm");
const studentForm = document.getElementById("studentForm");
const studentsTable = document.getElementById("studentsTableBody");

// Run only on pages containing the registration form

if (modal && studentForm && studentsTable) {
  // -------------------------------------
  // 2. Load Saved Students
  // -------------------------------------

  function loadStudents() {
    try {
      const data = JSON.parse(localStorage.getItem("students"));
      return Array.isArray(data) ? data : [];
    } catch (error) {
      console.error("Error loading students:", error);
      return [];
    }
  }

  let students = loadStudents();

  function saveStudents() {
    localStorage.setItem("students", JSON.stringify(students));
  }

  // -------------------------------------
  // 3. Open and Close Modal
  // -------------------------------------

  function openModal() {
    modal.style.display = "flex";
    modal.classList.add("active");
  }

  function closeModal() {
    modal.style.setProperty("display", "none", "important");
    modal.classList.remove("active");
    studentForm.reset();
    clearErrors();
  }

  openBtn?.addEventListener("click", openModal);
  closeBtn?.addEventListener("click", closeModal);
  cancelBtn?.addEventListener("click", closeModal);

  modal.addEventListener("click", function (event) {
    if (event.target === modal) {
      closeModal();
    }
  });

  // -------------------------------------
  // 4. Error Messages
  // -------------------------------------

  function clearErrors() {
    document.querySelectorAll(".field-error").forEach(function (error) {
      error.textContent = "";
    });
  }

  function showError(field, message) {
    const error = document.getElementById(`error-${field}`);

    if (error) {
      error.textContent = message;
    }
  }

  // -------------------------------------
  // 5. Display Students
  // -------------------------------------

  function displayStudents() {
    studentsTable.innerHTML = "";

    const recentStudents = [...students].slice(-5).reverse();

    if (recentStudents.length === 0) {
      studentsTable.innerHTML = `
        <tr>
          <td colspan="5">هنوز زبان‌آموزی ثبت نشده است.</td>
        </tr>
      `;
      return;
    }

    recentStudents.forEach(function (student) {
      const row = document.createElement("tr");

      const fullName =
        `${student.firstName || ""} ${student.lastName || ""}`.trim() ||
        student.name ||
        "بدون نام";

      const values = [
        student.fileNumber || "-",
        fullName,
        student.level || "تعیین‌نشده",
        student.phone || "-",
        student.status || "در انتظار تعیین سطح",
      ];

      values.forEach(function (value, index) {
        const cell = document.createElement("td");

        if (index === 4) {
          const status = document.createElement("span");
          status.className = "status pending-status";
          status.textContent = value;
          cell.appendChild(status);
        } else {
          cell.textContent = value;
        }

        row.appendChild(cell);
      });

      studentsTable.appendChild(row);
    });
  }

  // -------------------------------------
  // 6. Get Next File Number
  // -------------------------------------

  function getNextFileNumber() {
    const maxNumber = students.reduce(function (max, student) {
      return Math.max(max, Number(student.fileNumber) || 1000);
    }, 1000);

    return maxNumber + 1;
  }

  // -------------------------------------
  // 7. Validate Form
  // -------------------------------------

  function validateForm() {
    clearErrors();

    const firstName = document.getElementById("firstName").value.trim();
    const lastName = document.getElementById("lastName").value.trim();
    const fatherName = document.getElementById("fatherName").value.trim();

    const nationalId = normalizeDigits(
      document.getElementById("nationalId").value.trim(),
    );

    const phone = normalizeDigits(
      document.getElementById("phone").value.trim(),
    );

    const birthDate = normalizeDigits(
      document.getElementById("birthDate").value.trim(),
    );

    const address = document.getElementById("address").value.trim();
    const photo = document.getElementById("studentPhoto").files[0];
    const pledge = document.getElementById("pledge").checked;

    let isValid = true;

    const requiredFields = {
      firstName,
      lastName,
      fatherName,
      address,
    };

    Object.entries(requiredFields).forEach(function ([field, value]) {
      if (!LinguaValidators.isNotEmpty(value)) {
        showError(field, "این فیلد الزامی است.");
        isValid = false;
      }
    });

    if (!LinguaValidators.isNationalIdValid(nationalId)) {
      showError("nationalId", "کد ملی باید ۱۰ رقم باشد.");
      isValid = false;
    }

    if (!LinguaValidators.isPhoneValid(phone)) {
      showError("phone", "شماره موبایل معتبر نیست.");
      isValid = false;
    }

    if (!LinguaValidators.isBirthDateValid(birthDate)) {
      showError("birthDate", "تاریخ را به شکل ۱۳۸۰/۰۵/۲۰ وارد کنید.");
      isValid = false;
    }

    if (!photo) {
      showError("studentPhoto", "انتخاب تصویر الزامی است.");
      isValid = false;
    } else if (!photo.type.startsWith("image/")) {
      showError("studentPhoto", "فایل انتخاب‌شده باید تصویر باشد.");
      isValid = false;
    }

    if (!pledge) {
      showError("pledge", "تأیید قوانین آموزشگاه الزامی است.");
      isValid = false;
    }

    // Refresh data before checking duplicate national ID
    students = loadStudents();

    const duplicate = students.some(function (student) {
      return student.nationalId === nationalId;
    });

    if (duplicate) {
      showError("nationalId", "این کد ملی قبلاً ثبت شده است.");
      isValid = false;
    }

    return isValid;
  }

  // -------------------------------------
  // 8. Register New Student
  // -------------------------------------

  studentForm.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!validateForm()) {
      return;
    }

    const photo = document.getElementById("studentPhoto").files[0];

    const student = {
      fileNumber: getNextFileNumber(),

      firstName: document.getElementById("firstName").value.trim(),
      lastName: document.getElementById("lastName").value.trim(),
      fatherName: document.getElementById("fatherName").value.trim(),

      idNumber: normalizeDigits(
        document.getElementById("idNumber").value.trim(),
      ),

      nationalId: normalizeDigits(
        document.getElementById("nationalId").value.trim(),
      ),

      phone: normalizeDigits(document.getElementById("phone").value.trim()),

      birthDate: normalizeDigits(
        document.getElementById("birthDate").value.trim(),
      ),

      birthPlace: document.getElementById("birthPlace").value.trim(),
      fieldOfStudy: document.getElementById("fieldOfStudy").value.trim(),
      address: document.getElementById("address").value.trim(),

      // Prototype: only file name is stored
      photoName: photo.name,

      level: "تعیین‌نشده",
      status: "در انتظار تعیین سطح",
      createdAt: new Date().toISOString(),
    };

    students.push(student);

    saveStudents();
    displayStudents();

    // Refresh dashboard if the function exists
    if (typeof initDashboard === "function") {
      initDashboard();
    }

    closeModal();

    alert("زبان‌آموز با موفقیت ثبت شد.");
  });

  // -------------------------------------
  // 9. Initial Display
  // -------------------------------------

  displayStudents();
}
