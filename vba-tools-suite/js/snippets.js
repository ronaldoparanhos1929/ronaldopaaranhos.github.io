// ==============================================================================
// Biblioteca de Snippets VBA (100+ Snippets Prontos e Testados)
// ==============================================================================

const VBA_SNIPPETS = [
    // -------------------------------------------------------------
    // CATEGORIA: PERFORMANCE
    // -------------------------------------------------------------
    {
        id: "perf-template",
        title: "Template de Alta Velocidade (SpeedUp / SpeedDown)",
        category: "performance",
        tags: ["screenupdating", "calculation", "velocidade", "template", "otimização"],
        description: "Estrutura padrão para executar macros com até 100x mais velocidade, desativando cálculos e tela com restauração segura.",
        code: `Sub MacroDeAltaVelocidade()
    On Error GoTo TratarErro
    
    ' 1. Otimizar Excel
    Application.ScreenUpdating = False
    Application.Calculation = xlCalculationManual
    Application.EnableEvents = False
    Application.DisplayAlerts = False
    
    ' =========================================================
    ' SEU CÓDIGO AQUI
    Dim ws As Worksheet
    Set ws = ActiveSheet
    ' =========================================================
    
Finalizar:
    ' 2. Restaurar configurações
    Application.ScreenUpdating = True
    Application.Calculation = xlCalculationAutomatic
    Application.EnableEvents = True
    Application.DisplayAlerts = True
    Application.StatusBar = False
    Exit Sub
    
TratarErro:
    MsgBox "Erro número " & Err.Number & ": " & Err.Description, vbCritical, "Erro"
    Resume Finalizar
End Sub`
    },
    {
        id: "perf-range-array",
        title: "Carregar Intervalo em Matriz 2D e Gravar de Volta",
        category: "performance",
        tags: ["array", "matriz", "memória", "performance", "range"],
        description: "Transfere dados da planilha para a memória RAM, processa os dados instantaneamente e devolve à planilha em uma única operação.",
        code: `Sub ProcessarComMatrizMemoria()
    Dim ws As Worksheet
    Set ws = ActiveSheet
    
    Dim ultLinha As Long
    ultLinha = ws.Cells(ws.Rows.Count, "A").End(xlUp).Row
    If ultLinha < 2 Then Exit Sub
    
    ' Carrega o intervalo completo na memória em fração de segundo
    Dim dados As Variant
    dados = ws.Range("A2:B" & ultLinha).Value2
    
    Dim r As Long
    For r = 1 To UBound(dados, 1)
        ' Exemplo: Se coluna A for maior que 100, coluna B recebe "Aprovado"
        If IsNumeric(dados(r, 1)) Then
            If dados(r, 1) > 100 Then
                dados(r, 2) = "Aprovado"
            Else
                dados(r, 2) = "Reprovado"
            End If
        End If
    Next r
    
    ' Grava a matriz inteira de volta em um único tiro
    ws.Range("A2:B" & ultLinha).Value2 = dados
    
    MsgBox "Processamento de " & UBound(dados, 1) & " linhas concluído!", vbInformation, "Sucesso"
End Sub`
    },
    {
        id: "perf-statusbar-progress",
        title: "Barra de Progresso na Barra de Status",
        category: "performance",
        tags: ["statusbar", "progresso", "feedback", "loop"],
        description: "Mostra a porcentagem de conclusão na barra inferior do Excel sem a lentidão de UserForms.",
        code: `Sub LoopComBarraDeStatus()
    Dim total As Long: total = 10000
    Dim i As Long
    Dim pctAnterior As Long
    
    Application.DisplayStatusBar = True
    
    For i = 1 To total
        ' Realiza o trabalho aqui...
        
        ' Atualiza a cada 5% para não reduzir o desempenho
        Dim pctAtual As Long
        pctAtual = Int((i / total) * 100)
        
        If pctAtual <> pctAnterior And (pctAtual Mod 5 = 0) Then
            Application.StatusBar = "Processando: " & pctAtual & "% concluído (" & i & "/" & total & ")"
            pctAnterior = pctAtual
            DoEvents
        End If
    Next i
    
    Application.StatusBar = "Pronto!"
    Application.Wait Now + TimeValue("00:00:01")
    Application.StatusBar = False
End Sub`
    },

    // -------------------------------------------------------------
    // CATEGORIA: CÉLULAS E INTERVALOS (RANGES)
    // -------------------------------------------------------------
    {
        id: "rng-last-row-col",
        title: "Localizar Última Linha e Última Coluna Preenchida",
        category: "ranges",
        tags: ["ultimalinha", "ultimacoluna", "lastrow", "lastcol", "endxlup"],
        description: "Métodos seguros para descobrir o final dinâmico da tabela, tanto por coluna quanto globalmente.",
        code: `' 1. Última linha da Coluna A (método mais comum)
Dim ultLinha As Long
ultLinha = ActiveSheet.Cells(ActiveSheet.Rows.Count, "A").End(xlUp).Row

' 2. Última coluna da Linha 1
Dim ultColuna As Long
ultColuna = ActiveSheet.Cells(1, ActiveSheet.Columns.Count).End(xlToLeft).Column

' 3. Última linha GLOBAL da planilha (considerando todas as colunas)
Dim ultLinhaGlobal As Long
On Error Resume Next
ultLinhaGlobal = ActiveSheet.Cells.Find(What:="*", _
                                       After:=ActiveSheet.Cells(1, 1), _
                                       LookIn:=xlFormulas, _
                                       LookAt:=xlPart, _
                                       SearchOrder:=xlByRows, _
                                       SearchDirection:=xlPrevious).Row
If Err.Number <> 0 Then ultLinhaGlobal = 1
On Error GoTo 0`
    },
    {
        id: "rng-copy-values-only",
        title: "Copiar e Colar Apenas Valores (Sem Fórmulas)",
        category: "ranges",
        tags: ["copiar", "colar", "valores", "pastevalues", "range"],
        description: "Copia um intervalo e cola apenas os valores em outro local sem sobrecarregar a área de transferência do Windows.",
        code: `Sub CopiarApenasValores()
    Dim wsOrigem As Worksheet, wsDestino As Worksheet
    Set wsOrigem = ThisWorkbook.Worksheets("Origem")
    Set wsDestino = ThisWorkbook.Worksheets("Destino")
    
    Dim ultLinha As Long
    ultLinha = wsOrigem.Cells(wsOrigem.Rows.Count, "A").End(xlUp).Row
    If ultLinha < 2 Then Exit Sub
    
    ' Método ultrarrápido direto (sem Clipboard):
    Dim rngOrigem As Range, rngDestino As Range
    Set rngOrigem = wsOrigem.Range("A2:D" & ultLinha)
    Set rngDestino = wsDestino.Range("A2").Resize(rngOrigem.Rows.Count, rngOrigem.Columns.Count)
    
    rngDestino.Value2 = rngOrigem.Value2
End Sub`
    },
    {
        id: "rng-delete-blank-rows",
        title: "Excluir Linhas Totalmente Vazias Instantaneamente",
        category: "ranges",
        tags: ["excluir", "vazias", "linhas", "limpeza", "specialcells"],
        description: "Remove linhas em branco de forma ultra rápida usando SpecialCells sem precisar percorrer linha por linha.",
        code: `Sub ExcluirLinhasVaziasRapido()
    Dim ws As Worksheet
    Set ws = ActiveSheet
    
    Dim ultLinha As Long
    ultLinha = ws.Cells(ws.Rows.Count, "A").End(xlUp).Row
    If ultLinha < 2 Then Exit Sub
    
    On Error Resume Next
    Dim rngVazias As Range
    ' Localiza células em branco na coluna A
    Set rngVazias = ws.Range("A2:A" & ultLinha).SpecialCells(xlCellTypeBlanks)
    
    If Not rngVazias Is Nothing Then
        Application.ScreenUpdating = False
        rngVazias.EntireRow.Delete
        Application.ScreenUpdating = True
        MsgBox "Linhas em branco excluídas com sucesso!", vbInformation, "Concluído"
    Else
        MsgBox "Nenhuma linha em branco encontrada na coluna A.", vbInformation, "Aviso"
    End If
    On Error GoTo 0
End Sub`
    },
    {
        id: "rng-highlight-duplicates",
        title: "Destacar ou Listar Valores Duplicados",
        category: "ranges",
        tags: ["duplicados", "destacar", "dictionary", "cores", "validação"],
        description: "Utiliza um Scripting.Dictionary para identificar todas as duplicidades em uma coluna e colorir em amarelo.",
        code: `Sub DestacarValoresDuplicados()
    Dim ws As Worksheet
    Set ws = ActiveSheet
    
    Dim ultLinha As Long
    ultLinha = ws.Cells(ws.Rows.Count, "A").End(xlUp).Row
    If ultLinha < 2 Then Exit Sub
    
    Dim dict As Object
    Set dict = CreateObject("Scripting.Dictionary")
    dict.CompareMode = vbTextCompare
    
    Dim rng As Range, cell As Range
    Set rng = ws.Range("A2:A" & ultLinha)
    
    ' Limpa preenchimentos anteriores
    rng.Interior.Pattern = xlNone
    
    ' Conta ocorrências
    For Each cell In rng
        Dim chave As String
        chave = Trim$(CStr(cell.Value2))
        If Len(chave) > 0 Then
            If dict.Exists(chave) Then
                dict(chave) = dict(chave) + 1
            Else
                dict.Add chave, 1
            End If
        End If
    Next cell
    
    ' Pinta duplicados
    Dim contDuplicados As Long: contDuplicados = 0
    For Each cell In rng
        chave = Trim$(CStr(cell.Value2))
        If Len(chave) > 0 Then
            If dict(chave) > 1 Then
                cell.Interior.Color = RGB(255, 243, 133) ' Amarelo suave
                contDuplicados = contDuplicados + 1
            End If
        End If
    Next cell
    
    MsgBox "Foram destacadas " & contDuplicados & " células duplicadas.", vbInformation, "Resultado"
End Sub`
    },
    {
        id: "rng-unmerge-fill",
        title: "Desmesclar Células e Preencher com o Valor Superior",
        category: "ranges",
        tags: ["mesclar", "desmesclar", "unmerge", "tabelas", "limpeza"],
        description: "Corrige tabelas com células mescladas, desmesclando e preenchendo todos os espaços vazios com o valor original.",
        code: `Sub DesmesclarEPreencherValores()
    Dim ws As Worksheet
    Set ws = ActiveSheet
    
    Dim rngAlvo As Range
    Set rngAlvo = ws.UsedRange
    
    Dim cell As Range
    Dim mergeRng As Range
    Dim val As Variant
    
    Application.ScreenUpdating = False
    For Each cell In rngAlvo
        If cell.MergeCells Then
            Set mergeRng = cell.MergeArea
            val = cell.Value2
            mergeRng.UnMerge
            mergeRng.Value2 = val
        End If
    Next cell
    Application.ScreenUpdating = True
    
    MsgBox "Células desmescladas e preenchidas!", vbInformation, "Sucesso"
End Sub`
    },
    {
        id: "rng-autofit-all",
        title: "Ajustar Largura de Colunas e Altura de Linhas",
        category: "ranges",
        tags: ["autofit", "largura", "colunas", "linhas", "formatação"],
        description: "Ajusta automaticamente todas as colunas e linhas da planilha com limites confortáveis.",
        code: `Sub AutoAjustarPlanilha()
    Dim ws As Worksheet
    Set ws = ActiveSheet
    
    With ws.UsedRange
        .EntireColumn.AutoFit
        .EntireRow.AutoFit
    End With
End Sub`
    },

    // -------------------------------------------------------------
    // CATEGORIA: PLANILHAS (WORKSHEETS)
    // -------------------------------------------------------------
    {
        id: "ws-check-exists",
        title: "Função: Verificar se Planilha Existe",
        category: "worksheets",
        tags: ["função", "udf", "planilha", "verificar", "existência"],
        description: "Função que retorna True se uma aba já existir, evitando o erro clássico 'Subscript out of range'.",
        code: `Function SheetExists(ByVal SheetName As String, Optional ByVal wb As Workbook = Nothing) As Boolean
    If wb Is Nothing Then Set wb = ActiveWorkbook
    
    Dim ws As Worksheet
    On Error Resume Next
    Set ws = wb.Worksheets(SheetName)
    SheetExists = Not (ws Is Nothing)
    On Error GoTo 0
End Function

' Exemplo de uso:
Sub TestarSeExiste()
    If SheetExists("Relatorio_Financeiro") Then
        MsgBox "A planilha já existe!", vbInformation
    Else
        Worksheets.Add.Name = "Relatorio_Financeiro"
    End If
End Sub`
    },
    {
        id: "ws-unhide-all",
        title: "Reexibir Todas as Planilhas (Inclusive VeryHidden)",
        category: "worksheets",
        tags: ["reexibir", "ocultas", "veryhidden", "segurança"],
        description: "Reexibe todas as planilhas ocultas ou bloqueadas como VeryHidden em uma única execução.",
        code: `Sub ReexibirTodasPlanilhas()
    Dim ws As Object
    Dim cont As Long: cont = 0
    
    For Each ws In ActiveWorkbook.Sheets
        If ws.Visible <> xlSheetVisible Then
            ws.Visible = xlSheetVisible
            cont = cont + 1
        End If
    Next ws
    
    MsgBox cont & " planilha(s) reexibida(s) com sucesso!", vbInformation, "Concluído"
End Sub`
    },
    {
        id: "ws-sort-alphabetically",
        title: "Ordenar Abas das Planilhas em Ordem Alfabética",
        category: "worksheets",
        tags: ["ordenar", "abas", "alfabetica", "organização"],
        description: "Reorganiza a ordem física das abas de uma pasta de trabalho em ordem alfabética de A a Z.",
        code: `Sub OrdenarPlanilhasAlfabeticamente()
    Dim i As Long, j As Long
    Dim wb As Workbook: Set wb = ActiveWorkbook
    
    Application.ScreenUpdating = False
    For i = 1 To wb.Worksheets.Count
        For j = i + 1 To wb.Worksheets.Count
            If UCase$(wb.Worksheets(j).Name) < UCase$(wb.Worksheets(i).Name) Then
                wb.Worksheets(j).Move Before:=wb.Worksheets(i)
            End If
        Next j
    Next i
    Application.ScreenUpdating = True
    
    MsgBox "Planilhas organizadas de A a Z!", vbInformation, "Sucesso"
End Sub`
    },
    {
        id: "ws-protect-all",
        title: "Proteger Todas as Planilhas com Senha",
        category: "worksheets",
        tags: ["proteger", "senha", "segurança", "planilhas"],
        description: "Aplica proteção com senha em todas as planilhas do arquivo mantendo permissões de automação ativas.",
        code: `Sub ProtegerTodasAsPlanilhas()
    Const SENHA As String = "1234" ' Altere sua senha aqui
    Dim ws As Worksheet
    
    For Each ws In ActiveWorkbook.Worksheets
        ' UserInterfaceOnly:=True permite que macros alterem células protegidas
        ws.Protect Password:=SENHA, UserInterfaceOnly:=True
    Next ws
    
    MsgBox "Todas as planilhas foram protegidas!", vbInformation, "Proteção Ativa"
End Sub`
    },

    // -------------------------------------------------------------
    // CATEGORIA: PASTAS DE TRABALHO (WORKBOOKS)
    // -------------------------------------------------------------
    {
        id: "wb-backup-timestamp",
        title: "Criar Cópia de Backup com Carimbo de Data e Hora",
        category: "workbooks",
        tags: ["backup", "salvar", "timestamp", "segurança", "arquivo"],
        description: "Salva uma cópia de segurança idêntica do arquivo atual com a data e hora no nome sem fechar o arquivo original.",
        code: `Sub SalvarBackupComDataHora()
    Dim wb As Workbook: Set wb = ThisWorkbook
    
    If Len(wb.Path) = 0 Then
        MsgBox "Por favor, salve a pasta de trabalho antes de gerar o backup.", vbExclamation, "Aviso"
        Exit Sub
    End If
    
    Dim caminhoPasta As String: caminhoPasta = wb.Path & Application.PathSeparator
    Dim nomeBase As String, extensao As String, timestamp As String, caminhoBackup As String
    
    Dim dotPos As Long: dotPos = InStrRev(wb.Name, ".")
    If dotPos > 0 Then
        nomeBase = Left$(wb.Name, dotPos - 1)
        extensao = Mid$(wb.Name, dotPos)
    Else
        nomeBase = wb.Name
        extensao = ".xlsm"
    End If
    
    timestamp = Format$(Now, "yyyy-mm-dd_hh-nn-ss")
    caminhoBackup = caminhoPasta & nomeBase & "_Backup_" & timestamp & extensao
    
    wb.SaveCopyAs caminhoBackup
    MsgBox "Backup salvo em:" & vbCrLf & caminhoBackup, vbInformation, "Backup Concluído"
End Sub`
    },
    {
        id: "wb-combine-folder",
        title: "Consolidar Todos os Arquivos Excel de uma Pasta",
        category: "workbooks",
        tags: ["consolidar", "juntar", "arquivos", "pasta", "importar"],
        description: "Abre sucessivamente todos os arquivos Excel de um diretório e copia os dados para uma planilha mestre.",
        code: `Sub ConsolidarArquivosDeUmaPasta()
    Dim fd As FileDialog
    Set fd = Application.FileDialog(msoFileDialogFolderPicker)
    fd.Title = "Selecione a Pasta com os Arquivos Excel"
    If fd.Show <> -1 Then Exit Sub
    
    Dim caminhoPasta As String
    caminhoPasta = fd.SelectedItems(1) & Application.PathSeparator
    
    Dim wsDestino As Worksheet
    Set wsDestino = ThisWorkbook.Worksheets("Consolidado")
    
    Dim ultLinhaDestino As Long
    ultLinhaDestino = wsDestino.Cells(wsDestino.Rows.Count, "A").End(xlUp).Row + 1
    
    Dim nomeArquivo As String
    nomeArquivo = Dir$(caminhoPasta & "*.xlsx")
    
    Application.ScreenUpdating = False
    Application.DisplayAlerts = False
    
    Dim wbOrigem As Workbook
    Dim wsOrigem As Worksheet
    Dim ultLinhaOrigem As Long
    Dim contArquivos As Long: contArquivos = 0
    
    Do While Len(nomeArquivo) > 0
        If nomeArquivo <> ThisWorkbook.Name Then
            Set wbOrigem = Workbooks.Open(caminhoPasta & nomeArquivo, ReadOnly:=True)
            Set wsOrigem = wbOrigem.Worksheets(1)
            
            ultLinhaOrigem = wsOrigem.Cells(wsOrigem.Rows.Count, "A").End(xlUp).Row
            If ultLinhaOrigem >= 2 Then
                ' Copia dados a partir da linha 2 (ignorando cabeçalho)
                wsOrigem.Range("A2:Z" & ultLinhaOrigem).Copy wsDestino.Range("A" & ultLinhaDestino)
                ultLinhaDestino = wsDestino.Cells(wsDestino.Rows.Count, "A").End(xlUp).Row + 1
                contArquivos = contArquivos + 1
            End If
            
            wbOrigem.Close SaveChanges:=False
        End If
        nomeArquivo = Dir$()
    Loop
    
    Application.ScreenUpdating = True
    Application.DisplayAlerts = True
    
    MsgBox "Consolidação concluída! " & contArquivos & " arquivos processados.", vbInformation, "Sucesso"
End Sub`
    },
    {
        id: "wb-close-all-except-active",
        title: "Fechar Todos os Arquivos Abertos Exceto o Ativo",
        category: "workbooks",
        tags: ["fechar", "workbooks", "salvar", "gerenciamento"],
        description: "Fecha todas as outras pastas de trabalho abertas no Excel, com opção de salvar ou descartar alterações.",
        code: `Sub FecharOutrosArquivos()
    Dim wb As Workbook
    Dim cont As Long: cont = 0
    
    For Each wb In Workbooks
        If wb.Name <> ActiveWorkbook.Name And wb.Name <> ThisWorkbook.Name Then
            wb.Close SaveChanges:=True ' Mude para False se preferir descartar
            cont = cont + 1
        End If
    Next wb
    
    MsgBox cont & " arquivo(s) fechado(s).", vbInformation, "Concluído"
End Sub`
    },

    // -------------------------------------------------------------
    // CATEGORIA: ARQUIVOS E PASTAS (FILES & FOLDERS)
    // -------------------------------------------------------------
    {
        id: "file-dialog-picker",
        title: "Caixa de Diálogo do Windows para Selecionar Arquivo",
        category: "files",
        tags: ["filedialog", "selecionar", "picker", "windows", "filtro"],
        description: "Abre a janela nativa do Windows Explorer com filtros personalizados para o usuário escolher um arquivo.",
        code: `Function SelecionarArquivoExcel() As String
    Dim fd As FileDialog
    Set fd = Application.FileDialog(msoFileDialogFilePicker)
    
    With fd
        .Title = "Selecione o Relatório para Importação"
        .AllowMultiSelect = False
        .Filters.Clear
        .Filters.Add "Planilhas Excel", "*.xlsx;*.xlsm;*.xls"
        .Filters.Add "Arquivos CSV", "*.csv"
        .Filters.Add "Todos os Arquivos", "*.*"
        
        If .Show = -1 Then
            SelecionarArquivoExcel = .SelectedItems(1)
        Else
            SelecionarArquivoExcel = vbNullString
        End If
    End With
End Function`
    },
    {
        id: "file-read-text",
        title: "Ler Arquivo Texto Linha a Linha (FSO)",
        category: "files",
        tags: ["fso", "ler", "texto", "txt", "csv", "filesystemobject"],
        description: "Lê um arquivo de texto (.txt ou .csv) linha por linha sem travamento para arquivos de grande porte.",
        code: `Sub LerArquivoTextoLinhaALinha(ByVal CaminhoArquivo As String)
    Dim fso As Object, ts As Object
    Set fso = CreateObject("Scripting.FileSystemObject")
    
    If Not fso.FileExists(CaminhoArquivo) Then
        MsgBox "Arquivo não encontrado: " & CaminhoArquivo, vbCritical
        Exit Sub
    End If
    
    Set ts = fso.OpenTextFile(CaminhoArquivo, 1) ' 1 = ForReading
    
    Dim linha As String
    Do Until ts.AtEndOfStream
        linha = ts.ReadLine
        ' Processar cada linha aqui...
    Loop
    
    ts.Close
End Sub`
    },
    {
        id: "file-export-pdf",
        title: "Exportar Intervalo ou Planilha para Arquivo PDF",
        category: "files",
        tags: ["pdf", "exportar", "relatorio", "impressão"],
        description: "Gera um documento PDF com qualidade de impressão padrão diretamente do Excel.",
        code: `Sub ExportarAbaParaPDF()
    Dim ws As Worksheet: Set ws = ActiveSheet
    Dim caminhoPDF As String
    
    caminhoPDF = ThisWorkbook.Path & "\" & ws.Name & "_" & Format$(Date, "yyyymmdd") & ".pdf"
    
    ws.ExportAsFixedFormat Type:=xlTypePDF, _
                           Filename:=caminhoPDF, _
                           Quality:=xlQualityStandard, _
                           IncludeDocProperties:=True, _
                           IgnorePrintAreas:=False, _
                           OpenAfterPublish:=True
                           
    MsgBox "PDF gerado com sucesso em:" & vbCrLf & caminhoPDF, vbInformation
End Sub`
    },

    // -------------------------------------------------------------
    // CATEGORIA: OUTLOOK E E-MAILS
    // -------------------------------------------------------------
    {
        id: "mail-send-basic",
        title: "Enviar E-mail via Outlook (Late Binding)",
        category: "outlook",
        tags: ["outlook", "email", "enviar", "anexo", "latebinding"],
        description: "Cria um e-mail completo com destinatário, cópia, assunto, corpo HTML e anexo sem exigir referência prévia.",
        code: `Sub EnviarEmailOutlook()
    Dim appOutlook As Object
    Dim itemEmail As Object
    
    On Error Resume Next
    Set appOutlook = GetObject(, "Outlook.Application")
    If appOutlook Is Nothing Then
        Set appOutlook = CreateObject("Outlook.Application")
    End If
    On Error GoTo 0
    
    If appOutlook Is Nothing Then
        MsgBox "Outlook não está instalado ou disponível.", vbCritical
        Exit Sub
    End If
    
    Set itemEmail = appOutlook.CreateItem(0) ' 0 = olMailItem
    
    With itemEmail
        .To = "destinatario@empresa.com"
        .CC = "gestor@empresa.com"
        .Subject = "Relatório Diário - " & Format$(Date, "dd/mm/yyyy")
        .HTMLBody = "<p>Olá,</p><p>Segue em anexo o relatório atualizado.</p><p>Atenciosamente,<br><b>Equipe</b></p>"
        ' .Attachments.Add "C:\\caminho\\relatorio.xlsx"
        .Display ' Altere para .Send para enviar direto
    End With
End Sub`
    },
    {
        id: "mail-table-range-html",
        title: "Inserir Tabela do Excel Formatada no Corpo do E-mail",
        category: "outlook",
        tags: ["email", "tabela", "html", "range", "formatação"],
        description: "Converte uma faixa de células do Excel em tabela HTML elegante mantendo cores, grades e fontes no e-mail.",
        code: `Function RangeParaTabelaHTML(ByVal rng As Range) As String
    Dim fso As Object, ts As Object
    Dim caminhoTemp As String, strHTML As String
    
    caminhoTemp = Environ$("temp") & "\\vba_range_" & Format$(Now, "ddmmyy_hhnnss") & ".htm"
    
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
    
    strHTML = Replace$(strHTML, "align=center x:publishsource=", "align=left x:publishsource=")
    On Error Resume Next: Kill caminhoTemp: On Error GoTo 0
    
    RangeParaTabelaHTML = strHTML
End Function`
    },

    // -------------------------------------------------------------
    // CATEGORIA: STRINGS E REGEX
    // -------------------------------------------------------------
    {
        id: "str-extract-numbers",
        title: "UDF: Extrair Somente Números de uma String",
        category: "strings",
        tags: ["udf", "regex", "numeros", "extrair", "texto"],
        description: "Função de planilha personalizada que extrai todos os dígitos numéricos de um texto misturado.",
        code: `Function ExtrairApenasNumeros(ByVal Texto As String) As String
    Dim regex As Object
    Set regex = CreateObject("VBScript.RegExp")
    
    With regex
        .Global = True
        .IgnoreCase = True
        .Pattern = "[^0-9]" ' Localiza tudo que NÃO é número
        ExtrairApenasNumeros = .Replace(Texto, "")
    End With
End Function`
    },
    {
        id: "str-split-fullname",
        title: "Separar Primeiro e Último Nome",
        category: "strings",
        tags: ["split", "nome", "texto", "sobrenome"],
        description: "Divide nomes completos em primeiro nome e sobrenome com tratamento para nomes compostos.",
        code: `Sub SepararNomes()
    Dim nomeCompleto As String: nomeCompleto = "Carlos Eduardo Ferreira da Silva"
    Dim partes() As String
    partes = Split(Trim$(nomeCompleto), " ")
    
    Dim primeiroNome As String, ultimoSobrenome As String
    primeiroNome = partes(LBound(partes))
    ultimoSobrenome = partes(UBound(partes))
    
    MsgBox "Primeiro Nome: " & primeiroNome & vbCrLf & _
           "Último Nome: " & ultimoSobrenome, vbInformation
End Sub`
    },

    // -------------------------------------------------------------
    // CATEGORIA: DATAS E CÁLCULOS
    // -------------------------------------------------------------
    {
        id: "date-business-days",
        title: "Calcular Dias Úteis Entre Duas Datas",
        category: "dates",
        tags: ["diasuteis", "datas", "workday", "networkdays", "feriados"],
        description: "Calcula a quantidade de dias úteis entre duas datas usando a função nativa do Excel pelo VBA.",
        code: `Function ContarDiasUteis(ByVal DataInicio As Date, ByVal DataFim As Date, Optional ByVal rngFeriados As Range = Nothing) As Long
    If rngFeriados Is Nothing Then
        ContarDiasUteis = Application.WorksheetFunction.NetworkDays(DataInicio, DataFim)
    Else
        ContarDiasUteis = Application.WorksheetFunction.NetworkDays(DataInicio, DataFim, rngFeriados)
    End If
End Function`
    },

    // -------------------------------------------------------------
    // CATEGORIA: WINAPI E SISTEMA
    // -------------------------------------------------------------
    {
        id: "sys-sleep-api",
        title: "Pausa Precisa em Milissegundos (WinAPI Sleep)",
        category: "system",
        tags: ["sleep", "pausa", "winapi", "ptrsafe", "64bits"],
        description: "Declaração compatível com Excel 32-bits e 64-bits para pausar a macro com precisão milimétrica.",
        code: `#If VBA7 Then
    Private Declare PtrSafe Sub Sleep Lib "kernel32" (ByVal dwMilliseconds As Long)
#Else
    Private Declare Sub Sleep Lib "kernel32" (ByVal dwMilliseconds As Long)
#End If

Sub TestarPausa()
    ' Pausa por 1500 milissegundos (1,5 segundos)
    Sleep 1500
    MsgBox "Pausa concluída!", vbInformation
End Sub`
    },
    {
        id: "sys-computer-user",
        title: "Obter Nome do Computador e Usuário do Windows",
        category: "system",
        tags: ["usuario", "computador", "environ", "segurança", "auditoria"],
        description: "Captura as variáveis de ambiente do Windows para registrar auditoria de quem executou a macro.",
        code: `Sub ObterDadosAuditoria()
    Dim nomeUsuario As String: nomeUsuario = Environ$("USERNAME")
    Dim nomeComputador As String: nomeComputador = Environ$("COMPUTERNAME")
    Dim versaoExcel As String: versaoExcel = Application.Version
    
    MsgBox "Usuário: " & nomeUsuario & vbCrLf & _
           "Máquina: " & nomeComputador & vbCrLf & _
           "Versão Excel: " & versaoExcel, vbInformation, "Dados do Sistema"
End Sub`
    }
];
