/**
 * Aplicação Principal do Sistema de Controle Teológico
 * Gerencia o estado da aplicação, eventos de navegação, modais, formulários e renderização
 */

class AcademicApp {
  constructor() {
    this.currentTab = "dashboard";
    this.currentLevel = "expert";
    this.currentModule = "modulo1";
    this.currentSubjectId = "bibliologia";
    this.institutionConfig = {};
    this.academicConfig = {};
    this.certificateConfig = {};
    this.certificateManager = new CertificateManager();
    this.activeModalStudent = null;
    this.selectedCertStudentId = null;
    this.selectedCertLevel = "expert";
    this.certViewMode = "front"; // "front" ou "back"
  }

  async init() {
    // 1. Carrega dados de demonstração caso seja o primeiro uso
    await academicDB.seedDemoData();

    // 2. Carrega configurações do banco
    this.institutionConfig = await academicDB.getSetting("institutionConfig", {
      name: "SEMINÁRIO TEOLÓGICO DE FORMAÇÃO AVANÇADA",
      subtitle: "Curso Livre e Gratuito para Desenvolvimento Avançado em Teologia",
      directorName: "Pr. Dr. Carlos Eduardo Silva",
      directorRole: "Diretor Geral Acadêmico",
      coordinatorName: "Prof. Marcos Antônio Ribeiro",
      coordinatorRole: "Coordenador Pedagógico",
      pastorName: "Pr. Presidente Roberto Nascimento",
      pastorRole: "Pastor Presidente",
      city: "São Paulo - SP",
      theme: "navy-gold"
    });

    this.academicConfig = await academicDB.getSetting("academicConfig", {
      minPassingGrade: 7.0,
      minAttendancePercent: 75,
      gradingMethod: "weighted",
      exerciseWeight: 0.4,
      examWeight: 0.6
    });

    this.certificateConfig = await this.certificateManager.getConfig();

    // Aplica o tema visual configurado
    this.applyTheme(this.institutionConfig.theme || "navy-gold");

    // Registra os ouvintes de eventos da interface
    this.setupEventListeners();

    // Renderiza a aba inicial
    this.switchTab("dashboard");
  }

  applyTheme(themeKey) {
    document.body.setAttribute("data-theme", themeKey);
    const themeSelector = document.getElementById("cfg-theme");
    if (themeSelector) themeSelector.value = themeKey;
  }

  setupEventListeners() {
    // Navegação lateral por abas
    document.querySelectorAll("[data-nav-tab]").forEach(btn => {
      btn.addEventListener("click", (e) => {
        const tab = e.currentTarget.getAttribute("data-nav-tab");
        this.switchTab(tab);
      });
    });

    // Seletor de tema na tela de configurações
    const themeSelect = document.getElementById("cfg-theme");
    if (themeSelect) {
      themeSelect.addEventListener("change", async (e) => {
        const theme = e.target.value;
        this.applyTheme(theme);
        this.institutionConfig.theme = theme;
        await academicDB.setSetting("institutionConfig", this.institutionConfig);
        this.showToast("Tema visual atualizado com sucesso!");
      });
    }

    // Modal de Cadastro de Aluno
    const btnNewStudent = document.getElementById("btn-new-student");
    if (btnNewStudent) {
      btnNewStudent.addEventListener("click", () => this.openStudentModal());
    }

    const formStudent = document.getElementById("form-student");
    if (formStudent) {
      formStudent.addEventListener("submit", (e) => this.handleSaveStudent(e));
    }

    // Gerador de matrícula no modal de aluno
    const btnGenEnrollment = document.getElementById("btn-generate-enrollment");
    if (btnGenEnrollment) {
      btnGenEnrollment.addEventListener("click", async () => {
        const level = document.getElementById("student-level").value;
        const newEnrollment = await academicDB.generateEnrollment(level);
        document.getElementById("student-enrollment").value = newEnrollment;
      });
    }

    // Alteração de nível no formulário de aluno: valida regra Expert -> Master
    const studentLevelInput = document.getElementById("student-level");
    if (studentLevelInput) {
      studentLevelInput.addEventListener("change", (e) => this.handleStudentLevelChange(e.target.value));
    }

    // Upload de foto do aluno
    const photoInput = document.getElementById("student-photo-input");
    if (photoInput) {
      photoInput.addEventListener("change", (e) => this.handlePhotoUpload(e));
    }

    const btnRemovePhoto = document.getElementById("btn-remove-photo");
    if (btnRemovePhoto) {
      btnRemovePhoto.addEventListener("click", () => {
        document.getElementById("student-photo-preview").src = "";
        document.getElementById("student-photo-preview").classList.add("hidden");
        document.getElementById("student-photo-placeholder").classList.remove("hidden");
        document.getElementById("student-photo-base64").value = "";
      });
    }

    // Busca de alunos em tempo real
    const studentSearchInput = document.getElementById("search-students");
    if (studentSearchInput) {
      studentSearchInput.addEventListener("input", () => this.renderStudentsTable());
    }

    const filterLevelSelect = document.getElementById("filter-student-level");
    if (filterLevelSelect) {
      filterLevelSelect.addEventListener("change", () => this.renderStudentsTable());
    }

    // Seletor do Diário de Classe: Nível -> Módulo -> Disciplina
    const diaryLevel = document.getElementById("diary-level");
    const diaryModule = document.getElementById("diary-module");
    const diarySubject = document.getElementById("diary-subject");

    if (diaryLevel && diaryModule && diarySubject) {
      diaryLevel.addEventListener("change", (e) => {
        this.currentLevel = e.target.value;
        this.updateDiaryModuleOptions();
      });

      diaryModule.addEventListener("change", (e) => {
        this.currentModule = e.target.value;
        this.updateDiarySubjectOptions();
      });

      diarySubject.addEventListener("change", (e) => {
        this.currentSubjectId = e.target.value;
        this.renderDiaryGradebook();
      });
    }

    // Salvar Diário de Classe
    const btnSaveDiary = document.getElementById("btn-save-diary");
    if (btnSaveDiary) {
      btnSaveDiary.addEventListener("click", () => this.handleSaveDiary());
    }

    const btnMarkAllPresent = document.getElementById("btn-mark-all-present");
    if (btnMarkAllPresent) {
      btnMarkAllPresent.addEventListener("click", () => this.markAllPresentInDiary());
    }

    // Editor de Certificados: Sliders e Configurações
    this.setupCertificateEditorListeners();

    // Backup e Restauração
    const btnExportBackup = document.getElementById("btn-export-backup");
    if (btnExportBackup) {
      btnExportBackup.addEventListener("click", () => this.handleExportBackup());
    }

    const inputImportBackup = document.getElementById("input-import-backup");
    if (inputImportBackup) {
      inputImportBackup.addEventListener("change", (e) => this.handleImportBackup(e));
    }

    const btnResetDemo = document.getElementById("btn-reset-demo");
    if (btnResetDemo) {
      btnResetDemo.addEventListener("click", () => this.handleResetDemo());
    }
  }

