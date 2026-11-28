import * as XLSX from "xlsx";
import { Student, AttendanceRecord, Grade, Section, Course, Teacher, Enrollment, TeacherAssignment } from "../../types";

export interface AttendanceExportOptions {
  type: "daily" | "weekly" | "monthly" | "custom";
  date: string; // YYYY-MM-DD
  startDate?: string;
  endDate?: string;
  monthName?: string;
  year?: number;
  grade?: Grade;
  section?: Section;
  course?: Course;
  courses?: Course[];
  enrollments?: Enrollment[];
  teacherAssignments?: TeacherAssignment[];
  teacher?: Teacher | { firstName: string; lastName: string };
  students: Student[];
  attendances: AttendanceRecord[];
}

/**
 * Converts a 0-indexed column number to an Excel column letter (0 -> A, 25 -> Z, 26 -> AA, etc.)
 */
function colToLetter(col: number): string {
  let temp = col;
  let letter = "";
  while (temp >= 0) {
    letter = String.fromCharCode((temp % 26) + 65) + letter;
    temp = Math.floor(temp / 26) - 1;
  }
  return letter;
}

/**
 * Resolves the real enrolled course name for a student or session, avoiding generic placeholders.
 */
function resolveStudentCourse(
  student: Student | undefined,
  selectedCourse?: Course,
  courses?: Course[],
  enrollments?: Enrollment[],
  teacherAssignments?: TeacherAssignment[],
  section?: Section,
  grade?: Grade
): string {
  // 1. If a specific course was selected for export/attendance, use its name
  if (selectedCourse?.name) {
    return selectedCourse.name;
  }

  // 2. Check student's enrollment record remarks
  if (student && enrollments && courses) {
    const studentEnr = enrollments.find(
      (e) => e.studentId === student.id && e.status === "Matriculado"
    );
    if (studentEnr?.remarks) {
      const match = courses.find(
        (c) =>
          studentEnr.remarks?.toLowerCase().includes(c.name.toLowerCase()) ||
          studentEnr.remarks?.toLowerCase().includes(c.code.toLowerCase())
      );
      if (match) return match.name;
    }
  }

  // 3. Check teacher assignments for this section
  if (section && teacherAssignments && courses && courses.length > 0) {
    const sectionAssignments = teacherAssignments.filter((ta) => ta.sectionId === section.id);
    const assignedCourses = sectionAssignments
      .map((ta) => courses.find((c) => c.id === ta.courseId)?.name)
      .filter((name): name is string => Boolean(name));
    if (assignedCourses.length > 0) {
      return assignedCourses.join(", ");
    }
  }

  // 4. Check courses by grade level
  if (grade && courses && courses.length > 0) {
    const levelCourses = courses.filter((c) => c.level === grade.level);
    if (levelCourses.length > 0) {
      return levelCourses.map((c) => c.name).join(", ");
    }
  }

  // 5. If general courses exist in the institution
  if (courses && courses.length > 0) {
    return courses.map((c) => c.name).join(", ");
  }

  // 6. Institutional curriculum fallback
  return grade ? `Plan Curricular - ${grade.name}` : "Áreas Curriculares Matriculadas";
}

/**
 * Creates an institutional, minimalist, and fully automated Excel workbook (.xlsx)
 * with 5 structured sheets:
 * 1. DASHBOARD: Executive KPI panels, distribution tables, and condition breakdown.
 * 2. CONSOLIDADO: The flagship attendance matrix with Excel formulas (COUNTIF, SUM, AVERAGE, IF),
 *    frozen panes, A4 landscape print setup, and condition evaluations.
 * 3. ASISTENCIAS: Full audit and detailed transactions log.
 * 4. ALUMNOS: Official student roster directory with enrolled course column.
 * 5. CONFIGURACIÓN: System validation parameters and attendance weight tables.
 */
