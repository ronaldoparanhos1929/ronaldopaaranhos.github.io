Attribute VB_Name = "M_RangeOperations"
Option Explicit

' ==============================================================================
' Módulo: M_RangeOperations
' Descrição: Utilitários essenciais para manipulação de células e intervalos (Ranges)
' Padrões de código recomendados para alta performance e segurança.
' ==============================================================================

''' <summary>
''' Retorna o número da última linha preenchida em uma coluna específica.
''' </summary>
Public Function GetLastRow(ByVal ws As Worksheet, Optional ByVal Col As Variant = 1) As Long
    On Error Resume Next
    GetLastRow = ws.Cells(ws.Rows.Count, Col).End(xlUp).Row
    If GetLastRow < 1 Then GetLastRow = 1
    On Error GoTo 0
End Function

''' <summary>
''' Retorna o número da última linha preenchida em qualquer lugar da planilha.
''' </summary>
Public Function GetGlobalLastRow(ByVal ws As Worksheet) As Long
    On Error Resume Next
    Dim rng As Range
    Set rng = ws.Cells.Find(What:="*", _
                           After:=ws.Cells(1, 1), _
                           LookIn:=xlFormulas, _
                           LookAt:=xlPart, _
                           SearchOrder:=xlByRows, _
                           SearchDirection:=xlPrevious, _
                           MatchCase:=False)
    If Not rng Is Nothing Then
        GetGlobalLastRow = rng.Row
    Else
        GetGlobalLastRow = 1
    End If
    On Error GoTo 0
End Function

''' <summary>
''' Retorna o número da última coluna preenchida em uma linha específica.
''' </summary>
Public Function GetLastColumn(ByVal ws As Worksheet, Optional ByVal RowNum As Long = 1) As Long
    On Error Resume Next
    GetLastColumn = ws.Cells(RowNum, ws.Columns.Count).End(xlToLeft).Column
    If GetLastColumn < 1 Then GetLastColumn = 1
    On Error GoTo 0
End Function

''' <summary>
''' Converte um Range inteiro em uma matriz Variant 2D (Processamento até 100x mais rápido que célula a célula).
''' </summary>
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

''' <summary>
''' Despeja uma matriz Variant 2D diretamente em uma célula de destino em uma única operação.
''' </summary>
Public Sub ArrayToRange(ByRef arrData As Variant, ByVal DestCell As Range)
    If Not IsArray(arrData) Then Exit Sub
    
    Dim numRows As Long, numCols As Long
    numRows = UBound(arrData, 1) - LBound(arrData, 1) + 1
    
    On Error Resume Next
    numCols = UBound(arrData, 2) - LBound(arrData, 2) + 1
    If Err.Number <> 0 Then
        ' Matriz unidimensional
        numCols = 1
        DestCell.Resize(numRows, 1).Value2 = Application.Transpose(arrData)
        On Error GoTo 0
        Exit Sub
    End If
    On Error GoTo 0
    
    DestCell.Resize(numRows, numCols).Value2 = arrData
End Sub

''' <summary>
''' Exclui todas as linhas totalmente vazias dentro de um intervalo ou na planilha ativa.
''' </summary>
Public Sub ExcluirLinhasEmBranco(ByVal ws As Worksheet, Optional ByVal ColCheck As Long = 1)
    Dim lastRow As Long
    lastRow = GetLastRow(ws, ColCheck)
    
    If lastRow <= 1 Then Exit Sub
    
    On Error Resume Next
    Dim rngBlanks As Range
    Set rngBlanks = ws.Range(ws.Cells(2, ColCheck), ws.Cells(lastRow, ColCheck)).SpecialCells(xlCellTypeBlanks)
    
    If Not rngBlanks Is Nothing Then
        rngBlanks.EntireRow.Delete
    End If
    On Error GoTo 0
End Sub

''' <summary>
''' Desmescla células mescladas e preenche todas as células resultantes com o valor original.
''' </summary>
Public Sub DesmesclarEPreencher(ByVal rngTarget As Range)
    Dim cell As Range
    Dim val As Variant
    Dim mergeRng As Range
    
    For Each cell In rngTarget
        If cell.MergeCells Then
            Set mergeRng = cell.MergeArea
            val = cell.Value2
            mergeRng.UnMerge
            mergeRng.Value2 = val
        End If
    Next cell
End Sub

''' <summary>
''' Ajusta largura de todas as colunas e altura de linhas com segurança.
''' </summary>
Public Sub AutoAjustarPlanilha(ByVal ws As Worksheet)
    ws.Cells.EntireColumn.AutoFit
    ws.Cells.EntireRow.AutoFit
End Sub
