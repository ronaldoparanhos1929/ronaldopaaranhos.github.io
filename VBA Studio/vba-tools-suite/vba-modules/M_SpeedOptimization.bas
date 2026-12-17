Attribute VB_Name = "M_SpeedOptimization"
Option Explicit

' ==============================================================================
' Módulo: M_SpeedOptimization
' Descrição: Rotinas para acelerar a execução de macros em até 100x.
' Desativa atualização de tela, cálculo automático, eventos e alertas,
' restaurando-os com segurança mesmo em caso de erro.
' Inspirado no padrão da AutomateExcel / AutoMacro
' ==============================================================================

Private p_PrevScreenUpdating As Boolean
Private p_PrevCalculation As XlCalculation
Private p_PrevEnableEvents As Boolean
Private p_PrevDisplayAlerts As Boolean
Private p_PrevStatusBar As Variant
Private p_IsOptimized As Boolean

''' <summary>
''' Desativa recursos visuais e cálculos do Excel para máxima velocidade.
''' </summary>
''' <param name="SetCalculationManual">Se True, altera cálculo para Manual (padrão: True)</param>
Public Sub SpeedUp(Optional ByVal SetCalculationManual As Boolean = True)
    On Error Resume Next
    
    ' Armazena estados anteriores para restauração fiel
    p_PrevScreenUpdating = Application.ScreenUpdating
    p_PrevCalculation = Application.Calculation
    p_PrevEnableEvents = Application.EnableEvents
    p_PrevDisplayAlerts = Application.DisplayAlerts
    p_PrevStatusBar = Application.DisplayStatusBar
    
    ' Aplica otimizações
    Application.ScreenUpdating = False
    Application.EnableEvents = False
    Application.DisplayAlerts = False
    
    If SetCalculationManual Then
        Application.Calculation = xlCalculationManual
    End If
    
    p_IsOptimized = True
    On Error GoTo 0
End Sub

''' <summary>
''' Restaura todas as configurações do Excel ao estado original anterior.
''' </summary>
Public Sub SpeedDown()
    On Error Resume Next
    
    If Not p_IsOptimized Then
        ' Se não foi capturado, aplica os padrões seguros do Excel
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

''' <summary>
''' Exemplo de rotina modelo (Template) usando SpeedUp e SpeedDown com tratamento de erro.
''' </summary>
Public Sub ExemploMacroRapida()
    On Error GoTo TratarErro
    
    ' 1. Acelerar execução
    SpeedUp
    
    ' -------------------------------------------------------------
    ' SEU CÓDIGO AQUI
    ' Exemplo:
    Dim ws As Worksheet
    Set ws = ActiveSheet
    ' Operações intensivas...
    ' -------------------------------------------------------------
    
Finalizar:
    ' 2. Sempre restaurar configurações, mesmo em caso de sucesso
    SpeedDown
    Exit Sub
    
TratarErro:
    ' 3. Em caso de erro, restaurar e informar o usuário
    SpeedDown
    MsgBox "Erro número " & Err.Number & ": " & Err.Description, vbCritical, "Erro na Execução"
    Resume Finalizar
End Sub
