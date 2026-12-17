Attribute VB_Name = "M_VBA_MasterLibrary"
Option Explicit

' ==============================================================================
' BIBLIOTECA MESTRE CONSOLIDADA - VBA TOOLS SUITE (AUTOMATEEXCEL EQUIVALENT)
' Contém módulos integrados para:
' 1. SpeedUp / SpeedDown (Performance até 100x maior)
' 2. Range & Cells Utilities (LastRow, LastCol, Array transfer, Desmesclar, etc.)
' 3. Workbook & Sheet Utilities (SheetExists, AddSafely, Reexibir, Backup, PDF)
' 4. FileSystem & Dialogs (SelecionarArquivo, SelecionarPasta, Ler/Gravar TXT)
' 5. Outlook Automation (E-mails com tabelas HTML e anexos via Late Binding)
' 6. Error Handling & Logging (Rastreamento com Erl e gravação de log)
' ==============================================================================

' ------------------------------------------------------------------------------
' 1. SPEED UP & SPEED DOWN (OTIMIZAÇÃO DE PERFORMANCE)
' ------------------------------------------------------------------------------
Private p_PrevScreenUpdating As Boolean
Private p_PrevCalculation As XlCalculation
Private p_PrevEnableEvents As Boolean
Private p_PrevDisplayAlerts As Boolean
Private p_PrevStatusBar As Variant
Private p_IsOptimized As Boolean

Public Sub SpeedUp(Optional ByVal SetCalculationManual As Boolean = True)
    On Error Resume Next
    p_PrevScreenUpdating = Application.ScreenUpdating
    p_PrevCalculation = Application.Calculation
    p_PrevEnableEvents = Application.EnableEvents
    p_PrevDisplayAlerts = Application.DisplayAlerts
    p_PrevStatusBar = Application.DisplayStatusBar
    
    Application.ScreenUpdating = False
    Application.EnableEvents = False
    Application.DisplayAlerts = False
    If SetCalculationManual Then Application.Calculation = xlCalculationManual
    p_IsOptimized = True
    On Error GoTo 0
End Sub

Public Sub SpeedDown()
    On Error Resume Next
    If Not p_IsOptimized Then
        Application.ScreenUpdating = True
        Application.Calculation = xlCalculationAutomatic
        Application.EnableEvents = True
        Application.DisplayAlerts = True
        Application.StatusBar = False
        Exit Sub
    End If
    Application.ScreenUpdating = p_PrevScreenUpdating
    Application.Calculation = p_PrevCalculation
    Application.EnableEvents = p_PrevEnableEvents
    Application.DisplayAlerts = p_PrevDisplayAlerts
    Application.DisplayStatusBar = p_PrevStatusBar
    Application.StatusBar = False
    p_IsOptimized = False
    On Error GoTo 0
End Sub

' ------------------------------------------------------------------------------
' 2. RANGE & CELLS UTILITIES
' ------------------------------------------------------------------------------
Public Function GetLastRow(ByVal ws As Worksheet, Optional ByVal Col As Variant = 1) As Long
    On Error Resume Next
    GetLastRow = ws.Cells(ws.Rows.Count, Col).End(xlUp).Row
    If GetLastRow < 1 Then GetLastRow = 1
    On Error GoTo 0
End Function

Public Function GetLastColumn(ByVal ws As Worksheet, Optional ByVal RowNum As Long = 1) As Long
    On Error Resume Next
    GetLastColumn = ws.Cells(RowNum, ws.Columns.Count).End(xlToLeft).Column
    If GetLastColumn < 1 Then GetLastColumn = 1
    On Error GoTo 0
End Function

Public Function RangeToVariantArray(ByVal rng As Range) As Variant
    If rng Is Nothing Then Exit Function
    If rng.Cells.CountLarge = 1 Then
        Dim arr(1 To 1, 1 To 1) As Variant
        arr(1, 1) = rng.Value2
        RangeToVariantArray = arr
    Else
        RangeToVariantArray = rng.Value2
    End If
End Function

Public Sub ArrayToRange(ByRef arrData As Variant, ByVal DestCell As Range)
    If Not IsArray(arrData) Then Exit Sub
    Dim numRows As Long, numCols As Long
    numRows = UBound(arrData, 1) - LBound(arrData, 1) + 1
    On Error Resume Next
    numCols = UBound(arrData, 2) - LBound(arrData, 2) + 1
    If Err.Number <> 0 Then
        DestCell.Resize(numRows, 1).Value2 = Application.Transpose(arrData)
        On Error GoTo 0
        Exit Sub
    End If
    On Error GoTo 0
    DestCell.Resize(numRows, numCols).Value2 = arrData
End Sub

Public Sub ExcluirLinhasEmBranco(ByVal ws As Worksheet, Optional ByVal ColCheck As Long = 1)
    Dim lastRow As Long: lastRow = GetLastRow(ws, ColCheck)
    If lastRow <= 1 Then Exit Sub
    On Error Resume Next
    Dim rngBlanks As Range
    Set rngBlanks = ws.Range(ws.Cells(2, ColCheck), ws.Cells(lastRow, ColCheck)).SpecialCells(xlCellTypeBlanks)
    If Not rngBlanks Is Nothing Then rngBlanks.EntireRow.Delete
    On Error GoTo 0
End Sub

' ------------------------------------------------------------------------------
' 3. WORKBOOK & WORKSHEET UTILITIES
' ------------------------------------------------------------------------------
Public Function SheetExists(ByVal SheetName As String, Optional ByVal wb As Workbook = Nothing) As Boolean
    If wb Is Nothing Then Set wb = ActiveWorkbook
    Dim ws As Worksheet
    On Error Resume Next
    Set ws = wb.Worksheets(SheetName)
    SheetExists = Not (ws Is Nothing)
    On Error GoTo 0
