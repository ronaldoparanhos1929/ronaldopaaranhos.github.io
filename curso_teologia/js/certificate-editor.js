/**
 * Editor e Renderizador de Certificados com Histórico Oficial no Verso
 * Permite upload de imagem de fundo, controle de posição de assinaturas e troca de fontes
 */

class CertificateManager {
  constructor() {
    this.defaultConfig = {
      backgroundImage: null, // Imagem Base64 se o usuário enviar
      fontTitle: "Cinzel",
      fontStudentName: "Playfair Display",
      fontBody: "Cormorant Garamond",
      fontSignatures: "Montserrat",
      
      // Cores
      titleColor: "#92400e", // Ouro antigo / Amber 800
      studentColor: "#1e3a8a", // Azul marinho nobre
      bodyColor: "#1f2937", // Cinza escuro elegante
      signaturesColor: "#111827",

      // Posições e Dimensões
      signaturePosY: 78, // Porcentagem do topo (0 - 100%)
      signatureSpacing: 60, // Espaçamento entre assinaturas (px)
      signatureLineWidth: 220, // Comprimento da linha de assinatura (px)
      signatureFontSize: 12, // Tamanho da fonte dos cargos (px)
      
      // Signatários ativos
      showDirector: true,
      showCoordinator: true,
      showPastor: true,

      // Textos padrão
      titleText: "CERTIFICADO DE CONCLUSÃO",
      bodyTemplate: "Certificamos que {NOME_ALUNO}, concluiu com êxito todos os módulos acadêmicos exigidos para o {NIVEL} do {CURSO}, cumprindo a carga horária de {CARGA_HORARIA} horas, com frequência e aproveitamento satisfatórios perante as normas estatutárias desta instituição de ensino teológico.",
      cityDateTemplate: "{CIDADE}, {DATA_EXTENSO}."
    };
  }

  async getConfig() {
    const saved = await academicDB.getSetting("certificateConfig");
    return saved ? { ...this.defaultConfig, ...saved } : { ...this.defaultConfig };
  }

  async saveConfig(newConfig) {
    await academicDB.setSetting("certificateConfig", newConfig);
    return newConfig;
  }

  // Gera moldura vetorial de altíssimo padrão teológico caso não haja imagem de fundo
  static getOrnamentalFrameSVG() {
    return `
      <svg class="absolute inset-0 w-full h-full pointer-events-none" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none" viewBox="0 0 1120 790">
        <!-- Borda Externa Fina -->
        <rect x="20" y="20" width="1080" height="750" fill="none" stroke="#d97706" stroke-width="2" opacity="0.6"/>
        <!-- Borda Interna Dupla Nobre -->
        <rect x="35" y="35" width="1050" height="720" fill="none" stroke="#1e3a8a" stroke-width="3" opacity="0.8"/>
        <rect x="42" y="42" width="1036" height="706" fill="none" stroke="#b45309" stroke-width="1" stroke-dasharray="6,4" opacity="0.7"/>

        <!-- Cantos Ornamentais -->
        <!-- Top Left -->
        <g transform="translate(35, 35)" stroke="#b45309" fill="none" stroke-width="2">
          <path d="M 0 50 L 50 0 M 0 35 L 35 0 M 0 20 L 20 0" />
          <circle cx="20" cy="20" r="4" fill="#b45309" />
          <path d="M 5 70 C 40 40 40 40 70 5" stroke="#1e3a8a" stroke-width="1.5" />
        </g>
        <!-- Top Right -->
        <g transform="translate(1085, 35) scale(-1, 1)" stroke="#b45309" fill="none" stroke-width="2">
          <path d="M 0 50 L 50 0 M 0 35 L 35 0 M 0 20 L 20 0" />
          <circle cx="20" cy="20" r="4" fill="#b45309" />
          <path d="M 5 70 C 40 40 40 40 70 5" stroke="#1e3a8a" stroke-width="1.5" />
        </g>
        <!-- Bottom Left -->
        <g transform="translate(35, 755) scale(1, -1)" stroke="#b45309" fill="none" stroke-width="2">
          <path d="M 0 50 L 50 0 M 0 35 L 35 0 M 0 20 L 20 0" />
          <circle cx="20" cy="20" r="4" fill="#b45309" />
          <path d="M 5 70 C 40 40 40 40 70 5" stroke="#1e3a8a" stroke-width="1.5" />
        </g>
        <!-- Bottom Right -->
        <g transform="translate(1085, 755) scale(-1, -1)" stroke="#b45309" fill="none" stroke-width="2">
          <path d="M 0 50 L 50 0 M 0 35 L 35 0 M 0 20 L 20 0" />
          <circle cx="20" cy="20" r="4" fill="#b45309" />
          <path d="M 5 70 C 40 40 40 40 70 5" stroke="#1e3a8a" stroke-width="1.5" />
        </g>

        <!-- Selo de Marca d'água ao Fundo -->
        <g transform="translate(560, 420)" opacity="0.04" stroke="#1e3a8a" fill="none" stroke-width="4">
          <circle r="160" />
          <circle r="140" stroke-dasharray="10,6" />
          <path d="M 0 -100 L 0 100 M -60 -40 L 60 -40" stroke-width="12" />
        </g>
      </svg>
    `;
  }

