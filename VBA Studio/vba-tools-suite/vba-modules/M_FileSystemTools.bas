Attribute VB_Name = "M_FileSystemTools"
Option Explicit

' ==============================================================================
' Módulo: M_FileSystemTools
' Descrição: Diálogos de arquivos/pastas e manipulação via FileSystemObject e Dir()
' ==============================================================================

''' <summary>
''' Abre a caixa de diálogo do Windows para o usuário selecionar um ou múltiplos arquivos.
''' </summary>
Public Function SelecionarArquivo(Optional ByVal Titulo As String = "Selecione um Arquivo", _
                                  Optional ByVal FiltroNome As String = "Arquivos do Excel", _
                                  Optional ByVal FiltroExt As String = "*.xlsx;*.xlsm;*.xls;*.csv", _
                                  Optional ByVal PermitirMultiplos As Boolean = False) As Variant
    Dim fd As FileDialog
    Set fd = Application.FileDialog(msoFileDialogFilePicker)
    
    With fd
        .Title = Titulo
        .AllowMultiSelect = PermitirMultiplos
        .Filters.Clear
        .Filters.Add FiltroNome, FiltroExt
        .Filters.Add "Todos os Arquivos", "*.*"
        
        If .Show = -1 Then
            If PermitirMultiplos Then
                Dim arrArquivos() As String
                ReDim arrArquivos(1 To .SelectedItems.Count)
                Dim i As Long
                For i = 1 To .SelectedItems.Count
                    arrArquivos(i) = .SelectedItems(i)
                Next i
                SelecionarArquivo = arrArquivos
            Else
                SelecionarArquivo = .SelectedItems(1)
            End If
        Else
            SelecionarArquivo = False
        End If
    End With
End Function

''' <summary>
''' Abre a caixa de diálogo do Windows para o usuário selecionar uma pasta.
''' </summary>
Public Function SelecionarPasta(Optional ByVal Titulo As String = "Selecione uma Pasta") As String
    Dim fd As FileDialog
    Set fd = Application.FileDialog(msoFileDialogFolderPicker)
    
    With fd
        .Title = Titulo
        .AllowMultiSelect = False
        If .Show = -1 Then
            SelecionarPasta = .SelectedItems(1)
        Else
            SelecionarPasta = vbNullString
        End If
    End With
End Function

''' <summary>
''' Verifica se um arquivo existe no caminho informado.
''' </summary>
Public Function ArquivoExiste(ByVal CaminhoCompleto As String) As Boolean
    On Error Resume Next
    ArquivoExiste = (Len(Dir$(CaminhoCompleto, vbNormal Or vbReadOnly Or vbHidden Or vbSystem)) > 0)
    On Error GoTo 0
End Function

''' <summary>
''' Verifica se uma pasta existe.
''' </summary>
Public Function PastaExiste(ByVal CaminhoPasta As String) As Boolean
    On Error Resume Next
    Dim fso As Object
    Set fso = CreateObject("Scripting.FileSystemObject")
    PastaExiste = fso.FolderExists(CaminhoPasta)
    On Error GoTo 0
End Function

''' <summary>
''' Lê o conteúdo completo de um arquivo texto (TXT, CSV, JSON, LOG).
''' </summary>
Public Function LerArquivoTexto(ByVal CaminhoArquivo As String) As String
    If Not ArquivoExiste(CaminhoArquivo) Then Exit Function
    
    Dim fso As Object, ts As Object
    Set fso = CreateObject("Scripting.FileSystemObject")
    Set ts = fso.OpenTextFile(CaminhoArquivo, 1, False) ' 1 = ForReading
    
    LerArquivoTexto = ts.ReadAll
    ts.Close
End Function

''' <summary>
''' Escreve ou anexa texto a um arquivo físico.
''' </summary>
Public Sub EscreverArquivoTexto(ByVal CaminhoArquivo As String, ByVal Conteudo As String, Optional ByVal Anexar As Boolean = False)
    Dim fso As Object, ts As Object
    Set fso = CreateObject("Scripting.FileSystemObject")
    
    Dim modo As Long
    modo = IIf(Anexar, 8, 2) ' 8 = ForAppending, 2 = ForWriting
    
    Set ts = fso.OpenTextFile(CaminhoArquivo, modo, True)
    ts.WriteLine Conteudo
    ts.Close
End Sub

''' <summary>
''' Lista todos os arquivos de uma pasta em uma coleção ou matriz.
''' </summary>
Public Function ListarArquivosDaPasta(ByVal CaminhoPasta As String, Optional ByVal Padrao As String = "*.*") As Collection
    Dim col As New Collection
    Dim nomeArquivo As String
    
    If Right$(CaminhoPasta, 1) <> Application.PathSeparator Then
        CaminhoPasta = CaminhoPasta & Application.PathSeparator
    End If
    
    nomeArquivo = Dir$(CaminhoPasta & Padrao)
    Do While Len(nomeArquivo) > 0
        col.Add CaminhoPasta & nomeArquivo
        nomeArquivo = Dir$()
    Loop
    
    Set ListarArquivosDaPasta = col
End Function
