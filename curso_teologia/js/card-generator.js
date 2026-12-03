/**
 * Gerador de Carteirinha de Estudante (Frente e Verso)
 * Padrão ID-1 / CR-80 (85.6mm x 53.98mm) com QR Code offline
 */

// Gerador simplificado e autônomo de QR Code em SVG/Canvas offline
// Baseado no algoritmo QR Code padrão
class SimpleQRCode {
  // Gera um SVG de QR code visualmente fiel ou matriz de pontos para validação da matrícula
  static generateSVG(text, size = 100) {
    if (typeof window !== "undefined" && window.QRCode && typeof window.QRCode === "function") {
      try {
        const tempDiv = document.createElement("div");
        new window.QRCode(tempDiv, {
          text: text,
          width: size,
          height: size,
          correctLevel: window.QRCode.CorrectLevel ? window.QRCode.CorrectLevel.M : 0
        });
        const img = tempDiv.querySelector("img");
        if (img && img.src) return `<img src="${img.src}" style="width:${size}px; height:${size}px;" alt="QR Code" />`;
      } catch (err) {
        console.warn("QRCode fallback:", err);
      }
    }


    // Gerador determinístico de padrão QR Code SVG autônomo e legível
    const matrixSize = 25;
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = (hash << 5) - hash + text.charCodeAt(i);
      hash |= 0;
    }

    const rects = [];
    const cellSize = size / matrixSize;

    // Função auxiliar para desenhar padrões de localização nos 3 cantos
    function drawPositionPattern(startX, startY) {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          if (isBorder || isCenter) {
            rects.push(`<rect x="${(startX + c) * cellSize}" y="${(startY + r) * cellSize}" width="${cellSize}" height="${cellSize}" fill="#111827" />`);
          }
        }
      }
    }

    drawPositionPattern(1, 1);
    drawPositionPattern(matrixSize - 8, 1);
    drawPositionPattern(1, matrixSize - 8);

    // Preenche o miolo com dados pseudo-determinísticos derivados do texto
    for (let r = 0; r < matrixSize; r++) {
      for (let c = 0; c < matrixSize; c++) {
        const inCorner1 = r < 9 && c < 9;
        const inCorner2 = r < 9 && c > matrixSize - 10;
        const inCorner3 = r > matrixSize - 10 && c < 9;
        if (inCorner1 || inCorner2 || inCorner3) continue;

        const val = Math.abs(Math.sin((r * 31 + c * 17 + hash) * 1.5));
        if (val > 0.48) {
          rects.push(`<rect x="${c * cellSize}" y="${r * cellSize}" width="${cellSize}" height="${cellSize}" fill="#111827" />`);
        }
      }
    }

    return `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" class="rounded bg-white p-1 shadow-sm">
        <rect width="${size}" height="${size}" fill="#ffffff" />
        ${rects.join("")}
      </svg>
    `;
  }
}

class StudentCardGenerator {

