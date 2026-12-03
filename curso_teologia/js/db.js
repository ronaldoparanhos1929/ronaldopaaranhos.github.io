/**
 * Camada de Persistência Local via IndexedDB para o Sistema Teológico
 * Suporta armazenamento de fotos em Base64, notas, presenças e configurações sem limites do localStorage.
 */

const DB_NAME = "TeologiaAcademicoDB";
const DB_VERSION = 1;

class AcademicDatabase {
  constructor() {
    this.db = null;
    this.ready = this.init();
  }

  async init() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        // Tabela de Alunos
        if (!db.objectStoreNames.contains("students")) {
          const studentStore = db.createObjectStore("students", { keyPath: "id" });
          studentStore.createIndex("enrollment", "enrollment", { unique: true });
          studentStore.createIndex("level", "level", { unique: false });
          studentStore.createIndex("status", "status", { unique: false });
          studentStore.createIndex("name", "name", { unique: false });
        }

        // Tabela de Notas e Frequências por Disciplina
        // ID composto: `${studentId}_${levelId}_${moduleId}_${subjectId}`
        if (!db.objectStoreNames.contains("grades")) {
          const gradeStore = db.createObjectStore("grades", { keyPath: "id" });
          gradeStore.createIndex("studentId", "studentId", { unique: false });
          gradeStore.createIndex("studentLevel", ["studentId", "levelId"], { unique: false });
          gradeStore.createIndex("moduleKey", ["levelId", "moduleId", "subjectId"], { unique: false });
        }