export function exportAttendanceToExcel(options: AttendanceExportOptions) {
  const {
    type,
    date,
    startDate,
    endDate,
    year = new Date().getFullYear(),
    grade,
    section,
    course,
    courses = [],
    enrollments = [],
    teacherAssignments = [],
    teacher,
    students,
    attendances,
  } = options;

  const wb = XLSX.utils.book_new();

  // Target date parsing
  const baseDateObj = new Date(`${date}T12:00:00`);
  const targetYear = year || baseDateObj.getFullYear();
  const targetMonth = baseDateObj.getMonth(); // 0-indexed
  const monthNames = [
    "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
    "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"
  ];
  const targetMonthName = monthNames[targetMonth];
  const targetMonthFormatted = `${targetMonthName.toUpperCase()} ${targetYear}`;

  const teacherName = teacher
    ? `${teacher.lastName ? teacher.lastName + ", " : ""}${teacher.firstName}`
    : "Docente Asignado";
  const gradeName = grade?.name || "1.º de Secundaria";
  const sectionName = section?.name || "A";
  const gradeSectionLabel = `${gradeName} "${sectionName}"`;

  // Resolved institutional course name (never "Jornada General")
  const primaryCourseName = resolveStudentCourse(
    undefined,
    course,
    courses,
    enrollments,
    teacherAssignments,
    section,
    grade
  );

  const nowFormatted = new Date().toLocaleDateString("es-PE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });

  // Calculate days in the target month (Monday to Friday, or days with records)
  const daysInMonth = new Date(targetYear, targetMonth + 1, 0).getDate();
  const evaluatedDates: { dateStr: string; dayNumStr: string; dayNameShort: string; isWeekday: boolean }[] = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const dStr = `${targetYear}-${(targetMonth + 1).toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`;
    const dObj = new Date(`${dStr}T12:00:00`);
    const dayOfWeek = dObj.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
    const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;
    const hasRecords = attendances.some(
      (a) => a.date === dStr && (!section || a.sectionId === section.id)
    );

    // In school systems, we evaluate Monday-Friday + any weekend session with recorded attendance
    if (isWeekday || hasRecords) {
      const dayNamesShort = ["DOM", "LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB"];
      evaluatedDates.push({
        dateStr: dStr,
        dayNumStr: day.toString().padStart(2, "0"),
        dayNameShort: dayNamesShort[dayOfWeek],
        isWeekday,
      });
    }
  }

  // Fallback: If no weekday found (rare), list 1..daysInMonth
  if (evaluatedDates.length === 0) {
    for (let day = 1; day <= daysInMonth; day++) {
      evaluatedDates.push({
        dateStr: `${targetYear}-${(targetMonth + 1).toString().padStart(2, "0")}-${day.toString().padStart(2, "0")}`,
        dayNumStr: day.toString().padStart(2, "0"),
        dayNameShort: "DÍA",
        isWeekday: true,
      });
    }
  }

  // =========================================================================
  // HOJA 2: CONSOLIDADO (CONSOLIDATED ATTENDANCE MATRIX WITH FORMULAS)
  // =========================================================================
  const consolWS: XLSX.WorkSheet = {};
  const totalStudents = students.length;
  const numDays = evaluatedDates.length;

  // 1. Titles
  consolWS["A1"] = { t: "s", v: "SISTEMA DE CONTROL DE ASISTENCIA" };
  consolWS["A2"] = { t: "s", v: "I.E. SAN JUAN BAUTISTA" };
  consolWS["A3"] = { t: "s", v: `CONSOLIDADO MENSUAL · ${targetMonthFormatted}` };

  // 2. Academic Info Cards (Row 5 & 6)
  consolWS["A5"] = { t: "s", v: "PERÍODO" };
  consolWS["A6"] = { t: "s", v: `${targetMonthName} ${targetYear}` };

  consolWS["B5"] = { t: "s", v: "GRADO" };
  consolWS["B6"] = { t: "s", v: gradeName };

  consolWS["C5"] = { t: "s", v: "SECCIÓN" };
  consolWS["C6"] = { t: "s", v: `Sección "${sectionName}"` };

  consolWS["D5"] = { t: "s", v: "CURSO / ASIGNATURA" };
  consolWS["D6"] = { t: "s", v: primaryCourseName };

  const infoCol5 = colToLetter(Math.min(numDays + 1, 8));
  const infoCol6 = colToLetter(Math.min(numDays + 4, 11));
  consolWS[`${infoCol5}5`] = { t: "s", v: "DOCENTE" };
  consolWS[`${infoCol5}6`] = { t: "s", v: teacherName };

  consolWS[`${infoCol6}5`] = { t: "s", v: "FECHA DE EMISIÓN" };
  consolWS[`${infoCol6}6`] = { t: "s", v: nowFormatted };

  // 3. KPI Indicators Cards (Row 8 & 9)
  const tableStartRow = 12;
  const tableEndRow = tableStartRow + Math.max(totalStudents, 1) - 1;

  // Dynamic column calculations
  const firstDayColIdx = 4; // Col E
  const lastDayColIdx = firstDayColIdx + numDays - 1;
  const presColIdx = lastDayColIdx + 1;
  const tardColIdx = lastDayColIdx + 2;
  const ausColIdx = lastDayColIdx + 3;
  const permColIdx = lastDayColIdx + 4;
  const regColIdx = lastDayColIdx + 5;
  const pctColIdx = lastDayColIdx + 6;
  const statusColIdx = lastDayColIdx + 7;

  const firstDayLetter = colToLetter(firstDayColIdx);
  const lastDayLetter = colToLetter(lastDayColIdx);
  const presLetter = colToLetter(presColIdx);
  const tardLetter = colToLetter(tardColIdx);
  const ausLetter = colToLetter(ausColIdx);
  const permLetter = colToLetter(permColIdx);
  const regLetter = colToLetter(regColIdx);
  const pctLetter = colToLetter(pctColIdx);
  const statusLetter = colToLetter(statusColIdx);

  consolWS["A8"] = { t: "s", v: "ALUMNOS" };
  consolWS["A9"] = {
    t: "n",
    f: totalStudents > 0 ? `COUNTA(D${tableStartRow}:D${tableEndRow})` : "0",
    v: totalStudents,
  };

  consolWS["B8"] = { t: "s", v: "PRESENTES" };
  consolWS["B9"] = {
    t: "n",
    f: totalStudents > 0 ? `SUM(${presLetter}${tableStartRow}:${presLetter}${tableEndRow})` : "0",
  };

  consolWS["C8"] = { t: "s", v: "TARDANZAS" };
  consolWS["C9"] = {
    t: "n",
    f: totalStudents > 0 ? `SUM(${tardLetter}${tableStartRow}:${tardLetter}${tableEndRow})` : "0",
  };

  consolWS["D8"] = { t: "s", v: "FALTAS" };
  consolWS["D9"] = {
    t: "n",
    f: totalStudents > 0 ? `SUM(${ausLetter}${tableStartRow}:${ausLetter}${tableEndRow})` : "0",
  };

  const kpiPermCol = colToLetter(Math.min(numDays + 1, 8));
  const kpiPctCol = colToLetter(Math.min(numDays + 4, 11));

  consolWS[`${kpiPermCol}8`] = { t: "s", v: "PERMISOS" };
  consolWS[`${kpiPermCol}9`] = {
    t: "n",
    f: totalStudents > 0 ? `SUM(${permLetter}${tableStartRow}:${permLetter}${tableEndRow})` : "0",
  };

  consolWS[`${kpiPctCol}8`] = { t: "s", v: "ASISTENCIA %" };
  consolWS[`${kpiPctCol}9`] = {
    t: "n",
    f: totalStudents > 0 ? `AVERAGE(${pctLetter}${tableStartRow}:${pctLetter}${tableEndRow})` : "1",
    z: "0.0%",
  };

  // 4. Main Table Headers (Row 11)
  consolWS["A11"] = { t: "s", v: "N.º" };
  consolWS["B11"] = { t: "s", v: "CÓDIGO" };
  consolWS["C11"] = { t: "s", v: "DNI" };
  consolWS["D11"] = { t: "s", v: "APELLIDOS Y NOMBRES" };

  evaluatedDates.forEach((ed, idx) => {
    const colLet = colToLetter(firstDayColIdx + idx);
    consolWS[`${colLet}11`] = { t: "s", v: ed.dayNumStr };
  });

  consolWS[`${presLetter}11`] = { t: "s", v: "PRESENTES" };
  consolWS[`${tardLetter}11`] = { t: "s", v: "TARDANZAS" };
  consolWS[`${ausLetter}11`] = { t: "s", v: "FALTAS" };
  consolWS[`${permLetter}11`] = { t: "s", v: "PERMISOS" };
  consolWS[`${regLetter}11`] = { t: "s", v: "DÍAS REGISTRADOS" };
  consolWS[`${pctLetter}11`] = { t: "s", v: "ASISTENCIA %" };
  consolWS[`${statusLetter}11`] = { t: "s", v: "ESTADO" };

  // 5. Populate Student Rows with Data & Automated Formulas
  students.forEach((student, sIdx) => {
    const row = tableStartRow + sIdx;

    consolWS[`A${row}`] = { t: "n", v: sIdx + 1 };
    consolWS[`B${row}`] = { t: "s", v: student.studentCode || `EST-${(sIdx + 1).toString().padStart(4, "0")}` };
    consolWS[`C${row}`] = { t: "s", v: student.dni };
    consolWS[`D${row}`] = { t: "s", v: `${student.lastName}, ${student.firstName}` };

    let pCount = 0;
    let tCount = 0;
    let aCount = 0;
    let jCount = 0;

    // Day attendance cells
    evaluatedDates.forEach((ed, dIdx) => {
      const colLet = colToLetter(firstDayColIdx + dIdx);
      const att = attendances.find(
        (a) =>
          a.studentId === student.id &&
          a.date === ed.dateStr &&
          (!section || a.sectionId === section.id) &&
          (!course || a.courseId === course.id)
      );

      let cellVal = "-";
      if (att) {
        if (att.status === "PRESENTE") {
          cellVal = "P";
          pCount++;
        } else if (att.status === "TARDANZA") {
          cellVal = "T";
          tCount++;
        } else if (att.status === "AUSENTE") {
          cellVal = "A";
          aCount++;
        } else if (att.status === "PERMISO") {
          cellVal = "J";
          jCount++;
        }
      }
      consolWS[`${colLet}${row}`] = { t: "s", v: cellVal };
    });

    const recordedDays = pCount + tCount + aCount + jCount;
    const computedPct = recordedDays > 0 ? (pCount + tCount * 0.7) / recordedDays : 1;
    const computedCondition = computedPct >= 0.9 ? "REGULAR" : computedPct >= 0.8 ? "OBSERVACIÓN" : "RIESGO DE INASISTENCIA";

    // Formulas for individual student row
    consolWS[`${presLetter}${row}`] = {
      t: "n",
      f: `COUNTIF(${firstDayLetter}${row}:${lastDayLetter}${row}, "P")`,
      v: pCount,
    };

    consolWS[`${tardLetter}${row}`] = {
      t: "n",
      f: `COUNTIF(${firstDayLetter}${row}:${lastDayLetter}${row}, "T")`,
      v: tCount,
    };

    consolWS[`${ausLetter}${row}`] = {
      t: "n",
      f: `COUNTIF(${firstDayLetter}${row}:${lastDayLetter}${row}, "A")`,
      v: aCount,
    };

    consolWS[`${permLetter}${row}`] = {
      t: "n",
      f: `COUNTIF(${firstDayLetter}${row}:${lastDayLetter}${row}, "J")`,
      v: jCount,
    };

    consolWS[`${regLetter}${row}`] = {
      t: "n",
      f: `${presLetter}${row}+${tardLetter}${row}+${ausLetter}${row}+${permLetter}${row}`,
      v: recordedDays,
    };

    consolWS[`${pctLetter}${row}`] = {
      t: "n",
      f: `IF(${regLetter}${row}>0, (${presLetter}${row}+(${tardLetter}${row}*0.7))/${regLetter}${row}, 1)`,
      v: computedPct,
      z: "0.0%",
    };

    consolWS[`${statusLetter}${row}`] = {
      t: "s",
      f: `IF(${pctLetter}${row}>=0.9, "REGULAR", IF(${pctLetter}${row}>=0.8, "OBSERVACIÓN", "RIESGO DE INASISTENCIA"))`,
      v: computedCondition,
    };
  });

  // 6. Summary Totals Row at the bottom of the table
  const totalsRow = tableEndRow + 1;
  consolWS[`D${totalsRow}`] = { t: "s", v: "TOTALES CONSOLIDADOS DEL AULA" };

  evaluatedDates.forEach((_, dIdx) => {
    const colLet = colToLetter(firstDayColIdx + dIdx);
    consolWS[`${colLet}${totalsRow}`] = {
      t: "n",
      f: totalStudents > 0 ? `COUNTIF(${colLet}${tableStartRow}:${colLet}${tableEndRow}, "P")` : "0",
    };
  });

  consolWS[`${presLetter}${totalsRow}`] = {
    t: "n",
    f: totalStudents > 0 ? `SUM(${presLetter}${tableStartRow}:${presLetter}${tableEndRow})` : "0",
  };
  consolWS[`${tardLetter}${totalsRow}`] = {
    t: "n",
    f: totalStudents > 0 ? `SUM(${tardLetter}${tableStartRow}:${tardLetter}${tableEndRow})` : "0",
  };
  consolWS[`${ausLetter}${totalsRow}`] = {
    t: "n",
    f: totalStudents > 0 ? `SUM(${ausLetter}${tableStartRow}:${ausLetter}${tableEndRow})` : "0",
  };
  consolWS[`${permLetter}${totalsRow}`] = {
    t: "n",
    f: totalStudents > 0 ? `SUM(${permLetter}${tableStartRow}:${permLetter}${tableEndRow})` : "0",
  };
  consolWS[`${regLetter}${totalsRow}`] = {
    t: "n",
    f: totalStudents > 0 ? `SUM(${regLetter}${tableStartRow}:${regLetter}${tableEndRow})` : "0",
  };
  consolWS[`${pctLetter}${totalsRow}`] = {
    t: "n",
    f: totalStudents > 0 ? `AVERAGE(${pctLetter}${tableStartRow}:${pctLetter}${tableEndRow})` : "1",
    z: "0.0%",
  };

  // 7. Monthly Summary & Legend Blocks below the table
  const summaryBlockStart = totalsRow + 3;

  // RESUMEN DEL MES
  consolWS[`A${summaryBlockStart}`] = { t: "s", v: "RESUMEN DEL MES" };
  consolWS[`A${summaryBlockStart + 1}`] = { t: "s", v: "Presentes" };
  consolWS[`B${summaryBlockStart + 1}`] = {
    t: "n",
    f: totalStudents > 0 ? `SUM(${presLetter}${tableStartRow}:${presLetter}${tableEndRow})` : "0",
  };

  consolWS[`A${summaryBlockStart + 2}`] = { t: "s", v: "Tardanzas" };
  consolWS[`B${summaryBlockStart + 2}`] = {
    t: "n",
    f: totalStudents > 0 ? `SUM(${tardLetter}${tableStartRow}:${tardLetter}${tableEndRow})` : "0",
  };

  consolWS[`A${summaryBlockStart + 3}`] = { t: "s", v: "Faltas" };
  consolWS[`B${summaryBlockStart + 3}`] = {
    t: "n",
    f: totalStudents > 0 ? `SUM(${ausLetter}${tableStartRow}:${ausLetter}${tableEndRow})` : "0",
  };

  consolWS[`A${summaryBlockStart + 4}`] = { t: "s", v: "Permisos" };
  consolWS[`B${summaryBlockStart + 4}`] = {
    t: "n",
    f: totalStudents > 0 ? `SUM(${permLetter}${tableStartRow}:${permLetter}${tableEndRow})` : "0",
  };

  consolWS[`A${summaryBlockStart + 5}`] = { t: "s", v: "Días registrados" };
  consolWS[`B${summaryBlockStart + 5}`] = {
    t: "n",
    f: totalStudents > 0 ? `SUM(${regLetter}${tableStartRow}:${regLetter}${tableEndRow})` : "0",
  };

  consolWS[`A${summaryBlockStart + 6}`] = { t: "s", v: "Asistencia promedio" };
  consolWS[`B${summaryBlockStart + 6}`] = {
    t: "n",
    f: totalStudents > 0 ? `AVERAGE(${pctLetter}${tableStartRow}:${pctLetter}${tableEndRow})` : "1",
    z: "0.0%",
  };

  // LEYENDA (Col D onwards)
  consolWS[`D${summaryBlockStart}`] = { t: "s", v: "LEYENDA DE ESTADOS Y CRITERIOS" };
  consolWS[`D${summaryBlockStart + 1}`] = { t: "s", v: "P" };
  consolWS[`E${summaryBlockStart + 1}`] = { t: "s", v: "Presente (Asistencia puntual - 100%)" };

  consolWS[`D${summaryBlockStart + 2}`] = { t: "s", v: "T" };
  consolWS[`E${summaryBlockStart + 2}`] = { t: "s", v: "Tardanza (Llegada fuera de hora - 70%)" };

  consolWS[`D${summaryBlockStart + 3}`] = { t: "s", v: "A" };
  consolWS[`E${summaryBlockStart + 3}`] = { t: "s", v: "Falta / Inasistencia Injustificada (0%)" };

  consolWS[`D${summaryBlockStart + 4}`] = { t: "s", v: "J" };
  consolWS[`E${summaryBlockStart + 4}`] = { t: "s", v: "Permiso / Falta Justificada" };

  consolWS[`D${summaryBlockStart + 5}`] = { t: "s", v: "-" };
  consolWS[`E${summaryBlockStart + 5}`] = { t: "s", v: "Sin Sesión Programada / Feriado" };

  // CRITERIOS DE CONDICIÓN
  const condCol = colToLetter(Math.min(numDays + 1, 8));
  const condDescCol = colToLetter(Math.min(numDays + 2, 9));
  consolWS[`${condCol}${summaryBlockStart}`] = { t: "s", v: "CONDICIÓN PEDAGÓGICA" };
  consolWS[`${condCol}${summaryBlockStart + 1}`] = { t: "s", v: "REGULAR" };
  consolWS[`${condDescCol}${summaryBlockStart + 1}`] = { t: "s", v: "Asistencia mayor o igual al 90%" };

  consolWS[`${condCol}${summaryBlockStart + 2}`] = { t: "s", v: "OBSERVACIÓN" };
  consolWS[`${condDescCol}${summaryBlockStart + 2}`] = { t: "s", v: "Asistencia entre 80% y 89%" };

  consolWS[`${condCol}${summaryBlockStart + 3}`] = { t: "s", v: "RIESGO DE INASISTENCIA" };
  consolWS[`${condDescCol}${summaryBlockStart + 3}`] = { t: "s", v: "Asistencia menor al 80% (Alerta de repitencia)" };

  // Define sheet bounds
  const lastRowConsol = summaryBlockStart + 8;
  consolWS["!ref"] = `A1:${statusLetter}${lastRowConsol}`;

  // Column Widths
  const consolCols: { wch: number }[] = [
    { wch: 5.5 }, // A: N.º
    { wch: 13 },  // B: CÓDIGO
    { wch: 11 },  // C: DNI
    { wch: 32 },  // D: APELLIDOS Y NOMBRES
  ];

  // Each day column (compact and readable)
  evaluatedDates.forEach(() => {
    consolCols.push({ wch: 4.8 });
  });

  // Calculated totals columns
  consolCols.push({ wch: 11.5 }); // PRESENTES
  consolCols.push({ wch: 11.5 }); // TARDANZAS
  consolCols.push({ wch: 10 });   // FALTAS
  consolCols.push({ wch: 10.5 }); // PERMISOS
  consolCols.push({ wch: 15 });   // DÍAS REGISTRADOS
  consolCols.push({ wch: 13.5 }); // ASISTENCIA %
  consolCols.push({ wch: 23 });   // ESTADO

  consolWS["!cols"] = consolCols;

  // Freeze Panes (Top 11 header rows and left 4 student identification columns)
  consolWS["!views"] = [
    {
      state: "frozen",
      xSplit: 4, // Freeze A, B, C, D
      ySplit: 11, // Freeze rows 1 to 11
      activePane: "bottomRight",
    },
  ];

  // Page Setup (Print Optimization for A4 Landscape)
  consolWS["!pageSetup"] = {
    orientation: "landscape",
    paperSize: 9, // A4
    fitToWidth: 1,
    fitToHeight: 0,
    scale: 100,
  };
  consolWS["!margins"] = {
    left: 0.25,
    right: 0.25,
    top: 0.4,
    bottom: 0.4,
    header: 0.2,
    footer: 0.2,
  };


  // =========================================================================
  // HOJA 1: DASHBOARD (EXECUTIVE KPI & SUMMARY PANEL)
  // =========================================================================
  const dashWS: XLSX.WorkSheet = {};

  dashWS["A1"] = { t: "s", v: "SISTEMA DE CONTROL DE ASISTENCIA" };
  dashWS["A2"] = { t: "s", v: "I.E. SAN JUAN BAUTISTA" };
  dashWS["A3"] = { t: "s", v: `PANEL DE CONTROL & INDICADORES · ${targetMonthFormatted}` };

  // Academic info
  dashWS["A5"] = { t: "s", v: "PERÍODO" };
  dashWS["A6"] = { t: "s", v: `${targetMonthName} ${targetYear}` };

  dashWS["B5"] = { t: "s", v: "GRADO Y SECCIÓN" };
  dashWS["B6"] = { t: "s", v: gradeSectionLabel };

  dashWS["C5"] = { t: "s", v: "CURSO / ASIGNATURA" };
  dashWS["C6"] = { t: "s", v: primaryCourseName };

  dashWS["D5"] = { t: "s", v: "DOCENTE RESPONSABLE" };
  dashWS["D6"] = { t: "s", v: teacherName };

  dashWS["E5"] = { t: "s", v: "FECHA DE EMISIÓN" };
  dashWS["E6"] = { t: "s", v: nowFormatted };

  // KPI Row
  dashWS["A8"] = { t: "s", v: "TOTAL ALUMNOS" };
  dashWS["A9"] = {
    t: "n",
    f: `CONSOLIDADO!A9`,
    v: totalStudents,
  };

  dashWS["B8"] = { t: "s", v: "ASISTENCIAS (P)" };
  dashWS["B9"] = {
    t: "n",
    f: `CONSOLIDADO!B9`,
  };

  dashWS["C8"] = { t: "s", v: "TARDANZAS (T)" };
  dashWS["C9"] = {
    t: "n",
    f: `CONSOLIDADO!C9`,
  };

  dashWS["D8"] = { t: "s", v: "FALTAS (A)" };
  dashWS["D9"] = {
    t: "n",
    f: `CONSOLIDADO!D9`,
  };

  dashWS["E8"] = { t: "s", v: "ASISTENCIA GENERAL %" };
  dashWS["E9"] = {
    t: "n",
    f: `CONSOLIDADO!${kpiPctCol}9`,
    z: "0.0%",
  };

  // Section: Student Condition Breakdown
  dashWS["A12"] = { t: "s", v: "DISTRIBUCIÓN DE CONDICIÓN PEDAGÓGICA DE ALUMNOS" };
  dashWS["A13"] = { t: "s", v: "Condición" };
  dashWS["B13"] = { t: "s", v: "Criterio" };
  dashWS["C13"] = { t: "s", v: "N.º Alumnos" };
  dashWS["D13"] = { t: "s", v: "% del Aula" };

  dashWS["A14"] = { t: "s", v: "REGULAR" };
  dashWS["B14"] = { t: "s", v: "Asistencia >= 90%" };
  dashWS["C14"] = {
    t: "n",
    f: `COUNTIF(CONSOLIDADO!${statusLetter}${tableStartRow}:${statusLetter}${tableEndRow}, "REGULAR")`,
  };
  dashWS["D14"] = {
    t: "n",
    f: `IF(A9>0, C14/A9, 0)`,
    z: "0.0%",
  };

  dashWS["A15"] = { t: "s", v: "OBSERVACIÓN" };
  dashWS["B15"] = { t: "s", v: "Asistencia entre 80% y 89%" };
  dashWS["C15"] = {
    t: "n",
    f: `COUNTIF(CONSOLIDADO!${statusLetter}${tableStartRow}:${statusLetter}${tableEndRow}, "OBSERVACIÓN")`,
  };
  dashWS["D15"] = {
    t: "n",
    f: `IF(A9>0, C15/A9, 0)`,
    z: "0.0%",
  };

  dashWS["A16"] = { t: "s", v: "RIESGO DE INASISTENCIA" };
  dashWS["B16"] = { t: "s", v: "Asistencia < 80%" };
  dashWS["C16"] = {
    t: "n",
    f: `COUNTIF(CONSOLIDADO!${statusLetter}${tableStartRow}:${statusLetter}${tableEndRow}, "RIESGO DE INASISTENCIA")`,
  };
  dashWS["D16"] = {
    t: "n",
    f: `IF(A9>0, C16/A9, 0)`,
    z: "0.0%",
  };

  dashWS["A17"] = { t: "s", v: "TOTAL" };
  dashWS["C17"] = { t: "n", f: `SUM(C14:C16)` };
  dashWS["D17"] = { t: "n", f: `SUM(D14:D16)`, z: "0.0%" };

  // Section: Attendance Event Distribution
  dashWS["A20"] = { t: "s", v: "CONSOLIDADO GLOBAL DE SESIONES Y REGISTROS" };
  dashWS["A21"] = { t: "s", v: "Tipo de Registro" };
  dashWS["B21"] = { t: "s", v: "Código" };
  dashWS["C21"] = { t: "s", v: "Total Marcaciones" };
  dashWS["D21"] = { t: "s", v: "% Participación" };

  dashWS["A22"] = { t: "s", v: "Asistencias Puntuales" };
  dashWS["B22"] = { t: "s", v: "P" };
  dashWS["C22"] = { t: "n", f: `B9` };
  dashWS["D22"] = { t: "n", f: `IF(C26>0, C22/C26, 0)`, z: "0.0%" };

  dashWS["A23"] = { t: "s", v: "Tardanzas" };
  dashWS["B23"] = { t: "s", v: "T" };
  dashWS["C23"] = { t: "n", f: `C9` };
  dashWS["D23"] = { t: "n", f: `IF(C26>0, C23/C26, 0)`, z: "0.0%" };

  dashWS["A24"] = { t: "s", v: "Faltas Injustificadas" };
  dashWS["B24"] = { t: "s", v: "A" };
  dashWS["C24"] = { t: "n", f: `D9` };
  dashWS["D24"] = { t: "n", f: `IF(C26>0, C24/C26, 0)`, z: "0.0%" };

  dashWS["A25"] = { t: "s", v: "Permisos / Justificaciones" };
  dashWS["B25"] = { t: "s", v: "J" };
  dashWS["C25"] = { t: "n", f: `CONSOLIDADO!${kpiPermCol}9` };
  dashWS["D25"] = { t: "n", f: `IF(C26>0, C25/C26, 0)`, z: "0.0%" };

  dashWS["A26"] = { t: "s", v: "TOTAL REGISTROS EVALUADOS" };
  dashWS["C26"] = { t: "n", f: `SUM(C22:C25)` };
  dashWS["D26"] = { t: "n", f: `SUM(D22:D25)`, z: "0.0%" };

  dashWS["!ref"] = "A1:E28";
  dashWS["!cols"] = [
    { wch: 30 }, // A
    { wch: 25 }, // B
    { wch: 18 }, // C
    { wch: 25 }, // D
    { wch: 22 }, // E
  ];

  // =========================================================================
  // HOJA 3: ASISTENCIAS (FULL AUDIT / TRANSACTION LOG)
  // =========================================================================
  const auditWS: XLSX.WorkSheet = {};

  auditWS["A1"] = { t: "s", v: "SISTEMA DE CONTROL DE ASISTENCIA" };
  auditWS["A2"] = { t: "s", v: "I.E. SAN JUAN BAUTISTA" };
  auditWS["A3"] = { t: "s", v: `HISTORIAL DETALLADO Y AUDITORÍA DE SESIONES` };

  auditWS["A5"] = { t: "s", v: "N.º" };
  auditWS["B5"] = { t: "s", v: "FECHA" };
  auditWS["C5"] = { t: "s", v: "DÍA" };
  auditWS["D5"] = { t: "s", v: "CÓDIGO" };
  auditWS["E5"] = { t: "s", v: "DNI" };
  auditWS["F5"] = { t: "s", v: "APELLIDOS Y NOMBRES" };
  auditWS["G5"] = { t: "s", v: "GRADO Y SECCIÓN" };
  auditWS["H5"] = { t: "s", v: "CURSO MATRICULADO" };
  auditWS["I5"] = { t: "s", v: "ESTADO" };
  auditWS["J5"] = { t: "s", v: "OBSERVACIÓN / JUSTIFICACIÓN" };
  auditWS["K5"] = { t: "s", v: "HORA REGISTRO" };

  const sortedAttendances = [...attendances].sort((a, b) => b.date.localeCompare(a.date));
  let auditRow = 6;

  sortedAttendances.forEach((att, idx) => {
    const student = students.find((s) => s.id === att.studentId);
    const dObj = new Date(`${att.date}T12:00:00`);
    const dayName = dObj.toLocaleDateString("es-PE", { weekday: "short" }).toUpperCase();

    // Resolve course for this exact record or student
    let itemCourseName = "";
    if (att.courseId) {
      itemCourseName = courses.find((c) => c.id === att.courseId)?.name || "";
    }
    if (!itemCourseName) {
      itemCourseName = resolveStudentCourse(
        student,
        course,
        courses,
        enrollments,
        teacherAssignments,
        section,
        grade
      );
    }

    auditWS[`A${auditRow}`] = { t: "n", v: idx + 1 };
    auditWS[`B${auditRow}`] = { t: "s", v: att.date };
    auditWS[`C${auditRow}`] = { t: "s", v: dayName };
    auditWS[`D${auditRow}`] = { t: "s", v: student?.studentCode || "-" };
    auditWS[`E${auditRow}`] = { t: "s", v: student?.dni || "-" };
    auditWS[`F${auditRow}`] = { t: "s", v: student ? `${student.lastName}, ${student.firstName}` : "Estudiante" };
    auditWS[`G${auditRow}`] = { t: "s", v: gradeSectionLabel };
    auditWS[`H${auditRow}`] = { t: "s", v: itemCourseName };
    auditWS[`I${auditRow}`] = { t: "s", v: att.status };
    auditWS[`J${auditRow}`] = { t: "s", v: att.remarks || "-" };
    auditWS[`K${auditRow}`] = { t: "s", v: att.recordedAt || "-" };

    auditRow++;
  });

  auditWS["!ref"] = `A1:K${Math.max(auditRow, 7)}`;
  auditWS["!cols"] = [
    { wch: 6 },
    { wch: 13 },
    { wch: 8 },
    { wch: 14 },
    { wch: 12 },
    { wch: 32 },
    { wch: 20 },
    { wch: 24 }, // H: CURSO MATRICULADO
    { wch: 14 },
    { wch: 30 },
    { wch: 15 },
  ];
  auditWS["!views"] = [{ state: "frozen", xSplit: 0, ySplit: 5 }];

  // =========================================================================
  // HOJA 4: ALUMNOS (STUDENT DIRECTORY WITH ENROLLED COURSES)
  // =========================================================================
  const studentsWS: XLSX.WorkSheet = {};

  studentsWS["A1"] = { t: "s", v: "SISTEMA DE CONTROL DE ASISTENCIA" };
  studentsWS["A2"] = { t: "s", v: "I.E. SAN JUAN BAUTISTA" };
  studentsWS["A3"] = { t: "s", v: `DIRECTORIO OFICIAL DE ESTUDIANTES` };

  studentsWS["A5"] = { t: "s", v: "N.º" };
  studentsWS["B5"] = { t: "s", v: "CÓDIGO" };
  studentsWS["C5"] = { t: "s", v: "DNI" };
  studentsWS["D5"] = { t: "s", v: "APELLIDOS" };
  studentsWS["E5"] = { t: "s", v: "NOMBRES" };
  studentsWS["F5"] = { t: "s", v: "GRADO" };
  studentsWS["G5"] = { t: "s", v: "SECCIÓN" };
  studentsWS["H5"] = { t: "s", v: "CURSO / ASIGNATURA MATRICULADA" };
  studentsWS["I5"] = { t: "s", v: "ESTADO" };
  studentsWS["J5"] = { t: "s", v: "APODERADO / CONTACTO" };
  studentsWS["K5"] = { t: "s", v: "TELÉFONO" };

  students.forEach((s, idx) => {
    const r = 6 + idx;
    const studentCourse = resolveStudentCourse(
      s,
      course,
      courses,
      enrollments,
      teacherAssignments,
      section,
      grade
    );

    studentsWS[`A${r}`] = { t: "n", v: idx + 1 };
    studentsWS[`B${r}`] = { t: "s", v: s.studentCode || `EST-${(idx + 1).toString().padStart(4, "0")}` };
    studentsWS[`C${r}`] = { t: "s", v: s.dni };
    studentsWS[`D${r}`] = { t: "s", v: s.lastName };
    studentsWS[`E${r}`] = { t: "s", v: s.firstName };
    studentsWS[`F${r}`] = { t: "s", v: gradeName };
    studentsWS[`G${r}`] = { t: "s", v: sectionName };
    studentsWS[`H${r}`] = { t: "s", v: studentCourse };
    studentsWS[`I${r}`] = { t: "s", v: s.status || "Activo" };
    studentsWS[`J${r}`] = { t: "s", v: s.emergencyContact || "-" };
    studentsWS[`K${r}`] = { t: "s", v: s.phone || s.email || "-" };
  });

  studentsWS["!ref"] = `A1:K${Math.max(6 + students.length, 7)}`;
  studentsWS["!cols"] = [
    { wch: 6 },
    { wch: 14 },
    { wch: 12 },
    { wch: 20 },
    { wch: 20 },
    { wch: 16 },
    { wch: 10 },
    { wch: 28 }, // H: CURSO MATRICULADO
    { wch: 12 },
    { wch: 25 },
    { wch: 16 },
  ];
  studentsWS["!views"] = [{ state: "frozen", xSplit: 0, ySplit: 5 }];

  // =========================================================================
  // HOJA 5: CONFIGURACIÓN (VALIDATION & SYSTEM PARAMETERS)
  // =========================================================================
  const configWS: XLSX.WorkSheet = {};

  configWS["A1"] = { t: "s", v: "PARÁMETROS Y TABLAS DE VALIDACIÓN DEL SISTEMA" };

  // Code list
  configWS["A3"] = { t: "s", v: "CÓDIGOS DE ASISTENCIA VÁLIDOS" };
  configWS["A4"] = { t: "s", v: "CÓDIGO" };
  configWS["B4"] = { t: "s", v: "ESTADO" };
  configWS["C4"] = { t: "s", v: "PONDERACIÓN" };
  configWS["D4"] = { t: "s", v: "CATEGORÍA" };

  configWS["A5"] = { t: "s", v: "P" };
  configWS["B5"] = { t: "s", v: "Presente" };
  configWS["C5"] = { t: "n", v: 1, z: "0%" };
  configWS["D5"] = { t: "s", v: "Asistencia Efectiva" };

  configWS["A6"] = { t: "s", v: "T" };
  configWS["B6"] = { t: "s", v: "Tardanza" };
  configWS["C6"] = { t: "n", v: 0.7, z: "0%" };
  configWS["D6"] = { t: "s", v: "Puntualidad" };

  configWS["A7"] = { t: "s", v: "A" };
  configWS["B7"] = { t: "s", v: "Falta Injustificada" };
  configWS["C7"] = { t: "n", v: 0, z: "0%" };
  configWS["D7"] = { t: "s", v: "Inasistencia" };

  configWS["A8"] = { t: "s", v: "J" };
  configWS["B8"] = { t: "s", v: "Permiso / Justificado" };
  configWS["C8"] = { t: "s", v: "Justificada" };
  configWS["D8"] = { t: "s", v: "Permiso" };

  configWS["A9"] = { t: "s", v: "-" };
  configWS["B9"] = { t: "s", v: "Sin Sesión" };
  configWS["C9"] = { t: "s", v: "No Aplica" };
  configWS["D9"] = { t: "s", v: "Neutro" };

  // Scale of condition
  configWS["A12"] = { t: "s", v: "ESCALA DE CONDICIÓN PEDAGÓGICA" };
  configWS["A13"] = { t: "s", v: "RANGO %" };
  configWS["B13"] = { t: "s", v: "CONDICIÓN" };
  configWS["C13"] = { t: "s", v: "ACCIÓN SUGERIDA" };

  configWS["A14"] = { t: "s", v: ">= 90%" };
  configWS["B14"] = { t: "s", v: "REGULAR" };
  configWS["C14"] = { t: "s", v: "Asistencia continua y satisfactoria" };

  configWS["A15"] = { t: "s", v: "80% - 89%" };
  configWS["B15"] = { t: "s", v: "OBSERVACIÓN" };
  configWS["C15"] = { t: "s", v: "Comunicación preventiva con apoderado" };

  configWS["A16"] = { t: "s", v: "< 80%" };
  configWS["B16"] = { t: "s", v: "RIESGO DE INASISTENCIA" };
  configWS["C16"] = { t: "s", v: "Alerta de deserción escolar / citación urgente" };

  configWS["!ref"] = "A1:D18";
  configWS["!cols"] = [{ wch: 14 }, { wch: 25 }, { wch: 20 }, { wch: 35 }];

  // =========================================================================
  // APPEND SHEETS IN ORDER AND EXPORT
  // =========================================================================
  XLSX.utils.book_append_sheet(wb, dashWS, "DASHBOARD");
  XLSX.utils.book_append_sheet(wb, consolWS, "CONSOLIDADO");
  XLSX.utils.book_append_sheet(wb, auditWS, "ASISTENCIAS");
  XLSX.utils.book_append_sheet(wb, studentsWS, "ALUMNOS");
  XLSX.utils.book_append_sheet(wb, configWS, "CONFIGURACIÓN");

  const cleanGrade = (grade?.name || "Grado").replace(/[/\\?%*:|"<>]/g, "");
  const cleanSection = (section?.name || "Sec").replace(/[/\\?%*:|"<>]/g, "");
  const fileName = `Consolidado_Asistencia_${cleanGrade}_${cleanSection}_${targetMonthName}_${targetYear}.xlsx`;

  XLSX.writeFile(wb, fileName);
}
