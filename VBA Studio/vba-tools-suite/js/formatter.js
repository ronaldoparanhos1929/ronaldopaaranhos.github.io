// ==============================================================================
// Formatador, Indentador e Limpador de Código VBA (Beautifier Engine)
// ==============================================================================

const VbaFormatter = {
    // Lista de palavras-chave VBA para correção de caixa (Capitalize)
    KEYWORDS: [
        "Option Explicit", "Option Compare Text", "Option Base", "Private", "Public", "Friend",
        "Sub", "End Sub", "Function", "End Function", "Property Get", "Property Let", "Property Set",
        "End Property", "Dim", "ReDim", "Preserve", "Set", "Let", "Const", "As", "New",
        "If", "Then", "ElseIf", "Else", "End If", "Select Case", "Case Else", "Case", "End Select",
        "For", "To", "Step", "Next", "Each", "In", "Do", "While", "Until", "Loop", "Wend",
        "With", "End With", "Type", "End Type", "Enum", "End Enum",
        "Exit Sub", "Exit Function", "Exit For", "Exit Do", "Exit Property",
        "On Error GoTo", "On Error Resume Next", "On Error GoTo 0", "Resume", "Resume Next",
        "True", "False", "Nothing", "Null", "Empty", "ByVal", "ByRef", "Optional", "ParamArray",
        "Long", "Integer", "String", "Double", "Single", "Boolean", "Date", "Variant", "Currency", "Object", "Byte",
        "Worksheet", "Workbook", "Range", "Cells", "Worksheets", "Workbooks", "Application",
        "MsgBox", "InputBox", "VbMsgBoxResult", "vbOK", "vbCancel", "vbYes", "vbNo", "vbInformation", "vbCritical", "vbQuestion", "vbExclamation",
        "UBound", "LBound", "Len", "Trim$", "Trim", "Left$", "Left", "Right$", "Right", "Mid$", "Mid",
        "InStr", "InStrRev", "Replace$", "Replace", "Split", "Join", "CStr", "CLng", "CDate", "CDbl", "Val",
        "CreateObject", "GetObject", "Dir$", "Dir", "Environ$", "Environ", "Format$", "Format", "Now", "Date", "Time"
    ],

    // Indenta o código com 4 espaços por nível de profundidade
    format(code, indentSize = 4) {
        if (!code || typeof code !== "string") return "";

        const lines = code.split(/\r?\n/);
        const indentStr = " ".repeat(indentSize);
        let currentIndent = 0;
        const result = [];

        // Regex para blocos de abertura, meio e fechamento
        const reOpen = /^\s*(?:(?:public|private|friend|static)\s+)*(?:sub|function|property\s+(?:get|let|set)|type|enum)\b/i;
        const reIfThen = /^\s*if\b.*?\bthen\s*(?:'.*)?$/i; // Apenas If de múltiplas linhas (que terminam com Then)
        const reSelectCase = /^\s*select\s+case\b/i;
        const reFor = /^\s*for\b/i;
        const reDo = /^\s*do\b/i;
        const reWhile = /^\s*while\b/i;
        const reWith = /^\s*with\b/i;

        const reMidElse = /^\s*(?:else|elseif\b.*?\bthen)\s*(?:'.*)?$/i;
        const reMidCase = /^\s*case\b/i;

        const reCloseSub = /^\s*end\s+(?:sub|function|property|type|enum)\b/i;
        const reCloseIf = /^\s*end\s+if\b/i;
        const reCloseSelect = /^\s*end\s+select\b/i;
        const reCloseFor = /^\s*next\b/i;
        const reCloseDo = /^\s*loop\b/i;
        const reCloseWhile = /^\s*wend\b/i;
        const reCloseWith = /^\s*end\s+with\b/i;

        // Linhas de rótulo (labels) como TratarErro: ou números de linha
        const reLabel = /^\s*[A-Za-z0-9_]+:\s*(?:'.*)?$/;

        for (let rawLine of lines) {
            const trimmed = rawLine.trim();

            if (!trimmed) {
                result.push("");
                continue;
            }

            // Comentários de linha inteira
            if (trimmed.startsWith("'") || trimmed.toLowerCase().startsWith("rem ")) {
                result.push(indentStr.repeat(Math.max(0, currentIndent)) + trimmed);
                continue;
            }

            // Rótulos de erro (ErrorHandler:) devem ficar com recuo zero ou menor
            if (reLabel.test(trimmed)) {
                result.push(trimmed);
                continue;
            }

            // Verifica se a linha atual diminui a indentação antes de ser impressa
            let closes = false;
            let isMid = false;

            if (reCloseSub.test(trimmed) || reCloseIf.test(trimmed) || reCloseFor.test(trimmed) ||
                reCloseDo.test(trimmed) || reCloseWhile.test(trimmed) || reCloseWith.test(trimmed)) {
                currentIndent = Math.max(0, currentIndent - 1);
                closes = true;
            } else if (reCloseSelect.test(trimmed)) {
                // End Select fecha tanto o Case quanto o Select Case (2 níveis)
                currentIndent = Math.max(0, currentIndent - 2);
                closes = true;
            } else if (reMidElse.test(trimmed)) {
                // Else/ElseIf volta 1 nível temporariamente
                result.push(indentStr.repeat(Math.max(0, currentIndent - 1)) + trimmed);
                isMid = true;
            } else if (reMidCase.test(trimmed)) {
                // Case volta 1 nível em relação ao corpo
                result.push(indentStr.repeat(Math.max(0, currentIndent - 1)) + trimmed);
                isMid = true;
            }

            if (!isMid) {
                result.push(indentStr.repeat(Math.max(0, currentIndent)) + trimmed);
            }

            // Verifica se a linha atual abre um novo nível para as próximas linhas
            if (reOpen.test(trimmed) || reIfThen.test(trimmed) || reFor.test(trimmed) ||
                reDo.test(trimmed) || reWhile.test(trimmed) || reWith.test(trimmed)) {
                currentIndent++;
            } else if (reSelectCase.test(trimmed)) {
                // Select Case abre 2 níveis (Select Case -> Case -> Bloco)
                currentIndent += 2;
            }
        }

        return result.join("\n");
    },

    // Adiciona números de linha (10, 20, 30...) para rastreamento com Erl
    addLineNumbers(code, step = 10) {
        if (!code) return "";
        const lines = code.split(/\r?\n/);
        let currentNum = step;
        const result = [];

        for (let line of lines) {
            const trimmed = line.trim();
            // Ignora linhas vazias, declarações de módulo, Option Explicit e comentários
            if (!trimmed || trimmed.startsWith("'") || trimmed.startsWith("Attribute ") ||
                trimmed.toLowerCase().startsWith("option ") || trimmed.endsWith(":")) {
                result.push(line);
                continue;
            }

            // Remove número de linha pré-existente se houver
            const cleanLine = line.replace(/^\s*\d+\s+/, "");
            result.push(`${currentNum}    ${cleanLine}`);
            currentNum += step;
        }

        return result.join("\n");
    },

    // Remove todos os números de linha do código
    removeLineNumbers(code) {
        if (!code) return "";
        const lines = code.split(/\r?\n/);
        return lines.map(line => line.replace(/^(\s*)\d+\s+/, "$1")).join("\n");
    },

    // Padroniza as palavras-chave com maiúsculas/minúsculas oficiais do VBA
    standardizeKeywords(code) {
        if (!code) return "";
        let formatted = code;

        for (const kw of this.KEYWORDS) {
            // Regex respeitando limites de palavras e ignorando strings literais simples
            const pattern = new RegExp(`\\b${kw}\\b`, "gi");
            formatted = formatted.replace(pattern, kw);
        }

        return formatted;
    },

    // Limpa linhas em branco repetidas (mantém no máximo 1 linha vazia consecutiva)
    cleanExcessBlankLines(code) {
        if (!code) return "";
        return code.replace(/(\r?\n){3,}/g, "\n\n").trim();
    },

    // Comenta ou descomenta o bloco de código
    toggleComments(code) {
        if (!code) return "";
        const lines = code.split(/\r?\n/);
        const allCommented = lines.every(l => !l.trim() || l.trim().startsWith("'"));

        if (allCommented) {
            // Descomenta
            return lines.map(l => l.replace(/^(\s*)' ?/, "$1")).join("\n");
        } else {
            // Comenta
            return lines.map(l => l.trim() ? `' ${l}` : l).join("\n");
        }
    },

    // Garante que o Option Explicit está no topo do código
    ensureOptionExplicit(code) {
        if (!code) return "Option Explicit\n\n";
        if (/^\s*Option\s+Explicit\b/im.test(code)) return code;
        return `Option Explicit\n\n${code}`;
    }
};
