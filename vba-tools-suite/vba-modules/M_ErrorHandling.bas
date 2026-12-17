Attribute VB_Name = "M_ErrorHandling"
Option Explicit

' ==============================================================================
' Módulo: M_ErrorHandling
' Descrição: Sistema robusto de tratamento de erros, diagnóstico e registro em log
' Suporta identificação de linha com Erl e gravação de histórico.
' ==============================================================================

''' <summary>
''' Registra uma ocorrência de erro em um arquivo de log na mesma pasta da planilha.
''' </summary>
Public Sub RegistrarLogErro(ByVal NomeRotina As String, _
                            ByVal NumErro As Long, _
                            ByVal DescricaoErro As String, _
                            Optional ByVal LinhaErro As Long = 0)
    On Error Resume Next
    
    Dim caminhoPasta As String
    If Len(ActiveWorkbook.Path) > 0 Then
        caminhoPasta = ActiveWorkbook.Path & "\"
    Else
        caminhoPasta = Environ$("TEMP") & "\"
    End If
    
    Dim caminhoArquivoLog As String
    caminhoArquivoLog = caminhoPasta & "VBA_Error_Log.txt"
    
    Dim numArquivo As Integer
    numArquivo = FreeFile
    
    Open caminhoArquivoLog For Append As #numArquivo
    Print #numArquivo, "---------------------------------------------------------"
    Print #numArquivo, "Data/Hora: " & Format$(Now, "yyyy-mm-dd hh:nn:ss")
    Print #numArquivo, "Rotina:    " & NomeRotina
    Print #numArquivo, "Erro Nº:   " & NumErro
    If LinhaErro > 0 Then
        Print #numArquivo, "Linha:     " & LinhaErro
    End If
    Print #numArquivo, "Mensagem:  " & DescricaoErro
    Print #numArquivo, "Usuário:   " & Environ$("USERNAME")
    Print #numArquivo, "Arquivo:   " & ActiveWorkbook.Name
    Close #numArquivo
    
    On Error GoTo 0
End Sub

''' <summary>
''' Template de procedimento seguro com numeração de linha e rastreamento de erro.
''' </summary>
Public Sub ProcedimentoComTratamentoCompleto()
10    On Error GoTo TratarErro
    
20    ' Código da sua macro
30    Dim x As Long, y As Long
40    x = 100
50    y = 200
    
SaidaSegura:
60    ' Limpeza de objetos aqui (Set obj = Nothing)
70    Exit Sub

TratarErro:
80    Dim errNum As Long, errDesc As String, errLine As Long
90    errNum = Err.Number
100   errDesc = Err.Description
110   errLine = Erl
    
120   ' Registra no arquivo de texto
130   RegistrarLogErro "ProcedimentoComTratamentoCompleto", errNum, errDesc, errLine
    
140   ' Mensagem amigável ao usuário
150   MsgBox "Ocorreu um erro durante o processamento:" & vbCrLf & vbCrLf & _
             "Rotina: ProcedimentoComTratamentoCompleto" & vbCrLf & _
             "Linha: " & errLine & vbCrLf & _
             "Erro " & errNum & ": " & errDesc, _
             vbCritical, "Erro de Execução"
             
160   Resume SaidaSegura
End Sub