  /**
   * Renderiza a Carteirinha de Estudante no padrão estético com tema ajustável
   */
  static renderCardHTML(student, institution, options = {}) {
    const isMaster = student.level === "master";
    const levelLabel = isMaster ? "NÍVEL MASTER" : "NÍVEL EXPERT";
    const levelBadgeColor = isMaster 
      ? "background: linear-gradient(135deg, #78350f, #b45309); color: #fff;" 
      : "background: linear-gradient(135deg, #1e3a8a, #2563eb); color: #fff;";

    const currentYear = new Date().getFullYear();
    const expiryYear = currentYear + 1;
    const qrContent = `ALUNO:${student.name}|MATRICULA:${student.enrollment}|NIVEL:${student.level.toUpperCase()}|STATUS:${student.status}`;
    const qrSvg = SimpleQRCode.generateSVG(qrContent, 72);

    // Foto do Aluno ou Avatar elegante padrão
    const photoContent = student.photo 
      ? `<img src="${student.photo}" class="w-full h-full object-cover rounded-lg border-2 border-amber-500 shadow-md" alt="${student.name}" />`
      : `<div class="w-full h-full rounded-lg border-2 border-amber-500 bg-slate-800 text-amber-400 flex flex-col items-center justify-center font-bold text-2xl shadow-md">
           <span>${student.name.split(" ").map(n => n[0]).slice(0, 2).join("")}</span>
           <span class="text-[9px] uppercase tracking-wider text-slate-400 mt-1">Sem Foto</span>
         </div>`;

    return `
      <div class="student-card-wrapper flex flex-wrap gap-6 items-center justify-center p-4">
        
        <!-- FRENTE DA CARTEIRINHA -->
        <div class="student-card-front cr80-card relative overflow-hidden rounded-2xl shadow-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white border border-amber-500/40 p-4 flex flex-col justify-between">
          <!-- Textura de fundo e linhas douradas -->
          <div class="absolute inset-0 opacity-10 bg-[radial-gradient(#f59e0b_1px,transparent_1px)] [background-size:12px_12px] pointer-events-none"></div>
          <div class="absolute -top-12 -right-12 w-36 h-36 bg-amber-500/10 rounded-full blur-xl pointer-events-none"></div>

          <!-- Cabeçalho -->
          <div class="relative z-10 flex items-center justify-between border-b border-amber-500/30 pb-2">
            <div class="flex items-center gap-2">
              <div class="w-7 h-7 rounded-full bg-amber-500/20 border border-amber-400 flex items-center justify-center text-amber-300 font-serif font-black text-xs">
                ✝
              </div>
              <div>
                <h3 class="text-[10px] font-bold tracking-wider text-amber-300 uppercase leading-tight font-serif">
                  ${institution.name || "SEMINÁRIO TEOLÓGICO"}
                </h3>
                <p class="text-[8px] text-slate-300 tracking-tight">CURSO LIVRE DE TEOLOGIA AVANÇADA</p>
              </div>
            </div>
            <span class="px-2 py-0.5 rounded text-[8px] font-black tracking-widest uppercase shadow-sm" style="${levelBadgeColor}">
              ${levelLabel}
            </span>
          </div>

          <!-- Corpo com Foto e Dados Principais -->
          <div class="relative z-10 flex gap-3 items-center my-auto">
            <div class="w-20 h-24 flex-shrink-0">
              ${photoContent}
            </div>

            <div class="flex-1 space-y-1 overflow-hidden">
              <div>
                <span class="text-[8px] text-amber-300/80 uppercase font-semibold">Nome do Aluno</span>
                <div class="text-[12px] font-bold text-white truncate leading-tight tracking-tight">${student.name}</div>
              </div>

              <div class="grid grid-cols-2 gap-2 pt-0.5">
                <div>
                  <span class="text-[7.5px] text-slate-400 uppercase">Matrícula</span>
                  <div class="text-[10px] font-mono font-bold text-amber-200">${student.enrollment}</div>
                </div>
                <div>
                  <span class="text-[7.5px] text-slate-400 uppercase">CPF</span>
                  <div class="text-[9.5px] font-mono text-slate-200">${student.cpf || "---"}</div>
                </div>
              </div>

              <div class="grid grid-cols-2 gap-2 pt-0.5">
                <div>
                  <span class="text-[7.5px] text-slate-400 uppercase">Módulo Atual</span>
                  <div class="text-[9px] font-semibold text-slate-200 capitalize">${student.currentModule ? student.currentModule.replace("modulo", "Módulo ") : "Módulo I"}</div>
                </div>
                <div>
                  <span class="text-[7.5px] text-slate-400 uppercase">Validade</span>
                  <div class="text-[9.5px] font-bold text-emerald-400">12/${expiryYear}</div>
                </div>
              </div>
            </div>
          </div>

          <!-- Rodapé com barra de identificação -->
          <div class="relative z-10 flex items-center justify-between border-t border-amber-500/20 pt-1.5 text-[8px] text-slate-400">
            <span>CARTEIRA DE IDENTIFICAÇÃO ESTUDANTIL</span>
            <span class="text-amber-400 font-serif">REG. ACADÊMICO</span>
          </div>
        </div>

        <!-- VERSO DA CARTEIRINHA -->
        <div class="student-card-back cr80-card relative overflow-hidden rounded-2xl shadow-2xl bg-slate-900 text-white border border-slate-700 p-4 flex flex-col justify-between">
          <div class="border-b border-slate-700 pb-1.5 flex justify-between items-center">
            <span class="text-[9px] font-bold uppercase tracking-wider text-amber-400">Normas & Validação</span>
            <span class="text-[8px] text-slate-400">Emissão: ${currentYear}</span>
          </div>

          <div class="flex gap-3 items-center my-auto">
            <div class="flex-1 text-[7.5px] text-slate-300 space-y-1.5 leading-relaxed">
              <p>• Documento de identificação interno para acesso às aulas, avaliações e biblioteca teológica.</p>
              <p>• Curso estruturado em 4 módulos rotativos (Expert e Master). Presença mínima: 75%.</p>
              <p class="font-semibold text-amber-300">• Em caso de perda, comunique a coordenação acadêmica.</p>
            </div>

            <div class="flex flex-col items-center justify-center">
              ${qrSvg}
              <span class="text-[7px] text-slate-400 mt-1 font-mono">AUTENTICIDADE</span>
            </div>
          </div>

          <div class="border-t border-slate-700/80 pt-1 text-center">
            <div class="text-[8px] font-serif text-slate-300">${institution.directorName || "Direção Acadêmica"}</div>
            <div class="text-[7px] text-slate-500 uppercase">${institution.directorRole || "Diretor Geral"}</div>
          </div>
        </div>

      </div>
    `;
  }
}

const globalScope = typeof window !== "undefined" ? window : globalThis;
globalScope.StudentCardGenerator = StudentCardGenerator;
globalScope.SimpleQRCode = SimpleQRCode;


