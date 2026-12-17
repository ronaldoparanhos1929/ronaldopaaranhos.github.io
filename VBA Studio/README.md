# VBA Studio — Suíte Completa de Ferramentas e Geradores VBA (Estilo AutomateExcel)

Sistema completo e moderno de produtividade e desenvolvimento em **VBA (Visual Basic for Applications)** para Microsoft Excel, Access e Office, inspirado nas ferramentas do **AutomateExcel / AutoMacro**.

---

## 🚀 Como Iniciar

1. Basta dar dois cliques no arquivo **`start-vba-tools.bat`** ou abrir diretamente o arquivo **`vba-tools-suite/index.html`** em qualquer navegador (Chrome, Edge, Firefox).
2. O sistema é 100% autônomo, não exige instalação de bibliotecas pesadas e funciona totalmente offline.

---

## 🛠️ Recursos e Módulos Incluídos

### 1. Geradores Visuais de Código (Visual Code Builders)
* **💬 MsgBox & InputBox Builder:**
  * Pré-visualização visual em tempo real idêntica à janela do Windows (título, prompt, botões Sim/Não/Cancelar, ícones de Pergunta/Aviso/Erro Crítico).
  * Geração automática do código com tratamento de retorno estruturado (`VbMsgBoxResult`, `If/Else` ou `Select Case`).
* **🔄 Loops & Estruturas de Repetição:**
  * `For Each` célula em intervalo dinâmico, linhas com índice (`For i = 2 To LastRow`), repetição por todas as planilhas da pasta de trabalho, varredura de arquivos em diretório e laços `Do While`.
  * Opção de inclusão de progresso na Barra de Status (`Application.StatusBar`) e otimização de velocidade.
* **📊 Células & Intervalos (Ranges):**
  * Localização de última linha e última coluna dinâmicas (`xlUp`, `Find`, `UsedRange`).
  * Cópia e colagem direta de valores (sem poluir a Área de Transferência).
  * Transferência ultrarrápida via Matriz em Memória RAM (2D Variant Array).
  * Exclusão instantânea de linhas vazias com `SpecialCells(xlCellTypeBlanks)`.
  * AutoAjuste de colunas e linhas.
* **✉️ E-mails via Outlook (Late Binding):**
  * Criação e disparo de e-mails formatados em HTML com Microsoft Outlook sem necessidade de habilitar referências no VBE.
  * Conversão nativa de tabelas do Excel para HTML mantendo cores e bordas no corpo da mensagem.
  * Inclusão de anexos dinâmicos.
* **🛡️ Tratamento e Diagnóstico de Erros:**
  * Estrutura `On Error GoTo` profissional com saída limpa de memória.
  * Rastreamento exato do número da linha onde ocorreu o erro utilizando `Erl`.
  * Gravação de registros de falha em arquivo texto de auditoria (`VBA_Error_Log.txt`).

---

### 2. Formatador, Indentador e Limpador de Código (VBA Beautifier)
* **📐 Auto-Indentar:** Aplica recuo de 4 espaços por nível de bloco (`Sub`, `Function`, `If/Then/Else`, `Select Case`, `For/Next`, `Do/Loop`, `With/End With`).
* **🔢 Adicionar / Remover Numeração de Linhas:** Insere números de linha (10, 20, 30...) para compatibilidade com relatórios de erro via `Erl`.
* **🔤 Padronizar Palavras-Chave:** Corrige caixa de comandos (`dim` -> `Dim`, `as long` -> `As Long`, `worksheet` -> `Worksheet`, etc.).
* **🧹 Limpeza de Linhas em Branco:** Reduz excessos de quebras de linha para deixar o código limpo e legível.
* **💬 Comentar / Descomentar:** Alterna comentários (`'`) em lote para blocos de código.
* **🛡️ Inserir Option Explicit:** Garante a boa prática de declaração explícita de variáveis no topo.

---

### 3. Biblioteca de Macros (100+ Snippets Prontos)
* Classificação por categorias:
  * ⚡ **Performance & Otimização**
  * 📊 **Células & Intervalos (Ranges)**
  * 📑 **Planilhas (Worksheets)**
  * 📁 **Pastas de Trabalho (Workbooks)**
  * 🗄️ **Arquivos & Pastas (FSO & Dir)**
  * ✉️ **Outlook & E-mails**
  * 🔤 **Strings & RegEx**
  * 📅 **Datas & Cálculos**
  * 💻 **WinAPI & Sistema Operacional**
* Filtro de busca em tempo real por títulos, descrições e tags.
* Botões de cópia rápida e download individual ou em lote da biblioteca mestre (`M_VBA_MasterLibrary.bas`).

---

### 4. Assistente IA de VBA (Prompt em Linguagem Natural)
* Digite em português simples o que precisa automatizar no Excel.
* Exemplos pré-configurados:
  * *"Destacar valores duplicados em amarelo na coluna A"*
  * *"Filtrar por Status 'Pendente' e copiar para outra aba"*
  * *"Disparar e-mail no Outlook para cada linha com anexo"*
  * *"Criar backup automático com data e hora"*
  * *"Consolidar todas as planilhas da pasta em uma só"*
  * *"Excluir todas as linhas vazias da tabela"*
  * *"Função UDF para extrair apenas números de um texto com RegEx"*

---

### 5. Módulos VBA Prontos para Importação (`.bas`)
Localizados na pasta `vba-tools-suite/vba-modules/`:
* `M_SpeedOptimization.bas` — Rotinas `SpeedUp` e `SpeedDown` (aceleração de até 100x).
* `M_RangeOperations.bas` — Funções de ranges, matrizes e última linha.
* `M_WorkbookSheetTools.bas` — Manipulação de abas, reexibição, proteção e PDF.
* `M_FileSystemTools.bas` — Diálogos de arquivos do Windows e FileSystemObject.
* `M_OutlookAutomation.bas` — Automação do Outlook com tabelas HTML.
* `M_ErrorHandling.bas` — Tratamento de erros e gravação de logs.
* `M_VBA_MasterLibrary.bas` — Arquivo consolidado com todas as funções integradas.

---

## 📋 Como Importar no Excel

1. Abra o Excel e pressione **Alt + F11** para abrir o Editor do Visual Basic (VBE).
2. Pressione **Ctrl + M** (ou vá em *Arquivo > Importar Arquivo...*).
3. Selecione o arquivo `.bas` desejado da pasta `vba-modules/`.
4. Salve sua pasta de trabalho como **Pasta de Trabalho Habilitada para Macro (*.xlsm)**.
