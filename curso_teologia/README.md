# 📖 Sistema de Controle Acadêmico - Curso de Teologia (Expert & Master)

Sistema completo para gestão acadêmica, controle de presenças, notas de exercícios, provas de módulo, emissão de carteirinhas estudantis com QR Code e gerador de certificados com histórico escolar oficial no verso.

Desenvolvido para funcionamento **100% local, offline e seguro**, armazenando dados e imagens diretamente no seu navegador via **IndexedDB** (sem limites de espaço do localStorage).

---

## 🚀 Como Iniciar o Sistema

Basta dar **dois cliques** no arquivo:
```
iniciar_sistema.bat
```
Ou, se preferir, abra diretamente o arquivo **`index.html`** em qualquer navegador moderno (Google Chrome, Microsoft Edge, Mozilla Firefox, Opera).

---

## 🏛️ Estrutura Curricular e Regras de Negócio

### 1. Níveis do Curso
* **Nível Expert**: Primeiro nível obrigatório (1 ano).
* **Nível Master**: Nível avançado (1 ano). O aluno **não pode** cursar o Master simultaneamente com o Expert. Para matricular-se no Master, é obrigatório ter concluído e sido aprovado em todos os 4 módulos do Expert.

### 2. Módulos Rotativos
Cada nível conta com **4 módulos rotativos**. Isso permite que novos alunos ingressem em dois momentos do ano sem prejuízo ou perda de conteúdo:
* **Entrada no Módulo I**
* **Entrada no Módulo III**
O aluno cumpre o ciclo completo de 4 módulos a partir de seu ponto de ingresso.

### 3. Aulas, Exercícios e Provas
* Cada tema/disciplina possui **4 ou 5 aulas**.
* Em cada aula é realizado um **exercício de 5 questões** (avaliado de 0 a 10).
* No término de cada módulo é aplicada uma **Prova Geral** contemplando todos os assuntos daquele módulo.
* **Critérios de Aprovação**:
  * **Média Mínima**: 7,0 (configurável).
  * **Frequência Mínima**: 75% de presença (configurável).
  * Reprova por nota ou por falta automaticamente.

---

## 📚 Grade de Disciplinas Integrada no Sistema

### Nível Expert
* **Módulo I** *(Permite Ingresso)*:
  * Bibliologia
  * Criação e a Palavra
  * Dispensações I e II
* **Módulo II**:
  * Tipologia Bíblica I, II e III
  * Doutrina e Religião
* **Módulo III** *(Permite Ingresso)*:
  * Escatologia I e II
  * Dízimos e Ofertas
  * Mordomia Cristã
* **Módulo IV**:
  * Eclesiologia
  * História da Igreja I e II
  * Pneumatologia I e II

### Nível Master
* **Módulo I** *(Permite Ingresso)*:
  * AT - Pentateuco
  * AT - Livros Históricos
  * AT - Livros Poéticos
  * Livros Apócrifos
* **Módulo II**:
  * Angelologia
  * AT - Livros Proféticos
  * Heresiologia
  * Hamartiologia
* **Módulo III** *(Permite Ingresso)*:
  * Batalha Espiritual
  * NT – Evangelhos
  * NT – Atos dos Apóstolos
  * NT – Epístolas Paulinas
* **Módulo IV**:
  * NT – Epístolas Gerais
  * NT – Apocalipse
  * Oração e Intercessão
  * Missiologia

---

## 🛠️ Recursos e Funcionalidades

### 1. Cadastro e Gestão de Alunos
* Foto do aluno (upload com visualização instantânea).
* Gerador automático de matrícula sequencial (`2026-EXP-001`, `2026-MST-001`).
* Dados completos: CPF, RG, Telefone/WhatsApp, E-mail, Data de Nascimento e Endereço.
* Validação automática ao matricular no Master: alerta caso o aluno ainda não tenha sido aprovado em todos os 4 módulos do Expert.

### 2. Diário de Classe (Frequência & Notas)
* Seletor rápido por Nível, Módulo e Disciplina.
* Chamada interativa por aula: botões de clique rápido alternando entre **P (Presente)**, **F (Falta)** e **J (Justificada)**.
* Lançamento de notas dos exercícios (5 questões) aula por aula.
* Lançamento da nota da prova final do módulo.
* Cálculo imediato de:
  * Percentual de frequência (%)
  * Média dos exercícios
  * Média final ponderada
  * Situação do aluno (Aprovado, Reprovado por Nota, Reprovado por Falta, Em Curso).

### 3. Carteirinha de Estudante (Padrão CR-80)
* Layout de cartão oficial com foto do aluno, matrícula, nível, dados do curso e validade.
* **QR Code de autenticidade** integrado (funciona offline).
* Verso com normas e assinatura da direção.
* Pronta para impressão direta em formato de cartão para plastificação.

### 4. Editor de Certificados Personalizado & Histórico Oficial no Verso
* **Frente do Certificado**:
  * Upload de **imagem de fundo personalizada** (papel timbrado, brasão ou moldura da sua igreja/instituição).
  * Moldura vetorial clássica ornamental embutida caso não utilize imagem própria.
  * **Controles deslizantes (Sliders)** para posicionar as assinaturas na altura desejada (eixo vertical Y) e regular o espaçamento entre elas.
  * Escolha de **fontes nobres** (Cinzel, Playfair Display, Great Vibes caligráfico, Cormorant Garamond, Montserrat).
  * Ativação/Desativação de signatários (Diretor Geral, Coordenador Pedagógico, Pastor Presidente).
* **Verso do Certificado**:
  * **Histórico escolar oficial completo** com todas as matérias cursadas divididas por módulo.
  * Notas de exercícios, prova, média final, carga horária e percentual de frequência.
  * Livro e folha de registro acadêmico para expedição.
* **Impressão**: Formato A4 Paisagem de alta qualidade preparado para impressão frente e verso (duplex).

### 5. Configurações Visuais e Temas
* Seleção de paletas teológicas:
  * **Azul Marinho Real & Ouro Nobre**
  * **Vinho Borgonha & Ouro Antigo**
  * **Verde Esmeralda Imperial & Ouro**
  * **Preto Ônix Minimalista & Ouro**
* Ajuste de regras acadêmicas (média de aprovação, % presença mínima, pesos da avaliação).
* Personalização do nome da instituição, cidade e nomes dos diretores.

### 6. Backup e Restauração Local
* **Exportar Backup Completo**: Salva todo o banco de dados (alunos, fotos em alta resolução, notas, presenças e configurações do certificado) em um arquivo `.json`.
* **Importar Backup**: Restaura os dados a qualquer momento em outro computador ou navegador.
* **Dados de Demonstração**: Permite testar o sistema imediatamente com alunos já cadastrados e notas de exemplo.
