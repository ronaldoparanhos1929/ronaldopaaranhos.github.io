// ==============================================================================
// Geradores Visuais de Código VBA (AutomateExcel Style)
// ==============================================================================

const VbaGenerators = {
    // -------------------------------------------------------------
    // 1. GERADOR DE MSGBOX & INPUTBOX
    // -------------------------------------------------------------
    generateMsgBox(options) {
        const {
            type = "msgbox",
            prompt = "Deseja continuar com a operação?",
            title = "Confirmação do Sistema",
            buttons = "vbYesNo",
            icon = "vbQuestion",
            defaultButton = "vbDefaultButton1",
            modal = "",
            handleResponse = true,
            varName = "resposta"
        } = options;

        if (type === "inputbox") {
            const defaultText = options.defaultText || "";
            return `Sub ExemploInputBox()
    Dim ${varName} As String
    ${varName} = InputBox("${prompt.replace(/"/g, '""')}", "${title.replace(/"/g, '""')}", "${defaultText.replace(/"/g, '""')}")
    
    ' Verifica se o usuário clicou em Cancelar ou deixou em branco
    If StrPtr(${varName}) = 0 Then
        MsgBox "Operação cancelada pelo usuário.", vbExclamation, "Cancelado"
        Exit Sub
    ElseIf Len(Trim$(${varName})) = 0 Then
        MsgBox "Nenhum valor foi inserido.", vbExclamation, "Aviso"
        Exit Sub
    End If
    
    ' Prossegue com o valor fornecido
    MsgBox "Você digitou: " & ${varName}, vbInformation, "Resultado"
End Sub`;
        }

        // Monta a combinação de botões e ícones
        const parts = [buttons];
        if (icon && icon !== "none") parts.push(icon);
        if (defaultButton && defaultButton !== "vbDefaultButton1") parts.push(defaultButton);
        if (modal) parts.push(modal);
        const buttonsParam = parts.join(" + ");

        if (!handleResponse) {
            return `Sub ExibirMensagemSimples()
    MsgBox "${prompt.replace(/"/g, '""')}", ${buttonsParam}, "${title.replace(/"/g, '""')}"
End Sub`;
        }

        // Com tratamento de resposta estruturado
        let responseCode = "";
        if (buttons.includes("YesNoCancel")) {
            responseCode = `    Select Case ${varName}
        Case vbYes
            ' Código para o clique em SIM
            MsgBox "Você escolheu SIM.", vbInformation
            
        Case vbNo
            ' Código para o clique em NÃO
            MsgBox "Você escolheu NÃO.", vbInformation
            
        Case vbCancel
            ' Código para CANCELAR
            Exit Sub
    End Select`;
        } else if (buttons.includes("YesNo")) {
            responseCode = `    If ${varName} = vbYes Then
        ' Código caso o usuário clique em SIM
        MsgBox "Confirmado com sucesso!", vbInformation
    Else
        ' Código caso clique em NÃO
        MsgBox "Ação abortada.", vbExclamation
        Exit Sub
    End If`;
        } else if (buttons.includes("OKCancel")) {
            responseCode = `    If ${varName} = vbOK Then
        ' Código caso clique em OK
        ' Continuar processamento...
    Else
        ' Código caso clique em Cancelar
        Exit Sub
    End If`;
        } else {
            responseCode = `    ' O usuário clicou no botão da caixa de diálogo`;
        }

        return `Sub ExibirDialogoComResposta()
    Dim ${varName} As VbMsgBoxResult
    
    ${varName} = MsgBox("${prompt.replace(/"/g, '""')}", _
                 ${buttonsParam}, _
                 "${title.replace(/"/g, '""')}")
                 
${responseCode}
End Sub`;
    },

    // -------------------------------------------------------------
    // 2. GERADOR DE LOOPS E ESTRUTURAS DE REPETIÇÃO
    // -------------------------------------------------------------
    generateLoop(options) {
        const {
            loopType = "for-each-cell",
            varName = "cell",
            sheetName = "Planilha1",
            column = "A",
            startRow = 2,
            endVal = "100",
            stepVal = "1",
            includeSpeed = true,
            includeProgress = true
        } = options;

        let speedHeader = "";
        let speedFooter = "";
        if (includeSpeed) {
            speedHeader = `    Application.ScreenUpdating = False\n    Application.Calculation = xlCalculationManual\n`;
            speedFooter = `    Application.ScreenUpdating = True\n    Application.Calculation = xlCalculationAutomatic\n    Application.StatusBar = False\n`;
        }

        switch (loopType) {
            case "for-each-cell":
                return `Sub PercorrerCelulas()
${speedHeader}    Dim ws As Worksheet
    Set ws = ThisWorkbook.Worksheets("${sheetName}")
    
    Dim ultLinha As Long
    ultLinha = ws.Cells(ws.Rows.Count, "${column}").End(xlUp).Row
    If ultLinha < ${startRow} Then Exit Sub
    
    Dim rngAlvo As Range, ${varName} As Range
    Set rngAlvo = ws.Range("${column}${startRow}:${column}" & ultLinha)
    
    For Each ${varName} In rngAlvo
        ' Exemplo de condição dentro da repetição:
        If ${varName}.Value2 <> "" Then
            ' Processar valor da célula
            ' ${varName}.Font.Bold = True
        End If
    Next ${varName}
    
${speedFooter}    MsgBox "Varredura concluída com sucesso!", vbInformation, "Loop Concluído"
End Sub`;

            case "for-i-to-n":
                const stepCode = stepVal !== "1" ? ` Step ${stepVal}` : "";
                let progressCode = "";
                if (includeProgress) {
                    progressCode = `        If i Mod 100 = 0 Then\n            Application.StatusBar = "Linha " & i & " de " & ultLinha\n            DoEvents\n        End If\n`;
                }
                return `Sub PercorrerLinhasPorIndice()
${speedHeader}    Dim ws As Worksheet
    Set ws = ThisWorkbook.Worksheets("${sheetName}")
    
    Dim ultLinha As Long
    ultLinha = ws.Cells(ws.Rows.Count, "${column}").End(xlUp).Row
    
    Dim i As Long
    For i = ${startRow} To ultLinha${stepCode}
${progressCode}        ' Acessando valores pela linha:
        Dim valor As Variant
        valor = ws.Cells(i, "${column}").Value2
        
        ' Condição de saída antecipada se necessário:
        ' If valor = "PARAR" Then Exit For
    Next i
    
${speedFooter}    MsgBox "Loop de linhas finalizado!", vbInformation
End Sub`;

            case "for-each-sheet":
                return `Sub PercorrerTodasAsPlanilhas()
    Dim ws As Worksheet
    Dim cont As Long: cont = 0
    
    For Each ws In ThisWorkbook.Worksheets
        ' Ignora planilhas ocultas se desejar:
        If ws.Visible = xlSheetVisible Then
            ' Processar cada aba
            ' Exemplo: ws.Range("A1").Value = "Atualizado"
            cont = cont + 1
        End If
    Next ws
    
    MsgBox "Foram processadas " & cont & " planilhas.", vbInformation
End Sub`;

            case "for-each-file":
                return `Sub PercorrerArquivosNaPasta()
    Dim fd As FileDialog
    Set fd = Application.FileDialog(msoFileDialogFolderPicker)
    fd.Title = "Selecione a Pasta para Processamento"
    If fd.Show <> -1 Then Exit Sub
    
    Dim caminhoPasta As String
    caminhoPasta = fd.SelectedItems(1) & Application.PathSeparator
    
    Dim nomeArquivo As String
    nomeArquivo = Dir$(caminhoPasta & "*.xlsx")
    
    Dim totalArquivos As Long: totalArquivos = 0
    Application.ScreenUpdating = False
    
    Do While Len(nomeArquivo) > 0
        Dim wb As Workbook
        Set wb = Workbooks.Open(caminhoPasta & nomeArquivo, ReadOnly:=True)
        
        ' Processar arquivo aberto...
        
        wb.Close SaveChanges:=False
        totalArquivos = totalArquivos + 1
        nomeArquivo = Dir$()
    Loop
    
    Application.ScreenUpdating = True
    MsgBox totalArquivos & " arquivos foram lidos com sucesso!", vbInformation
End Sub`;

            case "do-while":
                return `Sub LoopDoWhile()
    Dim ws As Worksheet: Set ws = ActiveSheet
    Dim linha As Long: linha = ${startRow}
    
    ' Continua executando enquanto a célula não estiver vazia
    Do While ws.Cells(linha, "${column}").Value2 <> ""
        ' Executar ação para cada linha...
        
        linha = linha + 1
    Loop
    
    MsgBox "Loop encerrado na linha " & linha, vbInformation
End Sub`;

            default:
                return "";
        }
    },

    // -------------------------------------------------------------
    // 3. GERADOR DE CÉLULAS E INTERVALOS (RANGES)
    // -------------------------------------------------------------
    generateRangeOp(options) {
        const {
            operation = "copy-values",
            sourceRange = "A2:D",
            targetSheet = "Destino",
            targetCell = "A2",
            colCheck = "A"
        } = options;

        switch (operation) {
            case "copy-values":
                return `Sub CopiarApenasValores()
    Dim wsOrigem As Worksheet, wsDestino As Worksheet
    Set wsOrigem = ThisWorkbook.Worksheets("Origem")
    Set wsDestino = ThisWorkbook.Worksheets("${targetSheet}")
    
    Dim ultLinha As Long
    ultLinha = wsOrigem.Cells(wsOrigem.Rows.Count, "${colCheck}").End(xlUp).Row
    If ultLinha < 2 Then Exit Sub
    
    ' Transferência direta de valores (sem usar Área de Transferência)
    Dim rngOrigem As Range, rngDestino As Range
    Set rngOrigem = wsOrigem.Range("${sourceRange}" & ultLinha)
    Set rngDestino = wsDestino.Range("${targetCell}").Resize(rngOrigem.Rows.Count, rngOrigem.Columns.Count)
    
    rngDestino.Value2 = rngOrigem.Value2
    MsgBox "Dados copiados como valores!", vbInformation
End Sub`;

            case "clear-contents":
                return `Sub LimparIntervaloPreservandoFormatos()
    Dim ws As Worksheet: Set ws = ActiveSheet
    Dim ultLinha As Long
    ultLinha = ws.Cells(ws.Rows.Count, "${colCheck}").End(xlUp).Row
    
    If ultLinha >= 2 Then
        ' Limpa apenas dados e fórmulas, mantendo bordas e cores
        ws.Range("${sourceRange}" & ultLinha).ClearContents
        MsgBox "Conteúdo limpo!", vbInformation
    End If
End Sub`;

            case "autofit":
                return `Sub AutoAjustarColunasELinhas()
    With ActiveSheet.UsedRange
        .EntireColumn.AutoFit
        .EntireRow.AutoFit
    End With
End Sub`;

            case "delete-blanks":
                return `Sub ExcluirLinhasVazias()
    Dim ws As Worksheet: Set ws = ActiveSheet
    Dim ultLinha As Long
    ultLinha = ws.Cells(ws.Rows.Count, "${colCheck}").End(xlUp).Row
    If ultLinha < 2 Then Exit Sub
    
    On Error Resume Next
    Dim rngVazias As Range
    Set rngVazias = ws.Range("${colCheck}2:${colCheck}" & ultLinha).SpecialCells(xlCellTypeBlanks)
    
    If Not rngVazias Is Nothing Then
        Application.ScreenUpdating = False
        rngVazias.EntireRow.Delete
        Application.ScreenUpdating = True
        MsgBox "Linhas vazias removidas!", vbInformation
    End If
    On Error GoTo 0
End Sub`;

            case "array-transfer":
                return `Sub TransferenciaUltraRapidaComMatriz()
    Dim ws As Worksheet: Set ws = ActiveSheet
    Dim ultLinha As Long: ultLinha = ws.Cells(ws.Rows.Count, "${colCheck}").End(xlUp).Row
    If ultLinha < 2 Then Exit Sub
    
    ' 1. Carrega dados para a RAM
    Dim matriz As Variant
    matriz = ws.Range("A2:C" & ultLinha).Value2
    
    ' 2. Processa os dados na memória (100x mais rápido)
    Dim r As Long
    For r = 1 To UBound(matriz, 1)
        ' Exemplo: Multiplicar coluna 2 por 1.10
        If IsNumeric(matriz(r, 2)) Then
            matriz(r, 2) = matriz(r, 2) * 1.1
        End If
    Next r
    
    ' 3. Despeja tudo de volta em uma única instrução
    ws.Range("A2:C" & ultLinha).Value2 = matriz
    MsgBox "Processamento concluído com alta performance!", vbInformation
End Sub`;

            default:
                return "";
        }
    },

    // -------------------------------------------------------------
    // 4. GERADOR DE E-MAILS OUTLOOK
    // -------------------------------------------------------------
    generateOutlook(options) {
        const {
            to = "destinatario@exemplo.com",
            cc = "",
            bcc = "",
            subject = "Relatório de Fechamento Mensal",
            bodyType = "html",
            includeTable = true,
            includeAttachment = true,
            action = "display"
        } = options;

        let tableHelper = "";
        let bodyCode = "";
        
        if (includeTable) {
            tableHelper = `
Function RangeParaHTML(ByVal rng As Range) As String
    Dim fso As Object, ts As Object, caminhoTemp As String, strHTML As String
    caminhoTemp = Environ$("temp") & "\\vba_email_" & Format$(Now, "ddmmyy_hhnnss") & ".htm"
    
    Dim pObj As PublishObject
    Set pObj = rng.Parent.Parent.PublishObjects.Add( _
        SourceType:=xlSourceRange, _
        Filename:=caminhoTemp, _
        Sheet:=rng.Parent.Name, _
        Source:=rng.Address, _
        HtmlType:=xlHtmlStatic)
    pObj.Publish True
    
    Set fso = CreateObject("Scripting.FileSystemObject")
    Set ts = fso.OpenTextFile(caminhoTemp, 1)
    strHTML = ts.ReadAll
    ts.Close
    On Error Resume Next: Kill caminhoTemp: On Error GoTo 0
    RangeParaHTML = strHTML
End Function
`;
            bodyCode = `        Dim strTabela As String
        strTabela = RangeParaHTML(ActiveSheet.Range("A1:E10"))
        
        .HTMLBody = "<p>Prezados,</p>" & _
                    "<p>Segue abaixo o resumo dos indicadores atualizados:</p>" & _
                    strTabela & _
                    "<p>Atenciosamente,<br><b>Controladoria</b></p>"`;
        } else {
            bodyCode = `        .HTMLBody = "<p>Olá,</p><p>Segue o relatório solicitado.</p><p>Atenciosamente,<br>Equipe</p>"`;
        }

        let attachCode = "";
        if (includeAttachment) {
            attachCode = `        ' Adiciona anexo (ex: pasta de trabalho ativa)
        .Attachments.Add ThisWorkbook.FullName\n`;
        }

        const actionCode = action === "send" ? ".Send" : ".Display";

        return `Sub EnviarEmailOutlook()
    On Error GoTo TratarErro
    
    Dim appOutlook As Object
    Dim itemEmail As Object
    
    ' Inicialização do Outlook via Late Binding (Sem necessidade de marcar referências)
    On Error Resume Next
    Set appOutlook = GetObject(, "Outlook.Application")
    If appOutlook Is Nothing Then
        Set appOutlook = CreateObject("Outlook.Application")
    End If
    On Error GoTo TratarErro
    
    If appOutlook Is Nothing Then
        MsgBox "Outlook não está instalado.", vbCritical
        Exit Sub
    End If
    
    Set itemEmail = appOutlook.CreateItem(0) ' 0 = olMailItem
    
    With itemEmail
        .To = "${to}"
        .CC = "${cc}"
        .BCC = "${bcc}"
        .Subject = "${subject}"
${bodyCode}
${attachCode}
        ${actionCode}
    End With
    
    Exit Sub
TratarErro:
    MsgBox "Erro ao enviar e-mail: " & Err.Description, vbCritical
End Sub${tableHelper}`;
    },

    // -------------------------------------------------------------
    // 5. GERADOR DE TRATAMENTO DE ERROS
    // -------------------------------------------------------------
    generateErrorHandling(options) {
        const {
            style = "complete",
            logToFile = true,
            useLineNumbers = true
        } = options;

        if (style === "simple") {
            return `Sub ProcedimentoComErroSimples()
    On Error GoTo TratarErro
    
    ' Seu código aqui...
    Dim res As Double
    res = 10 / 0 ' Simulação de erro proposital
    
    Exit Sub
TratarErro:
    MsgBox "Ocorreu um erro: " & Err.Description, vbCritical, "Erro " & Err.Number
End Sub`;
        }

        return `Sub ProcedimentoRobustoComLog()
${useLineNumbers ? "10    " : ""}On Error GoTo TratarErro
    
${useLineNumbers ? "20    " : ""}' Código do processo
${useLineNumbers ? "30    " : ""}Dim ws As Worksheet
${useLineNumbers ? "40    " : ""}Set ws = ActiveSheet
    
SaidaLimpa:
${useLineNumbers ? "50    " : ""}' Liberação de memória de objetos
${useLineNumbers ? "60    " : ""}Exit Sub

TratarErro:
${useLineNumbers ? "70    " : ""}Dim errNum As Long, errDesc As String, errLine As Long
${useLineNumbers ? "80    " : ""}errNum = Err.Number
${useLineNumbers ? "90    " : ""}errDesc = Err.Description
${useLineNumbers ? "100   " : ""}errLine = Erl ' Captura o número da linha exata onde ocorreu o erro
    
${useLineNumbers ? "110   " : ""}' Mensagem ao usuário
${useLineNumbers ? "120   " : ""}MsgBox "Falha durante o processamento:" & vbCrLf & vbCrLf & _
${useLineNumbers ? "130   " : ""}       "Linha: " & errLine & vbCrLf & _
${useLineNumbers ? "140   " : ""}       "Erro: " & errNum & " - " & errDesc, vbCritical, "Diagnóstico"
       
${useLineNumbers ? "150   " : ""}Resume SaidaLimpa
End Sub`;
    }
};