  // --- Navegação de Abas ---
  switchTab(tabId) {
    this.currentTab = tabId;

    // Atualiza botões do menu lateral
    document.querySelectorAll("[data-nav-tab]").forEach(btn => {
      const active = btn.getAttribute("data-nav-tab") === tabId;
      if (active) {
        btn.classList.add("bg-amber-500/10", "text-amber-400", "font-bold", "border-r-4", "border-amber-400");
        btn.classList.remove("text-slate-300", "hover:bg-slate-800");
      } else {
        btn.classList.remove("bg-amber-500/10", "text-amber-400", "font-bold", "border-r-4", "border-amber-400");
        btn.classList.add("text-slate-300", "hover:bg-slate-800");
      }
    });

    // Oculta todas as seções e mostra a ativa
    document.querySelectorAll(".tab-content").forEach(el => el.classList.add("hidden"));
    const activeSection = document.getElementById(`tab-${tabId}`);
    if (activeSection) {
      activeSection.classList.remove("hidden");
      activeSection.classList.add("fade-in");
    }

    // Dispara a renderização correspondente
    switch (tabId) {
      case "dashboard":
        this.renderDashboard();
        break;
      case "students":
        this.renderStudentsTable();
        break;
      case "grades":
        this.updateDiaryModuleOptions();
        break;
      case "curriculum":
        this.renderCurriculumView();
        break;
      case "cards":
        this.renderCardsView();
        break;
      case "certificates":
        this.renderCertificatesView();
        break;
      case "settings":
        this.renderSettingsView();
        break;
    }
  }

  showToast(message, type = "success") {
    const toast = document.getElementById("app-toast");
    const toastMsg = document.getElementById("toast-message");
    if (!toast || !toastMsg) return;

    toastMsg.textContent = message;
    toast.className = `fixed bottom-5 right-5 z-50 flex items-center gap-3 px-5 py-3 rounded-xl shadow-2xl text-white text-sm font-medium transition-all duration-300 ${
      type === "error" ? "bg-red-600" : "bg-emerald-700 border border-emerald-500"
    }`;
    toast.classList.remove("hidden", "translate-y-12", "opacity-0");

    setTimeout(() => {
      toast.classList.add("translate-y-12", "opacity-0");
      setTimeout(() => toast.classList.add("hidden"), 300);
    }, 3500);
  }

  // --- Renderização do Dashboard ---
  async renderDashboard() {
    const students = await academicDB.getAllStudents();
    const expertStudents = students.filter(s => s.level === "expert");
    const masterStudents = students.filter(s => s.level === "master");

    let eligibleMasterCount = 0;
    for (const st of expertStudents) {
      const prog = await academicDB.calculateStudentProgress(st.id, "expert", this.academicConfig);
      if (prog && prog.isAllCompleted) {
        eligibleMasterCount++;
      }
    }

    document.getElementById("dash-total-students").textContent = students.length;
    document.getElementById("dash-expert-students").textContent = expertStudents.length;
    document.getElementById("dash-master-students").textContent = masterStudents.length;
    document.getElementById("dash-eligible-master").textContent = eligibleMasterCount;

    // Alunos recentes
    const recentContainer = document.getElementById("dash-recent-students");
    if (recentContainer) {
      if (students.length === 0) {
        recentContainer.innerHTML = `<div class="p-4 text-center text-slate-400 text-sm">Nenhum aluno cadastrado no momento.</div>`;
      } else {
        const sorted = [...students].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
        recentContainer.innerHTML = sorted.map(st => `
          <div class="flex items-center justify-between p-3.5 bg-slate-50 hover:bg-slate-100 rounded-xl transition border border-slate-200">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-full overflow-hidden bg-slate-200 flex-shrink-0 border border-slate-300 flex items-center justify-center font-bold text-slate-700">
                ${st.photo ? `<img src="${st.photo}" class="w-full h-full object-cover" />` : st.name.substr(0, 2).toUpperCase()}
              </div>
              <div>
                <div class="font-bold text-sm text-slate-900">${st.name}</div>
                <div class="text-xs text-slate-500 font-mono">${st.enrollment} • ${st.level === "master" ? "Nível Master" : "Nível Expert"}</div>
              </div>
            </div>
            <button class="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 hover:border-amber-500 rounded-lg text-slate-700 transition"
                    onclick="app.viewStudentTranscript('${st.id}')">
              Ver Histórico
            </button>
          </div>
        `).join("");
      }
    }
  }

  // --- Renderização da Tabela de Alunos ---
  async renderStudentsTable() {
    const students = await academicDB.getAllStudents();
    const searchVal = (document.getElementById("search-students")?.value || "").toLowerCase().trim();
    const levelVal = document.getElementById("filter-student-level")?.value || "all";

    const filtered = students.filter(st => {
      const matchSearch = !searchVal || 
        st.name.toLowerCase().includes(searchVal) ||
        st.enrollment.toLowerCase().includes(searchVal) ||
        (st.cpf && st.cpf.includes(searchVal));
      const matchLevel = levelVal === "all" || st.level === levelVal;
      return matchSearch && matchLevel;
    });

    const tbody = document.getElementById("students-table-body");
    if (!tbody) return;

    if (filtered.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" class="py-8 text-center text-slate-400">Nenhum aluno encontrado com os filtros selecionados.</td></tr>`;
      return;
    }

    const rows = [];
    for (const st of filtered) {
      const isMaster = st.level === "master";
      const levelBadge = isMaster 
        ? `<span class="px-2.5 py-1 text-xs font-bold rounded-full bg-amber-100 text-amber-900 border border-amber-300">MASTER</span>`
        : `<span class="px-2.5 py-1 text-xs font-bold rounded-full bg-blue-100 text-blue-900 border border-blue-300">EXPERT</span>`;

      // Analisa progresso acadêmico
      const progress = await academicDB.calculateStudentProgress(st.id, st.level, this.academicConfig);
      const isCompleted = progress && progress.isAllCompleted;

      let statusBadge = `<span class="px-2 py-0.5 text-xs font-semibold rounded bg-slate-100 text-slate-700">Cursando</span>`;
      if (isCompleted) {
        statusBadge = `<span class="px-2 py-0.5 text-xs font-bold rounded bg-emerald-100 text-emerald-800 border border-emerald-300">Concluído</span>`;
      }

      const photoThumb = st.photo 
        ? `<img src="${st.photo}" class="w-10 h-10 object-cover rounded-full border border-amber-400" />`
        : `<div class="w-10 h-10 rounded-full bg-slate-800 text-amber-300 flex items-center justify-center font-bold text-xs border border-amber-500">${st.name.substr(0, 2).toUpperCase()}</div>`;

      rows.push(`
        <tr class="border-b border-slate-200 hover:bg-slate-50 transition text-sm">
          <td class="py-3 px-4">
            <div class="flex items-center gap-3">
              ${photoThumb}
              <div>
                <div class="font-bold text-slate-900">${st.name}</div>
                <div class="text-xs text-slate-500">${st.email || "Sem e-mail"} • ${st.phone || "Sem tel."}</div>
              </div>
            </div>
          </td>
          <td class="py-3 px-4 font-mono font-semibold text-slate-700">${st.enrollment}</td>
          <td class="py-3 px-4">${levelBadge}</td>
          <td class="py-3 px-4 capitalize text-slate-600">${st.currentModule ? st.currentModule.replace("modulo", "Módulo ") : "Módulo I"}</td>
          <td class="py-3 px-4">${statusBadge}</td>
          <td class="py-3 px-4">
            <div class="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
              <div class="bg-amber-500 h-2 rounded-full" style="width: ${progress ? Math.round((progress.completedSubjects / Math.max(1, progress.totalSubjectsInLevel)) * 100) : 0}%"></div>
            </div>
            <span class="text-[10px] text-slate-500">${progress ? progress.completedSubjects : 0} de ${progress ? progress.totalSubjectsInLevel : 0} disciplinas</span>
          </td>
          <td class="py-3 px-4 text-right">
            <div class="flex items-center justify-end gap-1.5">
              <button title="Histórico / Boletim" class="p-1.5 text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded" onclick="app.viewStudentTranscript('${st.id}')">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
              </button>
              <button title="Carteirinha" class="p-1.5 text-slate-600 hover:text-amber-700 hover:bg-amber-50 rounded" onclick="app.viewStudentCard('${st.id}')">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2"/></svg>
              </button>
              <button title="Certificado" class="p-1.5 text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded" onclick="app.viewStudentCertificate('${st.id}', '${st.level}')">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"/></svg>
              </button>
              <button title="Editar" class="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded" onclick="app.openStudentModal('${st.id}')">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg>
              </button>
              <button title="Excluir" class="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded" onclick="app.confirmDeleteStudent('${st.id}', '${st.name}')">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
              </button>
            </div>
          </td>
        </tr>
      `);
    }

    tbody.innerHTML = rows.join("");
  }