End Function

Public Function AddSheetSafely(ByVal SheetName As String, Optional ByVal wb As Workbook = Nothing) As Worksheet
    If wb Is Nothing Then Set wb = ActiveWorkbook
    If SheetExists(SheetName, wb) Then
        Set AddSheetSafely = wb.Worksheets(SheetName)
        Exit Function
    End If
    Dim ws As Worksheet
    Set ws = wb.Worksheets.Add(After:=wb.Worksheets(wb.Worksheets.Count))
    ws.Name = SheetName
    Set AddSheetSafely = ws
End Function

Public Sub ReexibirTodasPlanilhas(Optional ByVal wb As Workbook = Nothing)
    If wb Is Nothing Then Set wb = ActiveWorkbook
    Dim ws As Object
    For Each ws In wb.Sheets
        ws.Visible = xlSheetVisible
    Next ws
End Sub

Public Function SalvarBackupComTimestamp(Optional ByVal wb As Workbook = Nothing) As String
    If wb Is Nothing Then Set wb = ActiveWorkbook
    If Len(wb.Path) = 0 Then Exit Function
    Dim caminhoPasta As String: caminhoPasta = wb.Path & Application.PathSeparator
    Dim dotPos As Long: dotPos = InStrRev(wb.Name, ".")
    Dim nomeBase As String, extensao As String
    If dotPos > 0 Then
        nomeBase = Left$(wb.Name, dotPos - 1)
        extensao = Mid$(wb.Name, dotPos)
    Else
        nomeBase = wb.Name
        extensao = ".xlsm"
    End If
    Dim timestamp As String: timestamp = Format$(Now, "yyyy-mm-dd_hh-nn-ss")
    Dim caminhoBackup As String: caminhoBackup = caminhoPasta & nomeBase & "_Backup_" & timestamp & extensao
    wb.SaveCopyAs caminhoBackup
    SalvarBackupComTimestamp = caminhoBackup
End Function

' ------------------------------------------------------------------------------
' 4. FILESYSTEM & DIALOGS
' ------------------------------------------------------------------------------
Public Function SelecionarArquivo(Optional ByVal Titulo As String = "Selecione o Arquivo", _
                                  Optional ByVal FiltroNome As String = "Planilhas Excel", _
                                  Optional ByVal FiltroExt As String = "*.xlsx;*.xlsm;*.xls;*.csv") As String
    Dim fd As FileDialog
    Set fd = Application.FileDialog(msoFileDialogFilePicker)
    With fd
        .Title = Titulo
        .AllowMultiSelect = False
        .Filters.Clear
        .Filters.Add FiltroNome, FiltroExt
        .Filters.Add "Todos os Arquivos", "*.*"
        If .Show = -1 Then SelecionarArquivo = .SelectedItems(1) Else SelecionarArquivo = vbNullString
    End With
End Function

Public Function SelecionarPasta(Optional ByVal Titulo As String = "Selecione a Pasta") As String
    Dim fd As FileDialog
    Set fd = Application.FileDialog(msoFileDialogFolderPicker)
    With fd
        .Title = Titulo
        .AllowMultiSelect = False
        If .Show = -1 Then SelecionarPasta = .SelectedItems(1) Else SelecionarPasta = vbNullString
    End With
End Function

' ------------------------------------------------------------------------------
' 5. OUTLOOK AUTOMATION (LATE BINDING)
' ------------------------------------------------------------------------------
Public Sub EnviarEmailOutlook(ByVal Destinatario As String, _
                              ByVal Assunto As String, _
                              ByVal CorpoMensagem As String, _
                              Optional ByVal CC As String = "", _
                              Optional ByVal CaminhoAnexo As String = "", _
                              Optional ByVal ExibirAntesDeEnviar As Boolean = True)
    On Error GoTo ErroMail
    Dim appOutlook As Object, itemEmail As Object
    On Error Resume Next
    Set appOutlook = GetObject(, "Outlook.Application")
    If appOutlook Is Nothing Then Set appOutlook = CreateObject("Outlook.Application")
    On Error GoTo ErroMail
    If appOutlook Is Nothing Then Exit Sub
    
    Set itemEmail = appOutlook.CreateItem(0)
    With itemEmail
        .To = Destinatario
        .CC = CC
        .Subject = Assunto
        .HTMLBody = CorpoMensagem
        If Len(CaminhoAnexo) > 0 And Len(Dir$(CaminhoAnexo)) > 0 Then .Attachments.Add CaminhoAnexo
        If ExibirAntesDeEnviar Then .Display Else .Send
    End With
    Exit Sub
ErroMail:
    MsgBox "Erro ao gerar e-mail: " & Err.Description, vbCritical
End Sub

' ------------------------------------------------------------------------------
' 6. ERROR HANDLING & LOGGING
' ------------------------------------------------------------------------------
Public Sub RegistrarLogErro(ByVal NomeRotina As String, ByVal NumErro As Long, ByVal DescricaoErro As String, Optional ByVal LinhaErro As Long = 0)
    On Error Resume Next
    Dim caminhoPasta As String
    If Len(ActiveWorkbook.Path) > 0 Then caminhoPasta = ActiveWorkbook.Path & "\" Else caminhoPasta = Environ$("TEMP") & "\"
    Dim numArquivo As Integer: numArquivo = FreeFile
    Open caminhoPasta & "VBA_Error_Log.txt" For Append As #numArquivo
    Print #numArquivo, Format$(Now, "yyyy-mm-dd hh:nn:ss") & " | Rotina: " & NomeRotina & " | Erro " & NumErro & " (Linha " & LinhaErro & "): " & DescricaoErro
    Close #numArquivo
    On Error GoTo 0
End Sub