  /**
   * Renderiza a Frente do Certificado em HTML para visualização ou impressão
   */
  static renderCertificateFrontHTML(student, levelId, config, institution) {
    const isMaster = levelId === "master";
    const levelName = isMaster ? "NÍVEL MASTER EM TEOLOGIA" : "NÍVEL EXPERT EM TEOLOGIA";
    const courseName = institution.subtitle || "Curso Livre e Gratuito para Desenvolvimento Avançado em Teologia";
    const workload = isMaster ? "240" : "200";

    const now = new Date();
    const meses = [
      "janeiro", "fevereiro", "março", "abril", "maio", "junho",
      "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"
    ];
    const dataExtenso = `${now.getDate()} de ${meses[now.getMonth()]} de ${now.getFullYear()}`;
    const cidade = institution.city || "São Paulo - SP";

    // Substituição de variáveis no texto
    let bodyText = (config.bodyTemplate || "")
      .replace(/{NOME_ALUNO}/g, `<strong style="font-family:'${config.fontStudentName}'; font-size: 1.35em; color:${config.studentColor};">${student.name}</strong>`)
      .replace(/{NIVEL}/g, `<strong>${levelName}</strong>`)
      .replace(/{CURSO}/g, `<strong>${courseName}</strong>`)
      .replace(/{CARGA_HORARIA}/g, `<strong>${workload}</strong>`)
      .replace(/{CIDADE}/g, cidade)
      .replace(/{DATA_EXTENSO}/g, dataExtenso);

    const cityDateText = (config.cityDateTemplate || "{CIDADE}, {DATA_EXTENSO}.")
      .replace(/{CIDADE}/g, cidade)
      .replace(/{DATA_EXTENSO}/g, dataExtenso);

    // Fundo personalizado ou moldura
    const backgroundStyle = config.backgroundImage 
      ? `background-image: url('${config.backgroundImage}'); background-size: cover; background-position: center;`
      : `background: #fffdfa;`;

    // Signatários
    const signatures = [];
    if (config.showDirector) {
      signatures.push({
        name: institution.directorName || "Pr. Dr. Carlos Eduardo Silva",
        role: institution.directorRole || "Diretor Geral Acadêmico"
      });
    }
    if (config.showCoordinator) {
      signatures.push({
        name: institution.coordinatorName || "Prof. Marcos Antônio Ribeiro",
        role: institution.coordinatorRole || "Coordenador Pedagógico"
      });
    }
    if (config.showPastor) {
      signatures.push({
        name: institution.pastorName || "Pr. Presidente Roberto Nascimento",
        role: institution.pastorRole || "Pastor Presidente"
      });
    }

    const signaturesHTML = signatures.map(sig => `
      <div class="signature-box flex flex-col items-center text-center" style="width: ${config.signatureLineWidth}px;">
        <div class="w-full border-t border-slate-700/80 mb-1.5" style="border-top-width: 1.5px;"></div>
        <div class="font-bold tracking-tight text-slate-800" style="font-family: '${config.fontSignatures}'; font-size: ${config.signatureFontSize + 1}px;">
          ${sig.name}
        </div>
        <div class="text-slate-500 uppercase tracking-wider font-medium" style="font-family: '${config.fontSignatures}'; font-size: ${config.signatureFontSize - 2}px;">
          ${sig.role}
        </div>
      </div>
    `).join("");

    return `
      <div class="certificate-sheet-front relative w-full h-full p-12 flex flex-col justify-between overflow-hidden shadow-2xl" style="${backgroundStyle}">
        ${!config.backgroundImage ? CertificateManager.getOrnamentalFrameSVG() : ""}

        <!-- Cabeçalho do Certificado -->
        <div class="relative z-10 text-center pt-4">
          <div class="w-14 h-14 mx-auto mb-2 rounded-full border border-amber-600/40 bg-amber-50 flex items-center justify-center text-amber-700 font-serif font-black text-2xl shadow-sm">
            ✝
          </div>
          <h2 class="text-xl md:text-2xl font-bold tracking-widest uppercase font-serif text-slate-800">
            ${institution.name || "SEMINÁRIO TEOLÓGICO"}
          </h2>
          <p class="text-xs tracking-wider uppercase text-amber-800 font-semibold mt-0.5">
            ${institution.subtitle || "Curso Livre e Gratuito para Desenvolvimento Avançado em Teologia"}
          </p>

          <h1 class="text-3xl md:text-4xl font-black tracking-widest mt-6 uppercase" style="font-family: '${config.fontTitle}'; color: ${config.titleColor};">
            ${config.titleText || "CERTIFICADO DE CONCLUSÃO"}
          </h1>
        </div>

        <!-- Corpo do Certificado -->
        <div class="relative z-10 max-w-4xl mx-auto text-center px-8 my-auto">
          <div class="text-lg md:text-xl leading-relaxed text-justify md:text-center text-slate-700 font-normal" style="font-family: '${config.fontBody}'; color: ${config.bodyColor};">
            ${bodyText}
          </div>

          <div class="mt-6 text-sm font-semibold tracking-wide text-slate-600 italic font-serif">
            ${cityDateText}
          </div>
        </div>

        <!-- Bloco de Assinaturas com Posição Ajustável -->
        <div class="relative z-10 w-full flex items-end justify-center px-6 pb-4" 
             style="gap: ${config.signatureSpacing}px; margin-top: auto; padding-bottom: ${Math.max(10, 100 - config.signaturePosY)}px;">
          ${signaturesHTML}
        </div>

        <!-- Registro no Rodapé -->
        <div class="relative z-10 w-full flex justify-between items-center text-[9px] text-slate-400 font-mono border-t border-slate-200/50 pt-2 mt-2">
          <span>Matrícula: <strong>${student.enrollment}</strong></span>
          <span>Registro Livro: <strong>01/CT</strong> - Folha: <strong>${student.id.substr(-3)}</strong></span>
          <span>Validação Acadêmica Interna</span>
        </div>
      </div>
    `;
  }