  // --- Modal de Aluno (Novo / Editar) ---
  async openStudentModal(studentId = null) {
    const modal = document.getElementById("modal-student");
    const form = document.getElementById("form-student");
    if (!modal || !form) return;

    form.reset();
    document.getElementById("student-warning-master").classList.add("hidden");

    if (studentId) {
      this.activeModalStudent = await academicDB.getStudentById(studentId);
      document.getElementById("modal-student-title").textContent = "Editar Cadastro do Aluno";
      document.getElementById("student-id").value = this.activeModalStudent.id;
      document.getElementById("student-name").value = this.activeModalStudent.name;
      document.getElementById("student-enrollment").value = this.activeModalStudent.enrollment;
      document.getElementById("student-cpf").value = this.activeModalStudent.cpf || "";
      document.getElementById("student-rg").value = this.activeModalStudent.rg || "";
      document.getElementById("student-phone").value = this.activeModalStudent.phone || "";
      document.getElementById("student-email").value = this.activeModalStudent.email || "";
      document.getElementById("student-birthdate").value = this.activeModalStudent.birthDate || "";
      document.getElementById("student-address").value = this.activeModalStudent.address || "";
      document.getElementById("student-level").value = this.activeModalStudent.level;
      document.getElementById("student-entry-module").value = this.activeModalStudent.entryModule || "modulo1";
      document.getElementById("student-current-module").value = this.activeModalStudent.currentModule || "modulo1";

      if (this.activeModalStudent.photo) {
        document.getElementById("student-photo-preview").src = this.activeModalStudent.photo;
        document.getElementById("student-photo-preview").classList.remove("hidden");
        document.getElementById("student-photo-placeholder").classList.add("hidden");
        document.getElementById("student-photo-base64").value = this.activeModalStudent.photo;
      } else {
        document.getElementById("student-photo-preview").classList.add("hidden");
        document.getElementById("student-photo-placeholder").classList.remove("hidden");
        document.getElementById("student-photo-base64").value = "";
      }
    } else {
      this.activeModalStudent = null;
      document.getElementById("modal-student-title").textContent = "Novo Aluno - Cadastro";
      document.getElementById("student-id").value = "";
      const defaultEnrollment = await academicDB.generateEnrollment("expert");
      document.getElementById("student-enrollment").value = defaultEnrollment;
      document.getElementById("student-photo-preview").classList.add("hidden");
      document.getElementById("student-photo-placeholder").classList.remove("hidden");
      document.getElementById("student-photo-base64").value = "";
    }

    modal.classList.remove("hidden");
  }

  closeStudentModal() {
    const modal = document.getElementById("modal-student");
    if (modal) modal.classList.add("hidden");
    this.activeModalStudent = null;
  }

  async handleStudentLevelChange(level) {
    const warningBox = document.getElementById("student-warning-master");
    if (!warningBox) return;

    if (level === "master") {
      // Se estamos editando um aluno, verifica se ele foi aprovado no Expert
      if (this.activeModalStudent) {
        const expertProgress = await academicDB.calculateStudentProgress(this.activeModalStudent.id, "expert", this.academicConfig);
        if (!expertProgress || !expertProgress.isAllCompleted) {
          warningBox.classList.remove("hidden");
          warningBox.innerHTML = `
            <div class="text-xs text-amber-800 bg-amber-50 p-3 rounded-lg border border-amber-300">
              <strong>Atenção Estatutária:</strong> O aluno não possui aprovação integral em todos os 4 módulos do Nível Expert. A matrícula no Master requer aprovação prévia no Expert. Prossiga somente com autorização da coordenação.
            </div>
          `;
        } else {
          warningBox.classList.add("hidden");
        }
      } else {
        warningBox.classList.remove("hidden");
        warningBox.innerHTML = `
          <div class="text-xs text-amber-800 bg-amber-50 p-3 rounded-lg border border-amber-300">
            <strong>Regra Acadêmica:</strong> Novos alunos regulares ingressam no <strong>Nível Expert</strong> (Módulo I ou III rotativo). Para ingressar direto no Master, o aluno deve ter cursado o Expert previamente.
          </div>
        `;
      }
    } else {
      warningBox.classList.add("hidden");
    }

    // Atualiza sugestão de matrícula
    const newEnrollment = await academicDB.generateEnrollment(level);
    document.getElementById("student-enrollment").value = newEnrollment;
  }

  handlePhotoUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target.result;
      document.getElementById("student-photo-preview").src = base64;
      document.getElementById("student-photo-preview").classList.remove("hidden");
      document.getElementById("student-photo-placeholder").classList.add("hidden");
      document.getElementById("student-photo-base64").value = base64;
    };
    reader.readAsDataURL(file);
  }

  async handleSaveStudent(event) {
    event.preventDefault();

    const studentData = {
      id: document.getElementById("student-id").value || undefined,
      name: document.getElementById("student-name").value.trim(),
      enrollment: document.getElementById("student-enrollment").value.trim(),
      cpf: document.getElementById("student-cpf").value.trim(),
      rg: document.getElementById("student-rg").value.trim(),
      phone: document.getElementById("student-phone").value.trim(),
      email: document.getElementById("student-email").value.trim(),
      birthDate: document.getElementById("student-birthdate").value,
      address: document.getElementById("student-address").value.trim(),
      level: document.getElementById("student-level").value,
      entryModule: document.getElementById("student-entry-module").value,
      currentModule: document.getElementById("student-current-module").value,
      photo: document.getElementById("student-photo-base64").value || null,
      status: "ativo"
    };

    if (!studentData.name || !studentData.enrollment) {
      alert("Por favor, preencha o Nome e o Número de Matrícula.");
      return;
    }

    await academicDB.saveStudent(studentData);
    this.closeStudentModal();
    this.renderStudentsTable();
    this.showToast("Aluno salvo com sucesso!");
  }

  async confirmDeleteStudent(id, name) {
    if (confirm(`Tem certeza de que deseja excluir o cadastro de "${name}" e todos os seus registros de notas e presenças? Esta ação não pode ser desfeita.`)) {
      await academicDB.deleteStudent(id);
      this.renderStudentsTable();
      this.showToast("Cadastro excluído.", "error");
    }
  }

  // --- Diário de Classe: Presença e Notas dos Exercícios/Provas ---
  updateDiaryModuleOptions() {
    const levelId = this.currentLevel;
    const levelData = CURRICULUM_DATA.levels[levelId];
    const moduleSelect = document.getElementById("diary-module");
    if (!levelData || !moduleSelect) return;

    moduleSelect.innerHTML = Object.keys(levelData.modules).map(modKey => {
      const mod = levelData.modules[modKey];
      return `<option value="${mod.id}">${mod.name} ${mod.canEntry ? '(Entrada de Alunos Permitida)' : ''}</option>`;
    }).join("");

    this.currentModule = moduleSelect.value;
    this.updateDiarySubjectOptions();
  }

  updateDiarySubjectOptions() {
    const levelId = this.currentLevel;
    const moduleId = this.currentModule;
    const levelData = CURRICULUM_DATA.levels[levelId];
    const subjectSelect = document.getElementById("diary-subject");
    if (!levelData || !subjectSelect) return;

    const mod = levelData.modules[moduleId];
    if (!mod) return;

    subjectSelect.innerHTML = mod.subjects.map(subj => {
      return `<option value="${subj.id}">${subj.name} (${subj.totalLessons} Aulas - 5 Questões/aula)</option>`;
    }).join("");

    this.currentSubjectId = subjectSelect.value;
    this.renderDiaryGradebook();
  }

  async renderDiaryGradebook() {
    const levelId = this.currentLevel;
    const moduleId = this.currentModule;
    const subjectId = this.currentSubjectId;

    const subject = getSubjectById(levelId, moduleId, subjectId);
    if (!subject) return;

    // Atualiza cabeçalho com ementa da matéria
    document.getElementById("diary-subject-title").textContent = subject.name;
    document.getElementById("diary-subject-desc").textContent = subject.description;
    document.getElementById("diary-lessons-count").textContent = `${subject.totalLessons} Aulas programadas`;

    // Busca todos os alunos cadastrados no nível ou módulo
    const allStudents = await academicDB.getAllStudents();
    const students = allStudents.filter(s => s.level === levelId);

    const tbody = document.getElementById("diary-table-body");
    const thead = document.getElementById("diary-table-head");
    if (!tbody || !thead) return;

    const totalLessons = subject.totalLessons || 4;

    // Constrói cabeçalho dinâmico com as colunas de aulas e exercícios
    let lessonHeaders = "";
    for (let i = 1; i <= totalLessons; i++) {
      lessonHeaders += `
        <th class="py-2 px-1 text-center border-l border-slate-700">
          <div>Aula ${i}</div>
          <div class="text-[9px] font-normal text-slate-300">Presença | Exer. (5Q)</div>
        </th>
      `;
    }

    thead.innerHTML = `
      <tr class="bg-slate-900 text-white text-[11px] uppercase tracking-wider">
        <th class="py-2.5 px-3 text-left w-56">Aluno / Matrícula</th>
        ${lessonHeaders}
        <th class="py-2.5 px-2 text-center border-l border-slate-700 w-20">Freq. %</th>
        <th class="py-2.5 px-2 text-center border-l border-slate-700 w-24">Prova Módulo</th>
        <th class="py-2.5 px-2 text-center border-l border-slate-700 w-24">Média Final</th>
        <th class="py-2.5 px-2 text-center border-l border-slate-700 w-28">Situação</th>
      </tr>
    `;

    if (students.length === 0) {
      tbody.innerHTML = `<tr><td colspan="${totalLessons + 5}" class="py-8 text-center text-slate-400">Nenhum aluno matriculado neste nível (${levelId.toUpperCase()}).</td></tr>`;
      return;
    }

    const rows = [];
    for (const st of students) {
      const gradeRecord = await academicDB.getGrade(st.id, levelId, moduleId, subjectId);
      const attendance = gradeRecord && Array.isArray(gradeRecord.attendance) ? gradeRecord.attendance : Array(totalLessons).fill(null);
      const exercises = gradeRecord && Array.isArray(gradeRecord.exercises) ? gradeRecord.exercises : Array(totalLessons).fill("");
      const examGrade = gradeRecord && gradeRecord.examGrade !== undefined ? gradeRecord.examGrade : "";

      let lessonCols = "";
      let presentCount = 0;
      let exSum = 0;
      let exCount = 0;

      for (let i = 0; i < totalLessons; i++) {
        const attVal = attendance[i];
        if (attVal === true || attVal === "P") presentCount++;

        let attBtnClass = "bg-slate-100 text-slate-400 border border-slate-300";
        let attText = "-";
        if (attVal === true || attVal === "P") {
          attBtnClass = "present";
          attText = "P";
        } else if (attVal === false || attVal === "F") {
          attBtnClass = "absent";
          attText = "F";
        } else if (attVal === "J") {
          attBtnClass = "justified";
          attText = "J";
        }

        const exVal = exercises[i] !== undefined && exercises[i] !== null ? exercises[i] : "";
        if (exVal !== "") {
          exSum += Number(exVal);
          exCount++;
        }

        lessonCols += `
          <td class="py-2 px-1 border-l border-slate-200 text-center">
            <div class="flex items-center justify-center gap-1.5">
              <button type="button" 
                      class="att-btn ${attBtnClass}" 
                      title="Clique para alternar: P (Presente) -> F (Falta) -> J (Justificada)"
                      data-student-id="${st.id}" 
                      data-lesson-idx="${i}" 
                      onclick="app.toggleAttendance(this)">
                ${attText}
              </button>
              <input type="number" 
                     min="0" max="10" step="0.5" 
                     placeholder="0-10" 
                     class="w-12 h-7 text-xs text-center border border-slate-300 rounded font-mono font-medium focus:border-amber-500 focus:outline-none ex-input"
                     data-student-id="${st.id}" 
                     data-lesson-idx="${i}" 
                     value="${exVal}" 
                     oninput="app.recalculateDiaryRow('${st.id}')" />
            </div>
          </td>
        `;
      }

      // Cálculo em tempo real dos valores da linha
      const attendancePct = totalLessons > 0 ? Math.round((presentCount / totalLessons) * 100) : 100;
      const exAverage = exCount > 0 ? (exSum / exCount) : 0;
      
      let finalGrade = 0;
      if (examGrade !== "") {
        finalGrade = (exAverage * this.academicConfig.exerciseWeight) + (Number(examGrade) * this.academicConfig.examWeight);
      } else if (exCount > 0) {
        finalGrade = exAverage;
      }
      finalGrade = Math.round(finalGrade * 10) / 10;

      let statusBadge = `<span class="px-2 py-0.5 text-[10px] font-semibold rounded bg-slate-100 text-slate-600">Em curso</span>`;
      if (examGrade !== "") {
        if (attendancePct < this.academicConfig.minAttendancePercent) {
          statusBadge = `<span class="px-2 py-0.5 text-[10px] font-bold rounded bg-red-100 text-red-800 border border-red-300">Reprov. Falta</span>`;
        } else if (finalGrade >= this.academicConfig.minPassingGrade) {
          statusBadge = `<span class="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-100 text-emerald-800 border border-emerald-300">Aprovado</span>`;
        } else {
          statusBadge = `<span class="px-2 py-0.5 text-[10px] font-bold rounded bg-red-100 text-red-800 border border-red-300">Reprov. Nota</span>`;
        }
      }

      rows.push(`
        <tr class="border-b border-slate-200 hover:bg-slate-50 transition" id="diary-row-${st.id}">
          <td class="py-2.5 px-3">
            <div class="font-bold text-slate-900 text-xs truncate max-w-[200px]">${st.name}</div>
            <div class="text-[10px] font-mono text-slate-500">${st.enrollment}</div>
          </td>
          ${lessonCols}
          <td class="py-2 px-2 border-l border-slate-200 text-center font-bold text-xs" id="diary-att-pct-${st.id}">
            <span class="${attendancePct < this.academicConfig.minAttendancePercent ? 'text-red-600' : 'text-emerald-700'}">${attendancePct}%</span>
          </td>
          <td class="py-2 px-2 border-l border-slate-200 text-center">
            <input type="number" 
                   min="0" max="10" step="0.5" 
                   placeholder="Nota" 
                   class="w-14 h-7 text-xs text-center border border-slate-300 rounded font-mono font-bold text-blue-900 focus:border-amber-500 focus:outline-none exam-input"
                   data-student-id="${st.id}" 
                   value="${examGrade}" 
                   oninput="app.recalculateDiaryRow('${st.id}')" />
          </td>
          <td class="py-2 px-2 border-l border-slate-200 text-center font-bold text-sm text-slate-900" id="diary-final-${st.id}">
            ${finalGrade.toFixed(1)}
          </td>
          <td class="py-2 px-2 border-l border-slate-200 text-center" id="diary-status-${st.id}">
            ${statusBadge}
          </td>
        </tr>
      `);
    }

    tbody.innerHTML = rows.join("");
  }

  toggleAttendance(button) {
    const currentText = button.textContent.trim();
    if (currentText === "P") {
      button.textContent = "F";
      button.className = "att-btn absent";
    } else if (currentText === "F") {
      button.textContent = "J";
      button.className = "att-btn justified";
    } else {
      button.textContent = "P";
      button.className = "att-btn present";
    }
    const studentId = button.getAttribute("data-student-id");
    this.recalculateDiaryRow(studentId);
  }

  markAllPresentInDiary() {
    document.querySelectorAll(".att-btn").forEach(btn => {
      btn.textContent = "P";
      btn.className = "att-btn present";
    });
    // Recalcula todas as linhas
    document.querySelectorAll("[id^='diary-row-']").forEach(row => {
      const studentId = row.id.replace("diary-row-", "");
      this.recalculateDiaryRow(studentId);
    });
    this.showToast("Todos os alunos marcados como presentes.");
  }

  recalculateDiaryRow(studentId) {
    const row = document.getElementById(`diary-row-${studentId}`);
    if (!row) return;

    const attButtons = row.querySelectorAll(".att-btn");
    let presentCount = 0;
    let totalLessons = attButtons.length;

    attButtons.forEach(btn => {
      const t = btn.textContent.trim();
      if (t === "P") presentCount++;
    });

    const exInputs = row.querySelectorAll(".ex-input");
    let exSum = 0;
    let exCount = 0;
    exInputs.forEach(inp => {
      const v = inp.value.trim();
      if (v !== "") {
        exSum += Number(v);
        exCount++;
      }
    });

    const examInp = row.querySelector(".exam-input");
    const examVal = examInp ? examInp.value.trim() : "";

    const attPct = totalLessons > 0 ? Math.round((presentCount / totalLessons) * 100) : 100;
    const exAverage = exCount > 0 ? (exSum / exCount) : 0;

    let finalGrade = 0;
    if (examVal !== "") {
      finalGrade = (exAverage * this.academicConfig.exerciseWeight) + (Number(examVal) * this.academicConfig.examWeight);
    } else if (exCount > 0) {
      finalGrade = exAverage;
    }
    finalGrade = Math.round(finalGrade * 10) / 10;

    // Atualiza células na tela
    const pctCell = document.getElementById(`diary-att-pct-${studentId}`);
    if (pctCell) {
      pctCell.innerHTML = `<span class="${attPct < this.academicConfig.minAttendancePercent ? 'text-red-600' : 'text-emerald-700'}">${attPct}%</span>`;
    }

    const finalCell = document.getElementById(`diary-final-${studentId}`);
    if (finalCell) {
      finalCell.textContent = finalGrade.toFixed(1);
    }

    const statusCell = document.getElementById(`diary-status-${studentId}`);
    if (statusCell) {
      if (examVal !== "") {
        if (attPct < this.academicConfig.minAttendancePercent) {
          statusCell.innerHTML = `<span class="px-2 py-0.5 text-[10px] font-bold rounded bg-red-100 text-red-800 border border-red-300">Reprov. Falta</span>`;
        } else if (finalGrade >= this.academicConfig.minPassingGrade) {
          statusCell.innerHTML = `<span class="px-2 py-0.5 text-[10px] font-bold rounded bg-emerald-100 text-emerald-800 border border-emerald-300">Aprovado</span>`;
        } else {
          statusCell.innerHTML = `<span class="px-2 py-0.5 text-[10px] font-bold rounded bg-red-100 text-red-800 border border-red-300">Reprov. Nota</span>`;
        }
      } else {
        statusCell.innerHTML = `<span class="px-2 py-0.5 text-[10px] font-semibold rounded bg-slate-100 text-slate-600">Em curso</span>`;
      }
    }
  }

  async handleSaveDiary() {
    const levelId = this.currentLevel;
    const moduleId = this.currentModule;
    const subjectId = this.currentSubjectId;

    const rows = document.querySelectorAll("[id^='diary-row-']");
    const records = [];

    rows.forEach(row => {
      const studentId = row.id.replace("diary-row-", "");
      const attButtons = row.querySelectorAll(".att-btn");
      const attendance = [];
      attButtons.forEach(btn => {
        const val = btn.textContent.trim();
        attendance.push(val === "P" ? true : val === "F" ? false : val === "J" ? "J" : null);
      });

      const exInputs = row.querySelectorAll(".ex-input");
      const exercises = [];
      exInputs.forEach(inp => {
        const v = inp.value.trim();
        exercises.push(v === "" ? null : Number(v));
      });

      const examInp = row.querySelector(".exam-input");
      const examGrade = examInp && examInp.value.trim() !== "" ? Number(examInp.value.trim()) : null;

      records.push({
        studentId,
        levelId,
        moduleId,
        subjectId,
        attendance,
        exercises,
        examGrade
      });
    });

    await academicDB.saveGradesBatch(records);
    this.showToast("Notas e frequências salvas com sucesso!");
  }

  // --- Grade Curricular e Ementas ---
  renderCurriculumView() {
    const container = document.getElementById("curriculum-container");
    if (!container) return;

    let html = "";
    ["expert", "master"].forEach(levelKey => {
      const level = CURRICULUM_DATA.levels[levelKey];
      const isMaster = levelKey === "master";

      let modulesHTML = "";
      Object.keys(level.modules).forEach(modKey => {
        const mod = level.modules[modKey];
        const canEntryBadge = mod.canEntry 
          ? `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 ml-2">Módulo Rotativo com Ingresso de Alunos</span>`
          : "";

        const subjectsHTML = mod.subjects.map(s => `
          <div class="p-4 bg-white rounded-xl border border-slate-200 shadow-sm space-y-2">
            <div class="flex items-center justify-between">
              <h4 class="font-bold text-sm text-slate-900 font-serif">${s.name}</h4>
              <span class="text-xs px-2 py-0.5 bg-slate-100 text-slate-600 rounded font-medium">${s.totalLessons} Aulas (${s.questionsPerLesson} Questões/aula)</span>
            </div>
            <p class="text-xs text-slate-600 leading-relaxed text-justify">${s.description}</p>
          </div>
        `).join("");

        modulesHTML += `
          <div class="border border-slate-200 rounded-2xl p-5 bg-slate-50/60 mb-4">
            <div class="flex items-center justify-between mb-3 border-b border-slate-200 pb-2">
              <div class="flex items-center">
                <span class="text-base font-bold text-slate-800 font-serif uppercase">${mod.name}</span>
                ${canEntryBadge}
              </div>
              <span class="text-xs text-slate-500 font-medium">${mod.subjects.length} Disciplinas</span>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              ${subjectsHTML}
            </div>
          </div>
        `;
      });

      html += `
        <div class="mb-10">
          <div class="flex items-center gap-3 mb-4">
            <div class="w-8 h-8 rounded-lg ${isMaster ? 'bg-amber-600' : 'bg-blue-800'} text-white flex items-center justify-center font-bold font-serif text-sm">
              ${isMaster ? 'M' : 'E'}
            </div>
            <div>
              <h3 class="text-xl font-bold font-serif text-slate-900 uppercase">${level.name}</h3>
              <p class="text-xs text-slate-500">${level.description}</p>
            </div>
          </div>
          ${modulesHTML}
        </div>
      `;
    });

    container.innerHTML = html;
  }

  // --- Visualizador de Carteirinhas ---
  async renderCardsView() {
    const students = await academicDB.getAllStudents();
    const select = document.getElementById("select-card-student");
    const container = document.getElementById("card-preview-area");
    if (!select || !container) return;

    select.innerHTML = students.map(st => `
      <option value="${st.id}">${st.name} (${st.enrollment} - ${st.level.toUpperCase()})</option>
    `).join("");

    if (students.length > 0) {
      this.updateCardPreview(students[0].id);
      select.onchange = (e) => this.updateCardPreview(e.target.value);
    } else {
      container.innerHTML = `<div class="p-8 text-center text-slate-400">Nenhum aluno cadastrado para gerar carteirinha.</div>`;
    }
  }

  async updateCardPreview(studentId) {
    const student = await academicDB.getStudentById(studentId);
    const container = document.getElementById("card-preview-area");
    if (!container) return;

    if (!student) {
      container.innerHTML = `<div class="p-8 text-center text-slate-400">Aluno não encontrado.</div>`;
      return;
    }

    try {
      container.innerHTML = StudentCardGenerator.renderCardHTML(student, this.institutionConfig);
    } catch (err) {
      console.error("Erro ao gerar carteirinha:", err);
      container.innerHTML = `<div class="p-6 text-center text-red-600 bg-red-50 rounded-xl border border-red-200">Não foi possível gerar a carteirinha: ${err.message}</div>`;
    }
  }

  viewStudentCard(studentId) {
    this.switchTab("cards");
    const select = document.getElementById("select-card-student");
    if (select) {
      select.value = studentId;
      this.updateCardPreview(studentId);
    }
  }

  async printStudentCard() {
    const select = document.getElementById("select-card-student");
    const studentId = select ? select.value : null;
    if (!studentId) {
      alert("Por favor, selecione um aluno para imprimir a carteirinha.");
      return;
    }

    const student = await academicDB.getStudentById(studentId);
    if (!student) return;

    const printHost = document.getElementById("print-card-host");
    if (!printHost) return;

    printHost.innerHTML = StudentCardGenerator.renderCardHTML(student, this.institutionConfig);

    const originalClasses = document.body.className;
    document.body.classList.add("printing-cards");

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      document.body.className = originalClasses;
      printHost.innerHTML = "";
      window.removeEventListener("afterprint", cleanup);
    };

    window.addEventListener("afterprint", cleanup);
    window.print();
    setTimeout(cleanup, 1200);
  }


  // --- Visualizador e Editor de Certificados ---
  async renderCertificatesView() {
    const students = await academicDB.getAllStudents();
    const select = document.getElementById("select-cert-student");
    const levelSelect = document.getElementById("select-cert-level");
    if (!select || !levelSelect) return;

    select.innerHTML = students.map(st => `
      <option value="${st.id}">${st.name} (${st.enrollment})</option>
    `).join("");

    if (students.length > 0) {
      if (!this.selectedCertStudentId) this.selectedCertStudentId = students[0].id;
      select.value = this.selectedCertStudentId;
      levelSelect.value = this.selectedCertLevel;

      select.onchange = (e) => {
        this.selectedCertStudentId = e.target.value;
        this.updateCertificatePreview();
      };

      levelSelect.onchange = (e) => {
        this.selectedCertLevel = e.target.value;
        this.updateCertificatePreview();
      };

      this.updateCertificatePreview();
    }
  }

  setupCertificateEditorListeners() {
    // Sliders de Posição de Assinatura
    const sliderY = document.getElementById("cert-sig-pos-y");
    if (sliderY) {
      sliderY.value = this.certificateConfig.signaturePosY || 78;
      sliderY.oninput = (e) => {
        this.certificateConfig.signaturePosY = Number(e.target.value);
        document.getElementById("cert-sig-pos-y-val").textContent = e.target.value + "%";
        this.updateCertificatePreview();
      };
    }

    const sliderSpacing = document.getElementById("cert-sig-spacing");
    if (sliderSpacing) {
      sliderSpacing.value = this.certificateConfig.signatureSpacing || 60;
      sliderSpacing.oninput = (e) => {
        this.certificateConfig.signatureSpacing = Number(e.target.value);
        document.getElementById("cert-sig-spacing-val").textContent = e.target.value + "px";
        this.updateCertificatePreview();
      };
    }

    // Seletor de Fontes
    const fontTitle = document.getElementById("cert-font-title");
    if (fontTitle) {
      fontTitle.value = this.certificateConfig.fontTitle || "Cinzel";
      fontTitle.onchange = (e) => {
        this.certificateConfig.fontTitle = e.target.value;
        this.updateCertificatePreview();
      };
    }

    const fontStudent = document.getElementById("cert-font-student");
    if (fontStudent) {
      fontStudent.value = this.certificateConfig.fontStudentName || "Playfair Display";
      fontStudent.onchange = (e) => {
        this.certificateConfig.fontStudentName = e.target.value;
        this.updateCertificatePreview();
      };
    }

    // Checkboxes de Assinantes
    ["showDirector", "showCoordinator", "showPastor"].forEach(key => {
      const chk = document.getElementById(`cert-chk-${key}`);
      if (chk) {
        chk.checked = this.certificateConfig[key] !== false;
        chk.onchange = (e) => {
          this.certificateConfig[key] = e.target.checked;
          this.updateCertificatePreview();
        };
      }
    });

    // Upload de Imagem de Fundo para o Certificado
    const bgInput = document.getElementById("cert-bg-input");
    if (bgInput) {
      bgInput.onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async (ev) => {
          this.certificateConfig.backgroundImage = ev.target.result;
          await this.certificateManager.saveConfig(this.certificateConfig);
          this.updateCertificatePreview();
          this.showToast("Imagem de fundo do certificado atualizada!");
        };
        reader.readAsDataURL(file);
      };
    }

    const btnRemoveBg = document.getElementById("btn-remove-cert-bg");
    if (btnRemoveBg) {
      btnRemoveBg.onclick = async () => {
        this.certificateConfig.backgroundImage = null;
        await this.certificateManager.saveConfig(this.certificateConfig);
        this.updateCertificatePreview();
        this.showToast("Moldura padrão clássica restaurada.");
      };
    }

    // Alternador Frente / Verso
    const btnToggleFront = document.getElementById("btn-cert-view-front");
    const btnToggleBack = document.getElementById("btn-cert-view-back");

    if (btnToggleFront && btnToggleBack) {
      btnToggleFront.onclick = () => {
        this.certViewMode = "front";
        btnToggleFront.classList.add("bg-amber-500", "text-slate-900", "font-bold");
        btnToggleFront.classList.remove("bg-white", "text-slate-700");
        btnToggleBack.classList.add("bg-white", "text-slate-700");
        btnToggleBack.classList.remove("bg-amber-500", "text-slate-900", "font-bold");
        this.updateCertificatePreview();
      };

      btnToggleBack.onclick = () => {
        this.certViewMode = "back";
        btnToggleBack.classList.add("bg-amber-500", "text-slate-900", "font-bold");
        btnToggleBack.classList.remove("bg-white", "text-slate-700");
        btnToggleFront.classList.add("bg-white", "text-slate-700");
        btnToggleFront.classList.remove("bg-amber-500", "text-slate-900", "font-bold");
        this.updateCertificatePreview();
      };
    }
  }

  async updateCertificatePreview() {
    const student = await academicDB.getStudentById(this.selectedCertStudentId);
    const container = document.getElementById("certificate-preview-box");
    if (!student || !container) return;

    const progress = await academicDB.calculateStudentProgress(student.id, this.selectedCertLevel, this.academicConfig);

    // Alerta de Conclusão / Aptidão
    const statusBox = document.getElementById("cert-student-status-badge");
    if (statusBox) {
      if (progress && progress.isAllCompleted) {
        statusBox.innerHTML = `<span class="px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">✓ Aprovado e Apto para Certificação</span>`;
      } else {
        statusBox.innerHTML = `<span class="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">⚠ Em Andamento (${progress ? progress.completedSubjects : 0}/${progress ? progress.totalSubjectsInLevel : 0} disciplinas concluídas)</span>`;
      }
    }

    if (this.certViewMode === "front") {
      container.innerHTML = CertificateManager.renderCertificateFrontHTML(student, this.selectedCertLevel, this.certificateConfig, this.institutionConfig);
    } else {
      container.innerHTML = CertificateManager.renderCertificateBackHTML(student, this.selectedCertLevel, progress, this.institutionConfig);
    }
  }

  viewStudentCertificate(studentId, levelId = "expert") {
    this.selectedCertStudentId = studentId;
    this.selectedCertLevel = levelId;
    this.switchTab("certificates");
  }

  async printCertificate() {
    const student = await academicDB.getStudentById(this.selectedCertStudentId);
    if (!student) return;

    const progress = await academicDB.calculateStudentProgress(student.id, this.selectedCertLevel, this.academicConfig);

    // Prepara a área de impressão de alta qualidade (Frente na página 1 e Verso com Histórico na página 2)
    const printArea = document.getElementById("print-certificate-host");
    if (!printArea) return;

    printArea.innerHTML = `
      <div class="certificate-sheet-front">
        ${CertificateManager.renderCertificateFrontHTML(student, this.selectedCertLevel, this.certificateConfig, this.institutionConfig)}
      </div>
      <div class="certificate-sheet-back">
        ${CertificateManager.renderCertificateBackHTML(student, this.selectedCertLevel, progress, this.institutionConfig)}
      </div>
    `;

    const originalClasses = document.body.className;
    document.body.classList.add("printing-certificate");

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      document.body.className = originalClasses;
      printArea.innerHTML = "";
      window.removeEventListener("afterprint", cleanup);
    };

    window.addEventListener("afterprint", cleanup);
    window.print();
    setTimeout(cleanup, 1200);
  }


  // --- Histórico Escolar / Boletim Completo do Aluno ---
  async viewStudentTranscript(studentId) {
    const student = await academicDB.getStudentById(studentId);
    if (!student) return;

    const modal = document.getElementById("modal-transcript");
    const container = document.getElementById("transcript-content");
    if (!modal || !container) return;

    const progressExpert = await academicDB.calculateStudentProgress(student.id, "expert", this.academicConfig);
    const progressMaster = await academicDB.calculateStudentProgress(student.id, "master", this.academicConfig);

    container.innerHTML = `
      <div class="p-6 space-y-6">
        <!-- Cabeçalho do Histórico -->
        <div class="border-b-2 border-slate-800 pb-4 flex justify-between items-start">
          <div>
            <h2 class="text-xl font-bold font-serif uppercase tracking-wider text-slate-900">${this.institutionConfig.name}</h2>
            <p class="text-xs text-amber-800 font-semibold">${this.institutionConfig.subtitle}</p>
            <h3 class="text-base font-bold text-slate-800 mt-2">BOLETIM ACADÊMICO & HISTÓRICO ESCOLAR</h3>
          </div>
          <div class="text-right text-xs space-y-0.5">
            <div>Aluno: <strong>${student.name}</strong></div>
            <div>Matrícula: <strong class="font-mono text-blue-900">${student.enrollment}</strong></div>
            <div>CPF: <strong>${student.cpf || "---"}</strong></div>
            <div>Nível Atual: <strong class="uppercase">${student.level}</strong></div>
          </div>
        </div>

        <!-- Histórico Nível Expert -->
        <div>
          <div class="flex items-center justify-between mb-2">
            <h4 class="font-bold text-sm uppercase text-blue-900 font-serif">1. NÍVEL EXPERT (4 Módulos Rotativos)</h4>
            <span class="text-xs font-semibold px-2.5 py-0.5 rounded ${progressExpert.isAllCompleted ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}">
              ${progressExpert.isAllCompleted ? 'Concluído e Aprovado' : 'Em Curso'}
            </span>
          </div>
          ${this.renderTranscriptModuleTable(progressExpert)}
        </div>

        <!-- Histórico Nível Master -->
        <div class="pt-4 border-t border-slate-200">
          <div class="flex items-center justify-between mb-2">
            <h4 class="font-bold text-sm uppercase text-amber-900 font-serif">2. NÍVEL MASTER (4 Módulos Rotativos)</h4>
            <span class="text-xs font-semibold px-2.5 py-0.5 rounded ${progressMaster.isAllCompleted ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'}">
              ${progressMaster.isAllCompleted ? 'Concluído e Aprovado' : student.level === 'master' ? 'Em Curso' : 'Pré-requisito Pendente (Requer Expert)'}
            </span>
          </div>
          ${this.renderTranscriptModuleTable(progressMaster)}
        </div>
      </div>
    `;

    modal.classList.remove("hidden");
  }

  renderTranscriptModuleTable(progress) {
    if (!progress || !progress.modules) return "";

    let rows = "";
    Object.keys(progress.modules).forEach(modKey => {
      const mod = progress.modules[modKey];
      rows += `
        <tr class="bg-slate-100 font-semibold border-y border-slate-300 text-xs">
          <td colspan="6" class="py-1 px-3 uppercase text-slate-800">${mod.moduleName}</td>
        </tr>
      `;

      mod.subjects.forEach(subj => {
        rows += `
          <tr class="border-b border-slate-200 text-xs hover:bg-slate-50">
            <td class="py-1.5 px-3 font-medium text-slate-800">${subj.subjectName}</td>
            <td class="py-1.5 px-2 text-center text-slate-600">${subj.lessons} Aulas</td>
            <td class="py-1.5 px-2 text-center text-slate-700">${subj.attendancePct}%</td>
            <td class="py-1.5 px-2 text-center text-slate-700">${subj.exerciseAverage.toFixed(1)}</td>
            <td class="py-1.5 px-2 text-center text-slate-700">${subj.examGrade !== null ? subj.examGrade.toFixed(1) : "-"}</td>
            <td class="py-1.5 px-2 text-center font-bold">${subj.finalGrade.toFixed(1)}</td>
          </tr>
        `;
      });
    });

    return `
      <table class="w-full border-collapse border border-slate-300 text-left text-xs mb-3">
        <thead>
          <tr class="bg-slate-800 text-white uppercase text-[10px]">
            <th class="py-1.5 px-3">Disciplina</th>
            <th class="py-1.5 px-2 text-center">Carga</th>
            <th class="py-1.5 px-2 text-center">Freq.</th>
            <th class="py-1.5 px-2 text-center">Média Exer.</th>
            <th class="py-1.5 px-2 text-center">Prova</th>
            <th class="py-1.5 px-2 text-center">Final</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
    `;
  }

  closeTranscriptModal() {
    const modal = document.getElementById("modal-transcript");
    if (modal) modal.classList.add("hidden");
  }

  printTranscript() {
    const originalClasses = document.body.className;
    document.body.classList.add("printing-transcript");

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      document.body.className = originalClasses;
      window.removeEventListener("afterprint", cleanup);
    };

    window.addEventListener("afterprint", cleanup);
    window.print();
    setTimeout(cleanup, 1200);
  }


  // --- Configurações & Backup ---
  renderSettingsView() {
    document.getElementById("cfg-inst-name").value = this.institutionConfig.name || "";
    document.getElementById("cfg-inst-subtitle").value = this.institutionConfig.subtitle || "";
    document.getElementById("cfg-director-name").value = this.institutionConfig.directorName || "";
    document.getElementById("cfg-director-role").value = this.institutionConfig.directorRole || "";
    document.getElementById("cfg-coord-name").value = this.institutionConfig.coordinatorName || "";
    document.getElementById("cfg-coord-role").value = this.institutionConfig.coordinatorRole || "";
    document.getElementById("cfg-pastor-name").value = this.institutionConfig.pastorName || "";
    document.getElementById("cfg-pastor-role").value = this.institutionConfig.pastorRole || "";
    document.getElementById("cfg-city").value = this.institutionConfig.city || "";

    document.getElementById("cfg-min-grade").value = this.academicConfig.minPassingGrade || 7.0;
    document.getElementById("cfg-min-attendance").value = this.academicConfig.minAttendancePercent || 75;
    document.getElementById("cfg-weight-ex").value = (this.academicConfig.exerciseWeight || 0.4) * 100;
    document.getElementById("cfg-weight-exam").value = (this.academicConfig.examWeight || 0.6) * 100;
  }

  async saveSettings() {
    this.institutionConfig.name = document.getElementById("cfg-inst-name").value.trim();
    this.institutionConfig.subtitle = document.getElementById("cfg-inst-subtitle").value.trim();
    this.institutionConfig.directorName = document.getElementById("cfg-director-name").value.trim();
    this.institutionConfig.directorRole = document.getElementById("cfg-director-role").value.trim();
    this.institutionConfig.coordinatorName = document.getElementById("cfg-coord-name").value.trim();
    this.institutionConfig.coordinatorRole = document.getElementById("cfg-coord-role").value.trim();
    this.institutionConfig.pastorName = document.getElementById("cfg-pastor-name").value.trim();
    this.institutionConfig.pastorRole = document.getElementById("cfg-pastor-role").value.trim();
    this.institutionConfig.city = document.getElementById("cfg-city").value.trim();

    this.academicConfig.minPassingGrade = Number(document.getElementById("cfg-min-grade").value);
    this.academicConfig.minAttendancePercent = Number(document.getElementById("cfg-min-attendance").value);
    this.academicConfig.exerciseWeight = Number(document.getElementById("cfg-weight-ex").value) / 100;
    this.academicConfig.examWeight = Number(document.getElementById("cfg-weight-exam").value) / 100;

    await academicDB.setSetting("institutionConfig", this.institutionConfig);
    await academicDB.setSetting("academicConfig", this.academicConfig);

    this.showToast("Configurações salvas com sucesso!");
  }

  async handleExportBackup() {
    const backup = await academicDB.exportFullBackup();
    const jsonStr = JSON.stringify(backup, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    const dateStr = new Date().toISOString().split("T")[0];
    a.href = url;
    a.download = `backup_sistema_teologia_${dateStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    this.showToast("Arquivo de backup gerado e baixado!");
  }

  async handleImportBackup(event) {
    const file = event.target.files[0];
    if (!file) return;

    if (!confirm("Restaurar um backup substituirá os dados atuais. Deseja continuar?")) {
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const json = JSON.parse(e.target.result);
        const result = await academicDB.importFullBackup(json);
        this.showToast(`Backup restaurado! (${result.studentsCount} alunos, ${result.gradesCount} notas).`);
        setTimeout(() => location.reload(), 1500);
      } catch (err) {
        alert("Erro ao importar o backup: " + err.message);
      }
    };
    reader.readAsText(file);
  }

  async handleResetDemo() {
    if (confirm("Deseja recarregar os dados de demonstração iniciais? Seus dados serão mantidos e os exemplos serão inseridos caso não existam.")) {
      await academicDB.seedDemoData();
      this.showToast("Dados de demonstração verificados.");
      this.renderDashboard();
    }
  }
}

// Inicializa a aplicação quando a página carrega
const app = new AcademicApp();

if (typeof window !== "undefined") {
  window.AcademicApp = AcademicApp;
  window.app = app;
}

document.addEventListener("DOMContentLoaded", () => {
  app.init();
});

