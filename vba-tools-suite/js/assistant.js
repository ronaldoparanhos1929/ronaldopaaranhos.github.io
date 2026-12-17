// ==============================================================================
// Assistente Inteligente de Código VBA (Prompt em Linguagem Natural para VBA)
// ==============================================================================

const VbaAssistant = {
    // Templates de cenários frequentes mapeados por intenção e palavras-chave
    RECIPES: [
        {
            keywords: ["duplicad", "duplicat", "repetid", "destacar duplicados"],
            title: "Localizar e Destacar Valores Duplicados",
            description: "Analisa uma coluna inteira com Scripting.Dictionary e colore de amarelo as células repetidas.",
            generate(prompt) {
                return `Sub DestacarValoresDuplicados()
    On Error GoTo TratarErro
    
    Dim ws As Worksheet: Set ws = ActiveSheet
    Dim ultLinha As Long
    ultLinha = ws.Cells(ws.Rows.Count, "A").End(xlUp).Row
    If ultLinha < 2 Then Exit Sub
    
    Application.ScreenUpdating = False
    
    ' Utiliza Dictionary para identificar duplicidades com alta performance
    Dim dict As Object: Set dict = CreateObject("Scripting.Dictionary")
    dict.CompareMode = vbTextCompare
    
    Dim rng As Range, cell As Range
    Set rng = ws.Range("A2:A" & ultLinha)
    rng.Interior.Pattern = xlNone ' Limpa cores anteriores
    
    For Each cell In rng
        Dim chave As String: chave = Trim$(CStr(cell.Value2))
        If Len(chave) > 0 Then
            If dict.Exists(chave) Then
                dict(chave) = dict(chave) + 1
            Else
                dict.Add chave, 1
            End If
        End If
    Next cell
    
    Dim contDuplicados As Long: contDuplicados = 0
    For Each cell In rng
        chave = Trim$(CStr(cell.Value2))
        If Len(chave) > 0 Then
            If dict(chave) > 1 Then
                cell.Interior.Color = RGB(255, 235, 156) ' Amarelo suave
                contDuplicados = contDuplicados + 1
            End If
        End If
    Next cell
    
    Application.ScreenUpdating = True
    MsgBox "Varredura concluída! " & contDuplicados & " células duplicadas destacadas.", vbInformation, "Resultado"
    Exit Sub
    
TratarErro:
    Application.ScreenUpdating = True
    MsgBox "Erro: " & Err.Description, vbCritical
End Sub`;
            }
        },
        {
            keywords: ["filtrar", "copiar", "status", "pendente", "condiç", "criterio"],
            title: "Filtrar Linhas por Critério e Copiar para Outra Planilha",
            description: "Aplica autofiltro inteligente e transfere as linhas visíveis para uma planilha de destino.",
            generate(prompt) {
                return `Sub FiltrarECopiarDados()
    On Error GoTo TratarErro
    
    Dim wsOrigem As Worksheet, wsDestino As Worksheet
    Set wsOrigem = ThisWorkbook.Worksheets("BaseDados")
    Set wsDestino = ThisWorkbook.Worksheets("Filtrados")
    
    Dim ultLinhaOrigem As Long
    ultLinhaOrigem = wsOrigem.Cells(wsOrigem.Rows.Count, "A").End(xlUp).Row
    If ultLinhaOrigem < 2 Then Exit Sub
    
    Application.ScreenUpdating = False
    
    ' 1. Limpa dados anteriores na planilha de destino
    Dim ultLinhaDestino As Long
    ultLinhaDestino = wsDestino.Cells(wsDestino.Rows.Count, "A").End(xlUp).Row
    If ultLinhaDestino >= 2 Then
        wsDestino.Range("A2:Z" & ultLinhaDestino).ClearContents
    End If
    
    ' 2. Aplica filtro na coluna B por critério "Pendente"
    Dim rngTabela As Range
    Set rngTabela = wsOrigem.Range("A1:E" & ultLinhaOrigem)
    
    wsOrigem.AutoFilterMode = False
    rngTabela.AutoFilter Field:=2, Criteria1:="Pendente"
    
    ' 3. Copia apenas as células visíveis filtradas
    On Error Resume Next
    Dim rngVisivel As Range
    Set rngVisivel = wsOrigem.Range("A2:E" & ultLinhaOrigem).SpecialCells(xlCellTypeVisible)
    On Error GoTo TratarErro
    
    If Not rngVisivel Is Nothing Then
        rngVisivel.Copy wsDestino.Range("A2")
        MsgBox "Dados filtrados e copiados com sucesso!", vbInformation, "Concluído"
    Else
        MsgBox "Nenhum registro encontrado com o critério informado.", vbInformation, "Aviso"
    End If
    
    wsOrigem.AutoFilterMode = False
    Application.ScreenUpdating = True
    Exit Sub
    
TratarErro:
    Application.ScreenUpdating = True
    MsgBox "Erro ao filtrar dados: " & Err.Description, vbCritical
End Sub`;
            }
        },
        {
            keywords: ["email", "e-mail", "outlook", "anexo", "disparar", "enviar"],
            title: "Enviar E-mail para Cada Linha da Tabela (Mala Direta VBA)",
            description: "Percorre uma tabela com Nome, E-mail e Valores e envia ou exibe e-mails personalizados pelo Outlook.",
            generate(prompt) {
                return `Sub DispararEmailsEmLote()
    On Error GoTo TratarErro
    
    Dim ws As Worksheet: Set ws = ActiveSheet
    Dim ultLinha As Long
    ultLinha = ws.Cells(ws.Rows.Count, "A").End(xlUp).Row
    If ultLinha < 2 Then Exit Sub
    
    ' Inicializa o Outlook via Late Binding
    Dim appOutlook As Object, itemEmail As Object
    On Error Resume Next
    Set appOutlook = GetObject(, "Outlook.Application")
    If appOutlook Is Nothing Then
        Set appOutlook = CreateObject("Outlook.Application")
    End If
    On Error GoTo TratarErro
    
    If appOutlook Is Nothing Then
        MsgBox "Não foi possível conectar ao Microsoft Outlook.", vbCritical
        Exit Sub
    End If
    
    Dim r As Long
    Dim contEnviados As Long: contEnviados = 0
    
    ' Supondo colunas: A=Nome, B=Email, C=Valor, D=Status
    For r = 2 To ultLinha
        Dim nomeDest As String: nomeDest = Trim$(ws.Cells(r, "A").Value2)
        Dim emailDest As String: emailDest = Trim$(ws.Cells(r, "B").Value2)
        Dim valorDev As String: valorDev = FormatCurrency(ws.Cells(r, "C").Value2, 2)
        
        If Len(emailDest) > 0 And InStr(emailDest, "@") > 0 Then
            Set itemEmail = appOutlook.CreateItem(0)
            
            With itemEmail
                .To = emailDest
                .Subject = "Notificação de Atualização - " & nomeDest
                .HTMLBody = "<p>Olá, <b>" & nomeDest & "</b>,</p>" & _
                            "<p>Informamos que o valor registrado em nosso sistema é de <b>" & valorDev & "</b>.</p>" & _
                            "<p>Caso tenha dúvidas, responda a este e-mail.</p>" & _
                            "<p>Atenciosamente,<br><b>Equipe Financeira</b></p>"
                            
                ' .Attachments.Add "C:\\caminhos\\anexo.pdf"
                .Display ' Altere para .Send para envio direto sem pré-visualização
            End With
            
            ws.Cells(r, "D").Value2 = "Enviado em " & Format$(Now, "dd/mm/yyyy hh:nn")
            contEnviados = contEnviados + 1
        End If
    Next r
    
    MsgBox contEnviados & " e-mails preparados com sucesso!", vbInformation, "Concluído"
    Exit Sub
    
TratarErro:
    MsgBox "Erro no envio de e-mails: " & Err.Description, vbCritical
End Sub`;
            }
        },
        {
            keywords: ["backup", "salvar", "timestamp", "data e hora", "copia de seguranca"],
            title: "Criar Backup Automático com Timestamp no Nome",
            description: "Salva uma cópia exata do arquivo na pasta de backups com a data e hora atual no nome.",
            generate(prompt) {
                return `Sub CriarBackupAutomatico()
    Dim wb As Workbook: Set wb = ThisWorkbook
    
    If Len(wb.Path) = 0 Then
        MsgBox "O arquivo precisa estar salvo antes de gerar o backup.", vbExclamation
        Exit Sub
    End If
    
    Dim caminhoPasta As String
    caminhoPasta = wb.Path & Application.PathSeparator & "Backups" & Application.PathSeparator
    
    ' Cria a pasta Backups se ela ainda não existir
    If Len(Dir$(caminhoPasta, vbDirectory)) = 0 Then
        MkDir caminhoPasta
    End If
    
    Dim timestamp As String
    timestamp = Format$(Now, "yyyy-mm-dd_hh-nn-ss")
    
    Dim nomeArquivo As String
    Dim dotPos As Long: dotPos = InStrRev(wb.Name, ".")
    Dim nomeBase As String: nomeBase = Left$(wb.Name, dotPos - 1)
    Dim extensao As String: extensao = Mid$(wb.Name, dotPos)
    
    Dim caminhoBackup As String
    caminhoBackup = caminhoPasta & nomeBase & "_BKP_" & timestamp & extensao
    
    wb.SaveCopyAs caminhoBackup
    MsgBox "Backup salvo com sucesso em:" & vbCrLf & caminhoBackup, vbInformation, "Backup Realizado"
End Sub`;
            }
        },
        {
            keywords: ["consolidar", "juntar", "pastas", "arquivos", "combinar"],
            title: "Consolidar Todas as Planilhas de Vários Arquivos em Uma Aba",
            description: "Varre uma pasta selecionada, abre cada arquivo Excel e junta os dados em uma única base consolidada.",
            generate(prompt) {
                return `Sub ConsolidarArquivosDaPasta()
    Dim fd As FileDialog
    Set fd = Application.FileDialog(msoFileDialogFolderPicker)
    fd.Title = "Selecione a Pasta com os Arquivos a Consolidar"
    If fd.Show <> -1 Then Exit Sub
    
    Dim caminhoPasta As String: caminhoPasta = fd.SelectedItems(1) & Application.PathSeparator
    Dim wsDestino As Worksheet: Set wsDestino = ThisWorkbook.Worksheets("Consolidado")
    
    Dim ultLinhaDestino As Long
    ultLinhaDestino = wsDestino.Cells(wsDestino.Rows.Count, "A").End(xlUp).Row + 1
    
    Dim nomeArquivo As String: nomeArquivo = Dir$(caminhoPasta & "*.xlsx")
    
    Application.ScreenUpdating = False
    Application.DisplayAlerts = False
    
    Dim contTotal As Long: contTotal = 0
    Do While Len(nomeArquivo) > 0
        If nomeArquivo <> ThisWorkbook.Name Then
            Dim wbOrigem As Workbook
            Set wbOrigem = Workbooks.Open(caminhoPasta & nomeArquivo, ReadOnly:=True)
            
            Dim wsOrigem As Worksheet: Set wsOrigem = wbOrigem.Worksheets(1)
            Dim ultLinhaOrigem As Long
            ultLinhaOrigem = wsOrigem.Cells(wsOrigem.Rows.Count, "A").End(xlUp).Row
            
            If ultLinhaOrigem >= 2 Then
                ' Copia dados a partir da linha 2
                wsOrigem.Range("A2:Z" & ultLinhaOrigem).Copy wsDestino.Range("A" & ultLinhaDestino)
                ultLinhaDestino = wsDestino.Cells(wsDestino.Rows.Count, "A").End(xlUp).Row + 1
                contTotal = contTotal + 1
            End If
            
            wbOrigem.Close SaveChanges:=False
        End If
        nomeArquivo = Dir$()
    Loop
    
    Application.ScreenUpdating = True
    Application.DisplayAlerts = True
    MsgBox "Consolidação concluída! " & contTotal & " arquivos combinados.", vbInformation, "Sucesso"
End Sub`;
            }
        },
        {
            keywords: ["excluir", "linhas vazias", "limpar vazias", "deletar brancos"],
            title: "Excluir Linhas Vazias de Forma Ultrarrápida",
            description: "Localiza e elimina linhas em branco sem necessidade de percorrer célula por célula.",
            generate(prompt) {
                return `Sub ExcluirLinhasEmBrancoRapido()
    Dim ws As Worksheet: Set ws = ActiveSheet
    Dim ultLinha As Long
    ultLinha = ws.Cells(ws.Rows.Count, "A").End(xlUp).Row
    If ultLinha < 2 Then Exit Sub
    
    On Error Resume Next
    Dim rngVazias As Range
    Set rngVazias = ws.Range("A2:A" & ultLinha).SpecialCells(xlCellTypeBlanks)
    
    If Not rngVazias Is Nothing Then
        Application.ScreenUpdating = False
        rngVazias.EntireRow.Delete
        Application.ScreenUpdating = True
        MsgBox "Todas as linhas vazias foram excluídas!", vbInformation, "Limpeza Concluída"
    Else
        MsgBox "Nenhuma linha em branco encontrada na coluna A.", vbInformation, "Aviso"
    End If
    On Error GoTo 0
End Sub`;
            }
        },
        {
            keywords: ["numeros", "extrair", "apenas numeros", "so numeros", "regex"],
            title: "UDF: Extrair Somente Números de um Texto",
            description: "Cria uma função personalizada do Excel =ExtrairNumeros(A1) usando Expressões Regulares (RegEx).",
            generate(prompt) {
                return `Function ExtrairNumeros(ByVal Texto As String) As String
    ' Pode ser usada diretamente na planilha como =ExtrairNumeros(A1)
    Dim regex As Object
    Set regex = CreateObject("VBScript.RegExp")
    
    With regex
        .Global = True
        .IgnoreCase = True
        .Pattern = "[^0-9]" ' Substitui qualquer caractere que não seja número de 0 a 9
        ExtrairNumeros = .Replace(Texto, "")
    End With
End Function`;
            }
        }
    ],

    // Analisa a solicitação do usuário e retorna o código VBA mais adequado
    processPrompt(userPrompt) {
        if (!userPrompt || !userPrompt.trim()) {
            return {
                title: "Exemplo Padrão",
                code: `' Digite sua necessidade acima e clique em Gerar VBA.`
            };
        }

        const normalized = userPrompt.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

        // Procura receita com maior pontuação de palavras-chave
        let bestMatch = null;
        let maxScore = 0;

        for (const recipe of this.RECIPES) {
            let score = 0;
            for (const kw of recipe.keywords) {
                const normKw = kw.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                if (normalized.includes(normKw)) {
                    score += kw.length;
                }
            }

            if (score > maxScore) {
                maxScore = score;
                bestMatch = recipe;
            }
        }

        if (bestMatch && maxScore > 0) {
            return {
                title: bestMatch.title,
                description: bestMatch.description,
                code: bestMatch.generate(userPrompt)
            };
        }

        // Caso não seja um cenário fixo, monta um gerador dinâmico inteligente
        return {
            title: "Macro Personalizada",
            description: "Código estruturado gerado a partir do seu pedido com tratamento de erro e boas práticas.",
            code: `Sub MacroPersonalizada()
    On Error GoTo TratarErro
    
    ' 1. Otimização de Performance
    Application.ScreenUpdating = False
    Application.Calculation = xlCalculationManual
    Application.EnableEvents = False
    
    ' 2. Declaração e Inicialização de Variáveis
    Dim ws As Worksheet
    Set ws = ActiveSheet
    
    Dim ultLinha As Long
    ultLinha = ws.Cells(ws.Rows.Count, "A").End(xlUp).Row
    
    ' ==============================================================
    ' Lógica solicitada: "${userPrompt.replace(/"/g, '""')}"
    ' ==============================================================
    Dim i As Long
    For i = 2 To ultLinha
        Dim valor As Variant
        valor = ws.Cells(i, "A").Value2
        
        ' Exemplo de condição:
        If valor <> "" Then
            ' ws.Cells(i, "B").Value2 = "Processado"
        End If
    Next i
    
Finalizar:
    ' 3. Restauração Segura das Configurações
    Application.ScreenUpdating = True
    Application.Calculation = xlCalculationAutomatic
    Application.EnableEvents = True
    MsgBox "Macro executada com sucesso!", vbInformation, "Concluído"
    Exit Sub
    
TratarErro:
    Application.ScreenUpdating = True
    Application.Calculation = xlCalculationAutomatic
    Application.EnableEvents = True
    MsgBox "Erro número " & Err.Number & ": " & Err.Description, vbCritical, "Erro"
    Resume Finalizar
End Sub`
        };
    }
};
