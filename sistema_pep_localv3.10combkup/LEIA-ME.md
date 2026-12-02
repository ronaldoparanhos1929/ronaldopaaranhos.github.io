# Gestão de PEP – versão local (sem internet)

## Como abrir
- **Duplo clique em `abrir_no_navegador.bat`** (ou em `index.html`). Não precisa instalar nada; as bibliotecas estão na pasta `vendor`.
- Opcional: `iniciar_servidor_local.bat` abre em http://localhost:8080 (precisa de Python). Use se o navegador bloquear algo no modo arquivo.

## Fluxo mensal
1. **Painel**: escolha `ativo_fixo.xlsx` e `andamento_controle_fisico.xlsx` e clique em *Carregar base*.
2. Abra um imobilizado (duplo clique) e trate os itens em **Tratamento**.
3. **Formulários**: marque os tratamentos e gere o formulário (XLSX, até 400 linhas por planilha; ZIP quando houver mais de um arquivo).

## Pastas e arquivos
- `index.html`, `style.css`, `app.js`: o sistema.
- `auxiliar_data.js`: cadastros (classes, locais, centros de depreciação e de responsabilidade). Aparecem na tela **Cadastros** e nas listas de sugestão.
- `vendor/`: bibliotecas de planilha e ZIP (SheetJS, ExcelJS, JSZip).

## Onde ficam os dados
Base e tratamentos ficam salvos **no navegador deste computador** (localStorage). Use *Exportar Pré-Preenchimento* para guardar ou compartilhar um tratamento. Abrir por arquivo e por servidor usa áreas de armazenamento diferentes: escolha uma forma e mantenha.


## Uso em equipe (pasta da rede)
1. Deixe a pasta do sistema na rede e abra `index.html` pelo **Edge ou Chrome** (cada pessoa no seu computador).
2. Menu **Equipe** > informe seu nome > **Conectar pasta compartilhada** > escolha a pasta `dados_compartilhados`.
3. O navegador pede a permissão uma vez a cada sessão (botão "Reconectar pasta").
4. Cada pessoa grava só o seu arquivo `pep_<nome>.json`; os outros são lidos a cada 15 s.
5. No Painel aparece "Em tratamento · Ana" / "Formulário gerado · Ana", o nº do chamado, e os filtros por situação e pessoa.

## Backup automático
Dentro de `dados_compartilhados/backup/<nome>/` o sistema guarda cópias datadas de cada pessoa (ao mudar chamados e a cada 30 minutos, as 60 mais recentes).
Para desfazer um erro: **Equipe > Backups na pasta > Restaurar chamados**. Também há o botão "Fazer backup agora".