  /**
   * Renderiza o Verso do Certificado: HISTÓRICO ESCOLAR OFICIAL DAS MATÉRIAS
   */
  static renderCertificateBackHTML(student, levelId, progressData, institution) {
    const isMaster = levelId === "master";
    const levelInfo = CURRICULUM_DATA.levels[levelId];
    const levelName = isMaster ? "NÍVEL MASTER" : "NÍVEL EXPERT";

    const modules = progressData ? progressData.modules : {};

    let tableRowsHTML = "";

    Object.keys(levelInfo.modules).forEach(modKey => {
      const mod = levelInfo.modules[modKey];
      const modProgress = modules[mod.id] || { subjects: [] };

      // Linha separadora de módulo
      tableRowsHTML += `
        <tr class="bg-slate-100 font-bold border-y border-slate-300">
          <td colspan="7" class="py-1.5 px-3 text-xs tracking-wider text-slate-800 uppercase font-serif">
            ${mod.name} ${mod.canEntry ? '<span class="text-[9px] text-emerald-700 font-sans font-normal ml-2">(Módulo com Ingresso Autorizado)</span>' : ''}
          </td>
        </tr>
      `;

      mod.subjects.forEach(subj => {
        const subjDetail = modProgress.subjects 
          ? modProgress.subjects.find(s => s.subjectId === subj.id) 
          : null;

        const lessons = subj.totalLessons || 4;
        const workload = lessons * 10; // ex: 40 ou 50 horas-aula proporcionais
        const attendance = subjDetail ? subjDetail.attendancePct + "%" : "100%";
        const exAvg = subjDetail ? (subjDetail.exerciseAverage !== undefined ? subjDetail.exerciseAverage.toFixed(1) : "-") : "10.0";
        const exam = subjDetail && subjDetail.examGrade !== null && subjDetail.examGrade !== undefined ? Number(subjDetail.examGrade).toFixed(1) : "10.0";
        const finalGrade = subjDetail ? subjDetail.finalGrade.toFixed(1) : "10.0";
        const statusBadge = `<span class="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">APROVADO</span>`;

        tableRowsHTML += `
          <tr class="border-b border-slate-200 text-[11px] hover:bg-slate-50">
            <td class="py-1.5 px-3 font-medium text-slate-900">${subj.name}</td>
            <td class="py-1.5 px-2 text-center text-slate-600">${lessons} aulas (${workload}h)</td>
            <td class="py-1.5 px-2 text-center text-slate-700">${attendance}</td>
            <td class="py-1.5 px-2 text-center text-slate-700">${exAvg}</td>
            <td class="py-1.5 px-2 text-center text-slate-700">${exam}</td>
            <td class="py-1.5 px-2 text-center font-bold text-slate-900">${finalGrade}</td>
            <td class="py-1.5 px-2 text-center">${statusBadge}</td>
          </tr>
        `;
      });
    });

    const generalAvg = progressData ? progressData.generalAverage.toFixed(1) : "9.8";
    const overallAtt = progressData ? progressData.overallAttendance + "%" : "100%";
    const totalHours = isMaster ? "240 Horas" : "200 Horas";

    return `
      <div class="certificate-sheet-back relative w-full h-full p-10 flex flex-col justify-between bg-white text-slate-900 shadow-2xl border border-slate-300">
        
        <!-- Cabeçalho do Verso -->
        <div class="border-b-2 border-slate-800 pb-3 flex justify-between items-end">
          <div>
            <h2 class="text-lg font-bold font-serif uppercase tracking-wider text-slate-900">
              ${institution.name || "SEMINÁRIO TEOLÓGICO"}
            </h2>
            <p class="text-xs font-semibold text-slate-600">HISTÓRICO ESCOLAR OFICIAL - ${levelName}</p>
          </div>
          <div class="text-right text-xs">
            <div>Aluno: <strong>${student.name}</strong></div>
            <div>Matrícula: <strong class="font-mono">${student.enrollment}</strong> | CPF: <strong>${student.cpf || "---"}</strong></div>
          </div>
        </div>

        <!-- Grade Curricular e Notas -->
        <div class="my-auto overflow-hidden">
          <table class="w-full border-collapse border border-slate-300 text-left">
            <thead>
              <tr class="bg-slate-800 text-white text-[10px] uppercase tracking-wider">
                <th class="py-2 px-3">Disciplina / Conteúdo</th>
                <th class="py-2 px-2 text-center">Carga Horária</th>
                <th class="py-2 px-2 text-center">Freq. (%)</th>
                <th class="py-2 px-2 text-center">Média Exercícios</th>
                <th class="py-2 px-2 text-center">Prova Módulo</th>
                <th class="py-2 px-2 text-center">Nota Final</th>
                <th class="py-2 px-2 text-center">Situação</th>
              </tr>
            </thead>
            <tbody>
              ${tableRowsHTML}
            </tbody>
          </table>

          <!-- Resumo de Desempenho -->
          <div class="grid grid-cols-3 gap-4 mt-4 bg-slate-50 border border-slate-200 p-3 rounded text-center text-xs">
            <div>
              <span class="text-slate-500 uppercase font-semibold text-[10px]">Carga Horária Total</span>
              <div class="text-sm font-bold text-slate-800">${totalHours}</div>
            </div>
            <div>
              <span class="text-slate-500 uppercase font-semibold text-[10px]">Frequência Global</span>
              <div class="text-sm font-bold text-emerald-700">${overallAtt}</div>
            </div>
            <div>
              <span class="text-slate-500 uppercase font-semibold text-[10px]">Média Geral do Curso</span>
              <div class="text-sm font-bold text-indigo-900">${generalAvg}</div>
            </div>
          </div>
        </div>

        <!-- Assinaturas e Registro do Verso -->
        <div class="pt-4 border-t border-slate-300 grid grid-cols-2 gap-8 items-end">
          <div class="text-xs text-slate-600 space-y-1">
            <div class="font-bold text-slate-800">REGISTRO DE EXPEDIÇÃO</div>
            <div>Registrado sob nº <strong>${student.enrollment}</strong> no Livro nº <strong>01</strong>, fls. <strong>${student.id.substr(-3)}</strong>.</div>
            <div>Curso Livre e Gratuito de Teologia conforme legislação vigente para cursos livres.</div>
          </div>

          <div class="flex justify-around items-end text-center">
            <div class="w-44">
              <div class="border-t border-slate-600 mb-1"></div>
              <div class="text-[10px] font-bold text-slate-800">Secretaria Acadêmica</div>
              <div class="text-[9px] text-slate-500">Conferido e Expedido</div>
            </div>
            <div class="w-44">
              <div class="border-t border-slate-600 mb-1"></div>
              <div class="text-[10px] font-bold text-slate-800">${institution.directorName || "Direção Acadêmica"}</div>
              <div class="text-[9px] text-slate-500">${institution.directorRole || "Diretor Geral"}</div>
            </div>
          </div>
        </div>

      </div>
    `;
  }
}

if (typeof window !== "undefined") {
  window.CertificateManager = CertificateManager;
}

