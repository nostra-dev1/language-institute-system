/* =====================================
   LINGUA - DEMO DATA
===================================== */

// -------------------------------------
// 1. Storage Helpers
// -------------------------------------

function getDemoData(key) {
  try {
    const data = JSON.parse(localStorage.getItem(key));
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error(`Error loading ${key}:`, error);
    return [];
  }
}

function saveDemoData(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

function createDemoId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// -------------------------------------
// 2. Demo Teacher
// -------------------------------------

function seedDemoTeacher() {
  const teachers = getDemoData("teachers");

  let teacher = teachers.find((item) => item.loginUsername === "demo_teacher");

  if (!teacher) {
    teacher = {
      id: "lingua-demo-teacher",
      name: "استاد نمونه",
      nationalId: "0000000000",
      phone: "00000000000",
      email: "demo.teacher@lingua.test",
      degree: "کارشناسی",
      experience: 5,
      specialty: "English",
      rate: 0,
      status: "فعال",
      loginUsername: "demo_teacher",
      loginPassword: "Lingua@107",
    };

    teachers.push(teacher);
    saveDemoData("teachers", teachers);
  }

  return teacher;
}

// -------------------------------------
// 3. Demo Students
// -------------------------------------

function seedDemoStudents() {
  const students = getDemoData("students");

  const demoStudents = [
    {
      id: "lingua-demo-student-1",
      fileNumber: "DEMO1001",
      loginUsername: "demo_student",
      loginPassword: "Lingua@108",
      firstName: "آرین",
      lastName: "احمدی",
      fatherName: "محمد",
      idNumber: "0000000001",
      nationalId: "0000000001",
      phone: "09120000001",
      birthDate: "1385/01/01",
      birthPlace: "تبریز",
      fieldOfStudy: "کامپیوتر",
      address: "آدرس نمونه",
      photoName: "",
      level: "B1",
      status: "فعال",
      createdAt: new Date().toISOString(),
    },
    {
      id: "lingua-demo-student-2",
      fileNumber: "DEMO1002",
      loginUsername: "demo_student_2",
      loginPassword: "Lingua@109",
      firstName: "نیلوفر",
      lastName: "محمدی",
      fatherName: "علی",
      idNumber: "0000000002",
      nationalId: "0000000002",
      phone: "09120000002",
      birthDate: "1386/02/02",
      birthPlace: "تبریز",
      fieldOfStudy: "تجربی",
      address: "آدرس نمونه",
      photoName: "",
      level: "B1",
      status: "فعال",
      createdAt: new Date().toISOString(),
    },
    {
      id: "lingua-demo-student-3",
      fileNumber: "DEMO1003",
      loginUsername: "demo_student_3",
      loginPassword: "Lingua@110",
      firstName: "پارسا",
      lastName: "کریمی",
      fatherName: "رضا",
      idNumber: "0000000003",
      nationalId: "0000000003",
      phone: "09120000003",
      birthDate: "1385/03/03",
      birthPlace: "تبریز",
      fieldOfStudy: "ریاضی",
      address: "آدرس نمونه",
      photoName: "",
      level: "B1",
      status: "فعال",
      createdAt: new Date().toISOString(),
    },
  ];

  demoStudents.forEach((demoStudent) => {
    const exists = students.some(
      (student) =>
        student.id === demoStudent.id ||
        student.loginUsername === demoStudent.loginUsername,
    );

    if (!exists) {
      students.push(demoStudent);
    }
  });

  saveDemoData("students", students);

  return demoStudents
    .map((demoStudent) => {
      return (
        students.find((student) => student.id === demoStudent.id) ||
        students.find(
          (student) => student.loginUsername === demoStudent.loginUsername,
        )
      );
    })
    .filter(Boolean);
}

// -------------------------------------
// 4. Demo Course
// -------------------------------------

function seedDemoCourse(teacher) {
  const courses = getDemoData("courses");

  let course = courses.find((item) => item.id === 9001);

  if (!course) {
    course = {
      id: 9001,
      name: "English Conversation",
      level: "B1",
      book: "American English File 3",
      teacherId: teacher.id,
      teacher: teacher.name,
      day: "شنبه",
      startTime: "16:00",
      endTime: "17:30",
      capacity: 12,
      room: "کلاس ۳",
      description: "کلاس نمونه برای حساب آزمایشی Lingua",
      tuition: 2500000,
      enrolled: 0,
      status: "فعال",
    };

    courses.push(course);
    saveDemoData("courses", courses);
  }

  return course;
}

// -------------------------------------
// 5. Demo Enrollments
// -------------------------------------

function seedDemoEnrollments(students, course) {
  const enrollments = getDemoData("enrollments");

  students.forEach((student) => {
    const exists = enrollments.some(
      (item) =>
        String(item.courseId) === String(course.id) &&
        (String(item.studentId) === String(student.id) ||
          item.fileNumber === student.fileNumber),
    );

    if (!exists) {
      enrollments.push({
        id: createDemoId("demo-enrollment"),
        studentId: student.id,
        fileNumber: student.fileNumber,
        studentName: `${student.firstName} ${student.lastName}`,
        courseId: course.id,
        courseName: course.name,
        level: course.level,
        teacher: course.teacher,
        date: new Date().toLocaleDateString("fa-IR"),
      });
    }
  });

  saveDemoData("enrollments", enrollments);

  const courses = getDemoData("courses");
  const savedCourse = courses.find(
    (item) => String(item.id) === String(course.id),
  );

  if (savedCourse) {
    savedCourse.enrolled = enrollments.filter(
      (item) => String(item.courseId) === String(course.id),
    ).length;

    saveDemoData("courses", courses);
  }
}

// -------------------------------------
// 6. Demo Tuitions
// -------------------------------------

function seedDemoTuitions(students, course) {
  const tuitions = getDemoData("tuitions");
  const enrollments = getDemoData("enrollments");

  students.forEach((student) => {
    const enrollment = enrollments.find(
      (item) =>
        String(item.courseId) === String(course.id) &&
        String(item.studentId) === String(student.id),
    );

    if (!enrollment) return;

    const exists = tuitions.some((item) => item.enrollmentId === enrollment.id);

    if (!exists) {
      tuitions.push({
        id: createDemoId("demo-tuition"),
        enrollmentId: enrollment.id,
        studentId: student.id,
        fileNumber: student.fileNumber,
        studentName: `${student.firstName} ${student.lastName}`,
        courseId: course.id,
        courseName: course.name,
        amount: Number(course.tuition),
        paid: 0,
        plan: "automatic",
        installmentCount: 1,
        status: "بدهکار",
        createdAt: new Date().toISOString(),
      });
    }
  });

  saveDemoData("tuitions", tuitions);
}

// -------------------------------------
// 7. Demo Attendance
// -------------------------------------

function seedDemoAttendance(students, course) {
  const attendance = getDemoData("attendance");

  const sessions = [
    {
      date: "2026-12-13",
      statuses: ["حاضر", "حاضر", "غایب"],
    },
    {
      date: "2026-12-15",
      statuses: ["حاضر", "غایب", "حاضر"],
    },
    {
      date: "2026-12-18",
      statuses: ["حاضر", "حاضر", "حاضر"],
    },
  ];

  sessions.forEach((session) => {
    students.forEach((student, index) => {
      const id = `${course.id}-${session.date}-${student.id}`;

      const exists = attendance.some((item) => String(item.id) === String(id));

      if (exists) return;

      attendance.push({
        id,
        courseId: course.id,
        courseName: course.name,
        date: session.date,
        studentId: student.id,
        fileNumber: student.fileNumber,
        studentName: `${student.firstName} ${student.lastName}`,
        status: session.statuses[index],
      });
    });
  });

  saveDemoData("attendance", attendance);
}

// -------------------------------------
// 8. Demo Grades
// -------------------------------------

function seedDemoGrades(students, course) {
  const grades = getDemoData("grades");

  const demoGrades = [
    {
      student: students[0],
      quiz: 90,
      midterm: 85,
      final: 92,
      activity: 95,
      approved: true,
      status: "تأیید شده",
    },
    {
      student: students[1],
      quiz: 78,
      midterm: 82,
      final: 75,
      activity: 88,
      approved: false,
      status: "در انتظار تأیید",
    },
    {
      student: students[2],
      quiz: 65,
      midterm: 70,
      final: 68,
      activity: 75,
      approved: false,
      status: "نیازمند اصلاح",
    },
  ];

  demoGrades.forEach((item) => {
    const student = item.student;

    if (!student) return;

    const exists = grades.some(
      (grade) =>
        String(grade.courseId) === String(course.id) &&
        String(grade.studentId) === String(student.id),
    );

    if (exists) return;

    const average =
      item.quiz * 0.15 +
      item.midterm * 0.25 +
      item.final * 0.4 +
      item.activity * 0.2;

    grades.push({
      id: createDemoId("demo-grade"),
      courseId: course.id,
      studentId: student.id,
      fileNumber: student.fileNumber,
      studentFileNumber: student.fileNumber,
      courseName: course.name,
      studentName: `${student.firstName} ${student.lastName}`,

      quiz: item.quiz,
      midterm: item.midterm,
      final: item.final,
      activity: item.activity,

      average: Number(average.toFixed(2)),
      finalAverage: Number(average.toFixed(2)),

      notes: "کارنامه نمونه",
      approved: item.approved,
      status: item.status,

      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  });

  saveDemoData("grades", grades);
}

// -------------------------------------
// 9. Initialize Demo Data
// -------------------------------------

function initializeDemoData() {
  try {
    const teacher = seedDemoTeacher();
    const students = seedDemoStudents();
    const course = seedDemoCourse(teacher);

    seedDemoEnrollments(students, course);
    seedDemoTuitions(students, course);
    seedDemoAttendance(students, course);
    seedDemoGrades(students, course);

    console.log("Lingua demo data initialized successfully.");
  } catch (error) {
    console.error("Lingua demo data initialization failed:", error);
  }
}

initializeDemoData();
