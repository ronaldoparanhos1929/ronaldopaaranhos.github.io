Attribute VB_Name = "M_OutlookAutomation"
Option Explicit

' ==============================================================================
' Módulo: M_OutlookAutomation
' Descrição: Automação completa do Microsoft Outlook via Late Binding
' Funciona sem precisar marcar a biblioteca Outlook Object Library em Ferramentas > Referências.
' ==============================================================================

''' <summary>
''' Cria e exibe/envia um e-mail pelo Microsoft Outlook.
''' </summary>
Public Sub EnviarEmailOutlook(ByVal Destinatario As String, _
                              ByVal Assunto As String, _
                              ByVal CorpoMensagem As String, _
                              Optional ByVal CC As String = "", _
                              Optional ByVal CCO As String = "", _
                              Optional ByVal CaminhoAnexo As String = "", _
                              Optional ByVal ExibirAntesDeEnviar As Boolean = True, _
                              Optional ByVal IsCorpoHTML As Boolean = True)
    On Error GoTo TratarErro
    
    Dim appOutlook As Object
    Dim itemEmail As Object
    
    ' Obtém instância existente do Outlook ou inicializa uma nova
    On Error Resume Next
    Set appOutlook = GetObject(, "Outlook.Application")
    If appOutlook Is Nothing Then
        Set appOutlook = CreateObject("Outlook.Application")
    End If
    On Error GoTo TratarErro
    
    If appOutlook Is Nothing Then
        MsgBox "Não foi possível inicializar o Microsoft Outlook.", vbCritical, "Erro de Outlook"
        Exit Sub
    End If
    
    ' Cria novo e-mail (0 = olMailItem)
    Set itemEmail = appOutlook.CreateItem(0)
    
    With itemEmail
        .To = Destinatario
        .CC = CC
        .BCC = CCO
        .Subject = Assunto
        
        If IsCorpoHTML Then
            .HTMLBody = CorpoMensagem
        Else
            .Body = CorpoMensagem
        End If
        
        ' Adiciona anexo caso informado e existente
        If Len(CaminhoAnexo) > 0 Then
            If Len(Dir$(CaminhoAnexo)) > 0 Then
                .Attachments.Add CaminhoAnexo
            End If
        End If
        
        If ExibirAntesDeEnviar Then
            .Display
        Else
            .Send
        End If
    End With
    
    Exit Sub
    
TratarErro:
    MsgBox "Erro ao gerar e-mail no Outlook: " & Err.Description, vbCritical, "Erro"
End Sub

''' <summary>
''' Converte um Range do Excel em uma tabela HTML formatada para corpo de e-mail.
''' Utiliza o recurso nativo PublishObjects para preservar cores, bordas e alinhamentos.
''' </summary>
Public Function RangeParaTabelaHTML(ByVal rng As Range) As String
    Dim fso As Object, ts As Object
    Dim caminhoTemp As String
    Dim wbTemp As Workbook
    Dim strHTML As String
    
    caminhoTemp = Environ$("temp") & "\" & Format$(Now, "ddmmyy_hhnnss") & ".htm"
    
    ' Salva o intervalo selecionado como página HTML temporária
    Dim pObj As PublishObject
    Set pObj = rng.Parent.Parent.PublishObjects.Add( _
        SourceType:=xlSourceRange, _
        Filename:=caminhoTemp, _
        Sheet:=rng.Parent.Name, _
        Source:=rng.Address, _
        HtmlType:=xlHtmlStatic)
    
    pObj.Publish True
    
    ' Lê o arquivo HTML temporário
    Set fso = CreateObject("Scripting.FileSystemObject")
    Set ts = fso.OpenTextFile(caminhoTemp, 1) ' 1 = ForReading
    strHTML = ts.ReadAll
    ts.Close
    
    ' Ajusta estilos de tabela
    strHTML = Replace$(strHTML, "align=center x:publishsource=", "align=left x:publishsource=")
    
    ' Exclui arquivo temporário
    On Error Resume Next
    Kill caminhoTemp
    On Error GoTo 0
    
    RangeParaTabelaHTML = strHTML
End Function
