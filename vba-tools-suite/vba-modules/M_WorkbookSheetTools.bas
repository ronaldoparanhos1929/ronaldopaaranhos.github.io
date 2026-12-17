Attribute VB_Name = "M_WorkbookSheetTools"
Option Explicit

' ==============================================================================
' Módulo: M_WorkbookSheetTools
' Descrição: Utilitários para gerenciamento seguro de Pastas de Trabalho e Planilhas
' ==============================================================================

''' <summary>
''' Verifica se uma planilha com o nome especificado existe na pasta de trabalho.
''' </summary>
Public Function SheetExists(ByVal SheetName As String, Optional ByVal wb As Workbook = Nothing) As Boolean
    If wb Is Nothing Then Set wb = ActiveWorkbook
    
    Dim ws As Worksheet
    On Error Resume Next
    Set ws = wb.Worksheets(SheetName)
    SheetExists = Not (ws Is Nothing)
    On Error GoTo 0
End Function

''' <summary>
''' Cria uma nova planilha com nome especificado. Se já existir, pode retornar a existente ou criar com sufixo.
''' </summary>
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

''' <summary>
''' Reexibe todas as planilhas ocultas ou muito ocultas (VeryHidden).
''' </summary>
Public Sub ReexibirTodasPlanilhas(Optional ByVal wb As Workbook = Nothing)
    If wb Is Nothing Then Set wb = ActiveWorkbook
    
    Dim ws As Object
    For Each ws In wb.Sheets
        ws.Visible = xlSheetVisible
    Next ws
End Sub

''' <summary>
''' Protege todas as planilhas de uma pasta de trabalho com senha.
''' </summary>
Public Sub ProtegerTodasPlanilhas(ByVal Senha As String, Optional ByVal wb As Workbook = Nothing)
    If wb Is Nothing Then Set wb = ActiveWorkbook
    
    Dim ws As Worksheet
    For Each ws In wb.Worksheets
        ws.Protect Password:=Senha, UserInterfaceOnly:=True
    Next ws
End Sub

''' <summary>
''' Desprotege todas as planilhas de uma pasta de trabalho com senha.
''' </summary>
Public Sub DesprotegerTodasPlanilhas(ByVal Senha As String, Optional ByVal wb As Workbook = Nothing)
    If wb Is Nothing Then Set wb = ActiveWorkbook
    
    Dim ws As Worksheet
    For Each ws In wb.Worksheets
        On Error Resume Next
        ws.Unprotect Password:=Senha
        On Error GoTo 0
    Next ws
End Sub

''' <summary>
''' Ordena as abas das planilhas em ordem alfabética crescente.
''' </summary>
Public Sub OrdenarPlanilhasAlfabeticamente(Optional ByVal wb As Workbook = Nothing)
    If wb Is Nothing Then Set wb = ActiveWorkbook
    
    Dim i As Long, j As Long
    For i = 1 To wb.Worksheets.Count
        For j = i + 1 To wb.Worksheets.Count
            If UCase$(wb.Worksheets(j).Name) < UCase$(wb.Worksheets(i).Name) Then
                wb.Worksheets(j).Move Before:=wb.Worksheets(i)
            End If
        Next j
    Next i
End Sub

''' <summary>
''' Exporta uma planilha específica ou intervalo como arquivo PDF.
''' </summary>
Public Sub ExportarParaPDF(ByVal ws As Worksheet, ByVal CaminhoCompletoPDF As String, Optional ByVal AbrirAoConcluir As Boolean = False)
    On Error GoTo ErroPDF
    
    ws.ExportAsFixedFormat Type:=xlTypePDF, _
                           Filename:=CaminhoCompletoPDF, _
                           Quality:=xlQualityStandard, _
                           IncludeDocProperties:=True, _
                           IgnorePrintAreas:=False, _
                           OpenAfterPublish:=AbrirAoConcluir
    Exit Sub
    
ErroPDF:
    MsgBox "Falha ao exportar PDF: " & Err.Description, vbCritical, "Erro de Exportação"
End Sub

''' <summary>
''' Cria uma cópia de backup do arquivo ativo com carimbo de data e hora no nome.
''' </summary>
Public Function SalvarBackupComTimestamp(Optional ByVal wb As Workbook = Nothing) As String
    If wb Is Nothing Then Set wb = ActiveWorkbook
    
    If Len(wb.Path) = 0 Then
        MsgBox "A pasta de trabalho precisa ser salva antes de criar backup.", vbExclamation, "Aviso"
        Exit Function
    End If
    
    Dim caminhoPasta As String, nomeBase As String, extensao As String, timestamp As String, caminhoBackup As String
    caminhoPasta = wb.Path & Application.PathSeparator
    
    Dim dotPos As Long
    dotPos = InStrRev(wb.Name, ".")
    If dotPos > 0 Then
        nomeBase = Left$(wb.Name, dotPos - 1)
        extensao = Mid$(wb.Name, dotPos)
    Else
        nomeBase = wb.Name
        extensao = ".xlsx"
    End If
    
    timestamp = Format$(Now, "yyyy-mm-dd_hh-nn-ss")
    caminhoBackup = caminhoPasta & nomeBase & "_Backup_" & timestamp & extensao
    
    wb.SaveCopyAs caminhoBackup
    SalvarBackupComTimestamp = caminhoBackup
End Function
