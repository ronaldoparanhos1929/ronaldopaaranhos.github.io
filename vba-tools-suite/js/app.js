// ==============================================================================
// Controlador Principal da Aplicação VBA Studio / VBA Tools
// ==============================================================================

document.addEventListener("DOMContentLoaded", () => {
    // -------------------------------------------------------------
    // 1. ESTADO GLOBAL DA APLICAÇÃO
    // -------------------------------------------------------------
    const state = {
        activeTab: "generators",
        activeGenerator: "msgbox",
        activeSnippetCategory: "all",
        theme: localStorage.getItem("vba_theme") || "dark"
    };

    // Aplica tema
    applyTheme(state.theme);

    // Inicializa abas e eventos
    initNavigation();
    initThemeToggle();
    initGenerators();
    initSnippetLibrary();
    initFormatter();
    initAssistant();

    // -------------------------------------------------------------
    // 2. NAVEGAÇÃO ENTRE ABAS PRINCIPAIS
    // -------------------------------------------------------------
    function initNavigation() {
        const navBtns = document.querySelectorAll(".nav-tab-btn");
        const tabSections = document.querySelectorAll(".tab-section");

        navBtns.forEach(btn => {
            btn.addEventListener("click", () => {
                const target = btn.dataset.tab;
                state.activeTab = target;

                navBtns.forEach(b => b.classList.remove("active"));
                tabSections.forEach(s => s.classList.remove("active"));

                btn.classList.add("active");
                const activeSection = document.getElementById(`tab-${target}`);
                if (activeSection) activeSection.classList.add("active");
            });
        });
    }

    // -------------------------------------------------------------
    // 3. TEMA (DARK / LIGHT)
    // -------------------------------------------------------------
    function initThemeToggle() {
        const toggleBtn = document.getElementById("theme-toggle");
        if (!toggleBtn) return;

        toggleBtn.addEventListener("click", () => {
            state.theme = state.theme === "dark" ? "light" : "dark";
            localStorage.setItem("vba_theme", state.theme);
            applyTheme(state.theme);
        });
    }

    function applyTheme(theme) {
        if (theme === "light") {
            document.body.classList.add("light-mode");
            const icon = document.querySelector("#theme-toggle .theme-icon");
            if (icon) icon.textContent = "☀️";
        } else {
            document.body.classList.remove("light-mode");
            const icon = document.querySelector("#theme-toggle .theme-icon");
            if (icon) icon.textContent = "🌙";
        }
    }

    // -------------------------------------------------------------
    // 4. GERADORES DE CÓDIGO
    // -------------------------------------------------------------
    function initGenerators() {
        const genSubtabs = document.querySelectorAll(".gen-subtab-btn");
        const genForms = document.querySelectorAll(".gen-form-panel");

        genSubtabs.forEach(btn => {
            btn.addEventListener("click", () => {
                const target = btn.dataset.gen;
                state.activeGenerator = target;

                genSubtabs.forEach(b => b.classList.remove("active"));
                genForms.forEach(f => f.classList.remove("active"));

                btn.classList.add("active");
                const activeForm = document.getElementById(`gen-form-${target}`);
                if (activeForm) activeForm.classList.add("active");

                updateGeneratorCode();
            });
        });

        // Eventos nos inputs de todos os geradores
        document.querySelectorAll(".gen-input").forEach(input => {
            input.addEventListener("input", updateGeneratorCode);
            input.addEventListener("change", updateGeneratorCode);
        });

        // Copiar e baixar código do gerador
        document.getElementById("btn-copy-gen-code")?.addEventListener("click", () => {
            const code = document.getElementById("gen-code-output")?.value;
            copyToClipboard(code);
        });

        document.getElementById("btn-download-gen-bas")?.addEventListener("click", () => {
            const code = document.getElementById("gen-code-output")?.value;
            downloadBasFile(code, `M_Gerador_${state.activeGenerator}`);
        });

        // Atualização inicial
        updateGeneratorCode();
    }

    function updateGeneratorCode() {
        const outputEl = document.getElementById("gen-code-output");
        if (!outputEl) return;

        let generated = "";

        switch (state.activeGenerator) {
            case "msgbox":
                const msgType = document.querySelector('input[name="msg_type"]:checked')?.value || "msgbox";
                const prompt = document.getElementById("msg_prompt")?.value || "Deseja continuar?";
                const title = document.getElementById("msg_title")?.value || "Confirmação";
                const buttons = document.getElementById("msg_buttons")?.value || "vbYesNo";
                const icon = document.getElementById("msg_icon")?.value || "vbQuestion";
                const defaultBtn = document.getElementById("msg_default_btn")?.value || "vbDefaultButton1";
                const handleRes = document.getElementById("msg_handle_response")?.checked ?? true;
                const defaultText = document.getElementById("msg_default_text")?.value || "";

                // Atualiza visual preview do MsgBox
                updateMsgBoxVisualPreview({ type: msgType, prompt, title, buttons, icon, defaultText });

                generated = VbaGenerators.generateMsgBox({
                    type: msgType,
                    prompt,
                    title,
                    buttons,
                    icon,
                    defaultButton: defaultBtn,
                    handleResponse: handleRes,
                    defaultText
                });
                break;

            case "loops":
                const loopType = document.getElementById("loop_type")?.value || "for-each-cell";
                const loopCol = document.getElementById("loop_col")?.value || "A";
                const loopSheet = document.getElementById("loop_sheet")?.value || "Planilha1";
                const loopStartRow = parseInt(document.getElementById("loop_start_row")?.value || "2", 10);
                const loopIncludeSpeed = document.getElementById("loop_include_speed")?.checked ?? true;
                const loopIncludeProgress = document.getElementById("loop_include_progress")?.checked ?? true;

                generated = VbaGenerators.generateLoop({
                    loopType,
                    column: loopCol,
                    sheetName: loopSheet,
                    startRow: loopStartRow,
                    includeSpeed: loopIncludeSpeed,
                    includeProgress: loopIncludeProgress
                });
                break;

            case "ranges":
                const rangeOp = document.getElementById("range_op")?.value || "copy-values";
                const rangeSrc = document.getElementById("range_src")?.value || "A2:D";
                const rangeTargetSheet = document.getElementById("range_target_sheet")?.value || "Destino";
                const rangeTargetCell = document.getElementById("range_target_cell")?.value || "A2";
                const rangeColCheck = document.getElementById("range_col_check")?.value || "A";

                generated = VbaGenerators.generateRangeOp({
                    operation: rangeOp,
                    sourceRange: rangeSrc,
                    targetSheet: rangeTargetSheet,
                    targetCell: rangeTargetCell,
                    colCheck: rangeColCheck
                });
                break;

            case "outlook":
                const mailTo = document.getElementById("mail_to")?.value || "destinatario@empresa.com";
                const mailCC = document.getElementById("mail_cc")?.value || "";
                const mailSubject = document.getElementById("mail_subject")?.value || "Relatório Mensal";
                const mailTable = document.getElementById("mail_include_table")?.checked ?? true;
                const mailAttach = document.getElementById("mail_include_attach")?.checked ?? true;
                const mailAction = document.getElementById("mail_action")?.value || "display";

                generated = VbaGenerators.generateOutlook({
                    to: mailTo,
                    cc: mailCC,
                    subject: mailSubject,
                    includeTable: mailTable,
                    includeAttachment: mailAttach,
                    action: mailAction
                });
                break;

            case "errors":
                const errStyle = document.getElementById("err_style")?.value || "complete";
                const errLines = document.getElementById("err_lines")?.checked ?? true;

                generated = VbaGenerators.generateErrorHandling({
                    style: errStyle,
                    useLineNumbers: errLines
                });
                break;
        }

        outputEl.value = generated;
    }

    // Renderiza a caixa de diálogo visual idêntica ao Windows
    function updateMsgBoxVisualPreview(opts) {
        const previewBox = document.getElementById("msgbox-preview-container");
        if (!previewBox) return;

        const titleEl = previewBox.querySelector(".wb-dialog-title");
        const promptEl = previewBox.querySelector(".wb-dialog-prompt");
        const iconEl = previewBox.querySelector(".wb-dialog-icon");
        const buttonsContainer = previewBox.querySelector(".wb-dialog-buttons");
        const inputContainer = previewBox.querySelector(".wb-dialog-input-container");

        if (titleEl) titleEl.textContent = opts.title || "Mensagem";
        if (promptEl) promptEl.textContent = opts.prompt || "Texto de aviso";

        // Ícone visual
        if (iconEl) {
            iconEl.className = "wb-dialog-icon";
            switch (opts.icon) {
                case "vbCritical":
                    iconEl.classList.add("icon-critical");
                    iconEl.textContent = "❌";
                    break;
                case "vbQuestion":
                    iconEl.classList.add("icon-question");
                    iconEl.textContent = "❓";
                    break;
                case "vbExclamation":
                    iconEl.classList.add("icon-exclamation");
                    iconEl.textContent = "⚠️";
                    break;
                case "vbInformation":
                    iconEl.classList.add("icon-info");
                    iconEl.textContent = "ℹ️";
                    break;
                default:
                    iconEl.textContent = "";
                    break;
            }
        }

        // InputBox campo de texto
        if (inputContainer) {
            if (opts.type === "inputbox") {
                inputContainer.style.display = "block";
                const inp = inputContainer.querySelector("input");
                if (inp) inp.value = opts.defaultText || "";
            } else {
                inputContainer.style.display = "none";
            }
        }

        // Botões
        if (buttonsContainer) {
            buttonsContainer.innerHTML = "";
            let btnList = ["OK"];

            if (opts.type === "inputbox") {
                btnList = ["OK", "Cancelar"];
            } else {
                switch (opts.buttons) {
                    case "vbOKCancel": btnList = ["OK", "Cancelar"]; break;
                    case "vbYesNo": btnList = ["Sim", "Não"]; break;
                    case "vbYesNoCancel": btnList = ["Sim", "Não", "Cancelar"]; break;
                    case "vbRetryCancel": btnList = ["Repetir", "Cancelar"]; break;
                    default: btnList = ["OK"]; break;
                }
            }

            btnList.forEach(txt => {
                const b = document.createElement("button");
                b.className = "wb-preview-btn";
                b.textContent = txt;
                buttonsContainer.appendChild(b);
            });
        }
    }

    // -------------------------------------------------------------
    // 5. BIBLIOTECA DE SNIPPETS
    // -------------------------------------------------------------
    function initSnippetLibrary() {
        const container = document.getElementById("snippets-grid");
        const searchInput = document.getElementById("snippet-search");
        const categoryPills = document.querySelectorAll(".cat-pill");

        function renderSnippets() {
            if (!container) return;
            const query = (searchInput?.value || "").toLowerCase().trim();
            const activeCat = state.activeSnippetCategory;

            const filtered = VBA_SNIPPETS.filter(item => {
                const matchesCat = (activeCat === "all" || item.category === activeCat);
                const matchesQuery = !query ||
                    item.title.toLowerCase().includes(query) ||
                    item.description.toLowerCase().includes(query) ||
                    item.tags.some(t => t.toLowerCase().includes(query));

                return matchesCat && matchesQuery;
            });

            container.innerHTML = "";

            if (filtered.length === 0) {
                container.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-icon">🔍</div>
                        <h3>Nenhum snippet encontrado</h3>
                        <p>Tente buscar por termos como "ultimalinha", "duplicados", "outlook", "pdf".</p>
                    </div>`;
                return;
            }

            filtered.forEach(snippet => {
                const card = document.createElement("div");
                card.className = "snippet-card";

                const tagBadges = snippet.tags.map(t => `<span class="snippet-tag">#${t}</span>`).join(" ");

                card.innerHTML = `
                    <div class="snippet-header">
                        <span class="snippet-category-badge cat-${snippet.category}">${snippet.category.toUpperCase()}</span>
                        <h3 class="snippet-title">${snippet.title}</h3>
                    </div>
                    <p class="snippet-desc">${snippet.description}</p>
                    <div class="snippet-tags">${tagBadges}</div>
                    <div class="snippet-code-preview">
                        <pre><code>${escapeHtml(snippet.code)}</code></pre>
                    </div>
                    <div class="snippet-actions">
                        <button class="btn btn-sm btn-primary btn-copy-snippet" data-id="${snippet.id}">
                            📋 Copiar Código
                        </button>
                        <button class="btn btn-sm btn-secondary btn-download-snippet" data-id="${snippet.id}">
                            💾 Baixar .BAS
                        </button>
                    </div>
                `;

                container.appendChild(card);
            });

            // Eventos de clique nos botões dos cards
            container.querySelectorAll(".btn-copy-snippet").forEach(btn => {
                btn.addEventListener("click", () => {
                    const id = btn.dataset.id;
                    const item = VBA_SNIPPETS.find(s => s.id === id);
                    if (item) copyToClipboard(item.code);
                });
            });

            container.querySelectorAll(".btn-download-snippet").forEach(btn => {
                btn.addEventListener("click", () => {
                    const id = btn.dataset.id;
                    const item = VBA_SNIPPETS.find(s => s.id === id);
                    if (item) downloadBasFile(item.code, `M_${item.id.replace(/-/g, "_")}`);
                });
            });
        }

        // Filtro por categorias
        categoryPills.forEach(pill => {
            pill.addEventListener("click", () => {
                categoryPills.forEach(p => p.classList.remove("active"));
                pill.classList.add("active");
                state.activeSnippetCategory = pill.dataset.cat;
                renderSnippets();
            });
        });

        searchInput?.addEventListener("input", renderSnippets);

        // Download da biblioteca completa em um único .BAS
        document.getElementById("btn-download-all-snippets")?.addEventListener("click", () => {
            let masterCode = `Attribute VB_Name = "M_VBA_MasterLibrary"\nOption Explicit\n\n' =============================================================\n' BIBLIOTECA COMPLETA DE MACROS E FUNÇÕES VBA\n' Gerada por VBA Tools Studio\n' =============================================================\n\n`;
            VBA_SNIPPETS.forEach(s => {
                masterCode += `' -------------------------------------------------------------\n' ${s.title.toUpperCase()}\n' ${s.description}\n' -------------------------------------------------------------\n${s.code}\n\n`;
            });
            downloadBasFile(masterCode, "M_VBA_MasterLibrary");
        });

        // Renderização inicial
        renderSnippets();
    }

    // -------------------------------------------------------------
    // 6. FORMATADOR E LIMPADOR DE CÓDIGO
    // -------------------------------------------------------------
    function initFormatter() {
        const inputCode = document.getElementById("formatter-input");
        const btnIndent = document.getElementById("btn-format-indent");
        const btnAddLines = document.getElementById("btn-format-add-lines");
        const btnRemoveLines = document.getElementById("btn-format-remove-lines");
        const btnKeywords = document.getElementById("btn-format-keywords");
        const btnCleanBlanks = document.getElementById("btn-format-clean-blanks");
        const btnToggleComments = document.getElementById("btn-format-toggle-comments");
        const btnOptionExplicit = document.getElementById("btn-format-option-explicit");
        const btnCopy = document.getElementById("btn-format-copy");
        const btnDownload = document.getElementById("btn-format-download");

        if (!inputCode) return;

        btnIndent?.addEventListener("click", () => {
            inputCode.value = VbaFormatter.format(inputCode.value, 4);
            showToast("Código indentado com sucesso!");
        });

        btnAddLines?.addEventListener("click", () => {
            inputCode.value = VbaFormatter.addLineNumbers(inputCode.value, 10);
            showToast("Números de linha adicionados!");
        });

        btnRemoveLines?.addEventListener("click", () => {
            inputCode.value = VbaFormatter.removeLineNumbers(inputCode.value);
            showToast("Números de linha removidos!");
        });

        btnKeywords?.addEventListener("click", () => {
            inputCode.value = VbaFormatter.standardizeKeywords(inputCode.value);
            showToast("Palavras-chave padronizadas!");
        });

        btnCleanBlanks?.addEventListener("click", () => {
            inputCode.value = VbaFormatter.cleanExcessBlankLines(inputCode.value);
            showToast("Linhas em branco limpas!");
        });

        btnToggleComments?.addEventListener("click", () => {
            inputCode.value = VbaFormatter.toggleComments(inputCode.value);
            showToast("Comentários alternados!");
        });

        btnOptionExplicit?.addEventListener("click", () => {
            inputCode.value = VbaFormatter.ensureOptionExplicit(inputCode.value);
            showToast("Option Explicit inserido!");
        });

        btnCopy?.addEventListener("click", () => {
            copyToClipboard(inputCode.value);
        });

        btnDownload?.addEventListener("click", () => {
            downloadBasFile(inputCode.value, "M_CodigoFormatado");
        });
    }

    // -------------------------------------------------------------
    // 7. ASSISTENTE INTELIGENTE (PROMPT PARA VBA)
    // -------------------------------------------------------------
    function initAssistant() {
        const promptInput = document.getElementById("assistant-prompt");
        const btnGenerate = document.getElementById("btn-assistant-generate");
        const outputTitle = document.getElementById("assistant-result-title");
        const outputDesc = document.getElementById("assistant-result-desc");
        const outputCode = document.getElementById("assistant-code-output");
        const promptPills = document.querySelectorAll(".prompt-pill");

        function executeAssistant(text) {
            if (!text.trim()) return;
            const res = VbaAssistant.processPrompt(text);

            if (outputTitle) outputTitle.textContent = res.title;
            if (outputDesc) outputDesc.textContent = res.description;
            if (outputCode) outputCode.value = res.code;
        }

        btnGenerate?.addEventListener("click", () => {
            executeAssistant(promptInput?.value || "");
        });

        promptInput?.addEventListener("keydown", (e) => {
            if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                executeAssistant(promptInput.value);
            }
        });

        promptPills.forEach(pill => {
            pill.addEventListener("click", () => {
                const text = pill.dataset.prompt;
                if (promptInput) promptInput.value = text;
                executeAssistant(text);
            });
        });

        document.getElementById("btn-assistant-copy")?.addEventListener("click", () => {
            copyToClipboard(outputCode?.value);
        });

        document.getElementById("btn-assistant-download")?.addEventListener("click", () => {
            downloadBasFile(outputCode?.value, "M_MacroAssistente");
        });
    }

    // -------------------------------------------------------------
    // 8. UTILITÁRIOS: CLIPBOARD E DOWNLOAD .BAS
    // -------------------------------------------------------------
    function copyToClipboard(text) {
        if (!text) {
            showToast("Nada para copiar!");
            return;
        }
        navigator.clipboard.writeText(text).then(() => {
            showToast("Código copiado para a Área de Transferência!");
        }).catch(() => {
            // Fallback
            const ta = document.createElement("textarea");
            ta.value = text;
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
            showToast("Código copiado!");
        });
    }

    function downloadBasFile(code, moduleName = "M_VbaTools") {
        if (!code) {
            showToast("Nenhum código para exportar!");
            return;
        }

        // Garante cabeçalho padrão de módulo VBA .bas
        let basContent = "";
        if (!code.includes("Attribute VB_Name")) {
            basContent = `Attribute VB_Name = "${moduleName}"\nOption Explicit\n\n${code}`;
        } else {
            basContent = code;
        }

        const blob = new Blob([basContent], { type: "text/plain;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${moduleName}.bas`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        showToast(`Arquivo ${moduleName}.bas baixado!`);
    }

    function showToast(message) {
        let toast = document.getElementById("vba-toast");
        if (!toast) {
            toast = document.createElement("div");
            toast.id = "vba-toast";
            toast.className = "toast-notification";
            document.body.appendChild(toast);
        }

        toast.textContent = message;
        toast.classList.add("show");

        setTimeout(() => {
            toast.classList.remove("show");
        }, 3000);
    }

    function escapeHtml(str) {
        return str
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }
});