        // Tabela de Configurações Gerais e Templates
        if (!db.objectStoreNames.contains("settings")) {
          db.createObjectStore("settings", { keyPath: "key" });
        }
      };

      request.onsuccess = (event) => {
        this.db = event.target.result;
        resolve(this.db);
      };

      request.onerror = (event) => {
        console.error("Erro ao abrir IndexedDB:", event.target.error);
        reject(event.target.error);
      };
    });
  }

  // --- Operações de Configurações ---
  async getSetting(key, defaultValue = null) {
    await this.ready;
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction("settings", "readonly");
      const store = tx.objectStore("settings");
      const req = store.get(key);
      req.onsuccess = () => {
        resolve(req.result ? req.result.value : defaultValue);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async setSetting(key, value) {
    await this.ready;
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction("settings", "readwrite");
      const store = tx.objectStore("settings");
      const req = store.put({ key, value, updatedAt: new Date().toISOString() });
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  }

  // --- Operações de Alunos ---
  async getAllStudents() {
    await this.ready;
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction("students", "readonly");
      const store = tx.objectStore("students");
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }

  async getStudentById(id) {
    await this.ready;
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction("students", "readonly");
      const store = tx.objectStore("students");
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async saveStudent(studentData) {
    await this.ready;
    if (!studentData.id) {
      studentData.id = "std_" + Date.now() + "_" + Math.random().toString(36).substr(2, 6);
    }
    if (!studentData.createdAt) {
      studentData.createdAt = new Date().toISOString();
    }
    studentData.updatedAt = new Date().toISOString();

    return new Promise((resolve, reject) => {
      const tx = this.db.transaction("students", "readwrite");
      const store = tx.objectStore("students");
      const req = store.put(studentData);
      req.onsuccess = () => resolve(studentData);
      req.onerror = () => reject(req.error);
    });
  }

  async deleteStudent(id) {
    await this.ready;
    // Remove também as notas associadas ao aluno
    const allGrades = await this.getGradesForStudent(id);
    const tx = this.db.transaction(["students", "grades"], "readwrite");
    const studentStore = tx.objectStore("students");
    const gradeStore = tx.objectStore("grades");

    studentStore.delete(id);
    allGrades.forEach(g => gradeStore.delete(g.id));

    return new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  // Gerador de Matrícula Única: ANO-NÍVEL-SEQUENCIAL (ex: 2026-EXP-001)
  async generateEnrollment(levelId) {
    const students = await this.getAllStudents();
    const currentYear = new Date().getFullYear();
    const prefix = levelId === "master" ? "MST" : "EXP";
    const pattern = `${currentYear}-${prefix}-`;
    
    let maxSeq = 0;
    students.forEach(s => {
      if (s.enrollment && s.enrollment.startsWith(pattern)) {
        const numPart = parseInt(s.enrollment.replace(pattern, ""), 10);
        if (!isNaN(numPart) && numPart > maxSeq) {
          maxSeq = numPart;
        }
      }
    });

    const nextSeq = String(maxSeq + 1).padStart(3, "0");
    return `${pattern}${nextSeq}`;
  }

  // --- Operações de Notas e Presenças ---
  async getGrade(studentId, levelId, moduleId, subjectId) {
    await this.ready;
    const id = `${studentId}_${levelId}_${moduleId}_${subjectId}`;
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction("grades", "readonly");
      const store = tx.objectStore("grades");
      const req = store.get(id);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  }

  async getGradesForStudent(studentId, levelId = null) {
    await this.ready;
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction("grades", "readonly");
      const store = tx.objectStore("grades");
      const index = store.index("studentId");
      const req = index.getAll(studentId);

      req.onsuccess = () => {
        let list = req.result || [];
        if (levelId) {
          list = list.filter(g => g.levelId === levelId);
        }
        resolve(list);
      };
      req.onerror = () => reject(req.error);
    });
  }

  async saveGrade(record) {
    await this.ready;
    const id = `${record.studentId}_${record.levelId}_${record.moduleId}_${record.subjectId}`;
    record.id = id;
    record.updatedAt = new Date().toISOString();

    return new Promise((resolve, reject) => {
      const tx = this.db.transaction("grades", "readwrite");
      const store = tx.objectStore("grades");
      const req = store.put(record);
      req.onsuccess = () => resolve(record);
      req.onerror = () => reject(req.error);
    });
  }

  // Salva em lote para uma turma/disciplina inteira
  async saveGradesBatch(records) {
    await this.ready;
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction("grades", "readwrite");
      const store = tx.objectStore("grades");
      records.forEach(rec => {
        rec.id = `${rec.studentId}_${rec.levelId}_${rec.moduleId}_${rec.subjectId}`;
        rec.updatedAt = new Date().toISOString();
        store.put(rec);
      });
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  }

  // --- Análise de Desempenho e Progresso Acadêmico ---
  /**
   * Avalia a situação do aluno em um nível:
   * - Verifica módulos concluídos
   * - Calcula notas e faltas
   * - Informa se concluiu o Expert e está apto ao Master
   */
  async calculateStudentProgress(studentId, levelId, academicSettings = null) {
    if (!academicSettings) {
      academicSettings = await this.getSetting("academicConfig", {
        minPassingGrade: 7.0,
        minAttendancePercent: 75,
        gradingMethod: "weighted", // "weighted", "average", "sum"
        exerciseWeight: 0.4,
        examWeight: 0.6
      });
    }

    const studentGrades = await this.getGradesForStudent(studentId, levelId);
    const levelInfo = CURRICULUM_DATA.levels[levelId];
    if (!levelInfo) return null;

    let totalSubjectsInLevel = 0;
    let completedSubjects = 0;
    let approvedSubjects = 0;
    let sumFinalGrades = 0;
    let totalClasses = 0;
    let totalPresent = 0;

    const moduleStatus = {};

    Object.keys(levelInfo.modules).forEach(modKey => {
      const mod = levelInfo.modules[modKey];
      let modSubjectsTotal = mod.subjects.length;
      let modSubjectsApproved = 0;
      let modSubjectsFinished = 0;
      let modGradesSum = 0;
      const subjectsDetail = [];

      mod.subjects.forEach(subj => {
        totalSubjectsInLevel++;
        const gradeRec = studentGrades.find(g => g.moduleId === mod.id && g.subjectId === subj.id);

        let lessons = subj.totalLessons || 4;
        let attendance = gradeRec && Array.isArray(gradeRec.attendance) ? gradeRec.attendance : [];
        let presentCount = attendance.filter(a => a === true || a === "P").length;
        let attendancePct = lessons > 0 ? Math.round((presentCount / lessons) * 100) : 100;

        // Notas dos Exercícios
        let exercises = gradeRec && Array.isArray(gradeRec.exercises) ? gradeRec.exercises : [];
        let validExCount = 0;
        let exSum = 0;
        for (let i = 0; i < lessons; i++) {
          if (exercises[i] !== undefined && exercises[i] !== null && exercises[i] !== "") {
            exSum += Number(exercises[i]);
            validExCount++;
          }
        }
        let exerciseAverage = validExCount > 0 ? (exSum / validExCount) : 0;

        // Nota da Prova do Módulo
        let examGrade = gradeRec && gradeRec.examGrade !== undefined && gradeRec.examGrade !== null ? Number(gradeRec.examGrade) : null;

        // Cálculo da Média Final da Disciplina
        let finalGrade = 0;
        let isEvaluated = false;

        if (academicSettings.gradingMethod === "weighted") {
          if (examGrade !== null) {
            finalGrade = (exerciseAverage * academicSettings.exerciseWeight) + (examGrade * academicSettings.examWeight);
            isEvaluated = true;
          } else if (validExCount > 0) {
            finalGrade = exerciseAverage;
          }
        } else if (academicSettings.gradingMethod === "average") {
          let count = validExCount + (examGrade !== null ? 1 : 0);
          finalGrade = count > 0 ? (exSum + (examGrade || 0)) / count : 0;
          if (examGrade !== null) isEvaluated = true;
        } else {
          // Soma simples
          finalGrade = exSum + (examGrade || 0);
          if (examGrade !== null) isEvaluated = true;
        }

        finalGrade = Math.round(finalGrade * 10) / 10;

        // Status de Aprovação
        let status = "cursando";
        if (isEvaluated || attendance.length >= lessons) {
          modSubjectsFinished++;
          completedSubjects++;
          if (attendancePct < academicSettings.minAttendancePercent) {
            status = "reprovado_falta";
          } else if (finalGrade >= academicSettings.minPassingGrade) {
            status = "aprovado";
            modSubjectsApproved++;
            approvedSubjects++;
          } else {
            status = "reprovado_nota";
          }
        }

        sumFinalGrades += finalGrade;
        modGradesSum += finalGrade;
        totalClasses += lessons;
        totalPresent += presentCount;

        subjectsDetail.push({
          subjectId: subj.id,
          subjectName: subj.name,
          lessons,
          presentCount,
          attendancePct,
          exerciseAverage: Math.round(exerciseAverage * 10) / 10,
          examGrade,
          finalGrade,
          status,
          gradeRecord: gradeRec
        });
      });

      moduleStatus[mod.id] = {
        moduleId: mod.id,
        moduleName: mod.name,
        canEntry: mod.canEntry,
        totalSubjects: modSubjectsTotal,
        finishedSubjects: modSubjectsFinished,
        approvedSubjects: modSubjectsApproved,
        isCompleted: modSubjectsApproved === modSubjectsTotal,
        averageGrade: modSubjectsTotal > 0 ? Math.round((modGradesSum / modSubjectsTotal) * 10) / 10 : 0,
        subjects: subjectsDetail
      };
    });

    const isAllCompleted = approvedSubjects === totalSubjectsInLevel && totalSubjectsInLevel > 0;
    const generalAverage = totalSubjectsInLevel > 0 ? Math.round((sumFinalGrades / totalSubjectsInLevel) * 10) / 10 : 0;
    const overallAttendance = totalClasses > 0 ? Math.round((totalPresent / totalClasses) * 100) : 100;

    return {
      levelId,
      levelName: levelInfo.name,
      totalSubjectsInLevel,
      completedSubjects,
      approvedSubjects,
      generalAverage,
      overallAttendance,
      isAllCompleted,
      modules: moduleStatus
    };
  }

  // --- Backup e Restauração ---
  async exportFullBackup() {
    await this.ready;
    const students = await this.getAllStudents();
    
    // Obter todas as notas
    const grades = await new Promise((resolve, reject) => {
      const tx = this.db.transaction("grades", "readonly");
      const store = tx.objectStore("grades");
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });

    // Obter todas as configurações
    const settings = await new Promise((resolve, reject) => {
      const tx = this.db.transaction("settings", "readonly");
      const store = tx.objectStore("settings");
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });

    return {
      appName: "SistemaTeologicoAcademico",
      version: "1.0",
      exportDate: new Date().toISOString(),
      data: {
        students,
        grades,
        settings
      }
    };
  }

  async importFullBackup(backupJson) {
    await this.ready;
    if (!backupJson || !backupJson.data) {
      throw new Error("Arquivo de backup inválido ou incompatível.");
    }

    const { students = [], grades = [], settings = [] } = backupJson.data;

    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(["students", "grades", "settings"], "readwrite");
      
      const studentStore = tx.objectStore("students");
      const gradeStore = tx.objectStore("grades");
      const settingStore = tx.objectStore("settings");

      // Limpar dados anteriores
      studentStore.clear();
      gradeStore.clear();
      settingStore.clear();

      students.forEach(s => studentStore.put(s));
      grades.forEach(g => gradeStore.put(g));
      settings.forEach(st => settingStore.put(st));

      tx.oncomplete = () => resolve({
        studentsCount: students.length,
        gradesCount: grades.length,
        settingsCount: settings.length
      });

      tx.onerror = () => reject(tx.error);
    });
  }

  // --- Dados de Demonstração ---
  async seedDemoData() {
    await this.ready;
    // Verifica se já existem alunos
    const existing = await this.getAllStudents();
    if (existing.length > 0) return false;

    // Configurações padrão
    await this.setSetting("institutionConfig", {
      name: "SEMINÁRIO TEOLÓGICO DE FORMAÇÃO AVANÇADA",
      subtitle: "Curso Livre e Gratuito para Desenvolvimento Avançado em Teologia",
      directorName: "Pr. Dr. Carlos Eduardo Silva",
      directorRole: "Diretor Geral Acadêmico",
      coordinatorName: "Prof. Marcos Antônio Ribeiro",
      coordinatorRole: "Coordenador Pedagógico",
      pastorName: "Pr. Presidente Roberto Nascimento",
      pastorRole: "Pastor Presidente",
      city: "São Paulo - SP",
      primaryColor: "#1e3a8a", // Blue-900
      secondaryColor: "#b45309", // Amber-700
      accentColor: "#d97706"
    });

    await this.setSetting("academicConfig", {
      minPassingGrade: 7.0,
      minAttendancePercent: 75,
      gradingMethod: "weighted",
      exerciseWeight: 0.4,
      examWeight: 0.6
    });

    // Aluno 1: Concluiu o Expert com honras, agora apto para o Master!
    const student1 = {
      id: "std_demo_1",
      name: "Priscila Vasconcelos de Oliveira",
      enrollment: "2025-EXP-001",
      cpf: "123.456.789-01",
      rg: "12.345.678-9",
      phone: "(11) 98765-4321",
      email: "priscila.oliveira@email.com",
      birthDate: "1994-05-18",
      address: "Rua das Oliveiras, 120, Apto 32 - São Paulo/SP",
      level: "expert",
      entryModule: "modulo1",
      currentModule: "modulo4",
      status: "concluido_expert", // Concluiu todo o Expert!
      canEnrollMaster: true,
      photo: null, // Sistema renderizará avatar estilizado com iniciais
      createdAt: "2025-02-10T08:00:00.000Z"
    };

    // Aluno 2: Aluno em andamento no Nível Expert (entrou pelo Módulo III - rotação!)
    const student2 = {
      id: "std_demo_2",
      name: "Lucas Gabriel dos Santos",
      enrollment: "2026-EXP-002",
      cpf: "987.654.321-99",
      rg: "98.765.432-1",
      phone: "(11) 91234-5678",
      email: "lucas.santos@email.com",
      birthDate: "1998-11-04",
      address: "Av. da Esperança, 450 - Guarulhos/SP",
      level: "expert",
      entryModule: "modulo3", // Teste de módulo rotativo
      currentModule: "modulo3",
      status: "ativo",
      canEnrollMaster: false,
      photo: null,
      createdAt: "2026-01-15T09:30:00.000Z"
    };

    // Aluno 3: Aluno matriculado no Nível Master
    const student3 = {
      id: "std_demo_3",
      name: "Elias Ferreira Neves",
      enrollment: "2026-MST-001",
      cpf: "555.444.333-22",
      rg: "33.222.111-0",
      phone: "(11) 99887-7665",
      email: "elias.neves@email.com",
      birthDate: "1987-08-25",
      address: "Rua Monte Sião, 77 - Santo André/SP",
      level: "master",
      entryModule: "modulo1",
      currentModule: "modulo1",
      status: "ativo",
      canEnrollMaster: true,
      photo: null,
      createdAt: "2026-02-01T10:00:00.000Z"
    };

    await this.saveStudent(student1);
    await this.saveStudent(student2);
    await this.saveStudent(student3);

    // Notas completas do Aluno 1 para todos os 4 módulos do Expert
    const expertMods = CURRICULUM_DATA.levels.expert.modules;
    const gradesStudent1 = [];

    Object.keys(expertMods).forEach((mKey) => {
      const mod = expertMods[mKey];
      mod.subjects.forEach(subj => {
        const att = Array(subj.totalLessons).fill(true);
        const ex = Array(subj.totalLessons).fill(9.5);
        gradesStudent1.push({
          studentId: student1.id,
          levelId: "expert",
          moduleId: mod.id,
          subjectId: subj.id,
          attendance: att,
          exercises: ex,
          examGrade: 9.8
        });
      });
    });

    await this.saveGradesBatch(gradesStudent1);

    // Notas parciais do Aluno 2 (Módulo III do Expert)
    const gradesStudent2 = [
      {
        studentId: student2.id,
        levelId: "expert",
        moduleId: "modulo3",
        subjectId: "escatologia",
        attendance: [true, true, true, false, true],
        exercises: [8, 10, 8, 10, 9],
        examGrade: 8.5
      },
      {
        studentId: student2.id,
        levelId: "expert",
        moduleId: "modulo3",
        subjectId: "dizimos_ofertas",
        attendance: [true, true, true, true],
        exercises: [10, 9, 10, 10],
        examGrade: 9.5
      },
      {
        studentId: student2.id,
        levelId: "expert",
        moduleId: "modulo3",
        subjectId: "mordomia_crista",
        attendance: [true, true, true, true],
        exercises: [9, 9, 8, 10],
        examGrade: 9.0
      }
    ];

    await this.saveGradesBatch(gradesStudent2);
    return true;
  }
}

// Instância global do banco
const academicDB = new AcademicDatabase();

if (typeof window !== "undefined") {
  window.AcademicDatabase = AcademicDatabase;
  window.academicDB = academicDB;
}

