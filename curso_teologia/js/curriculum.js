/**
 * Grade Curricular do Curso Livre e Gratuito para Desenvolvimento Avançado em Teologia
 * Contém a estrutura de Níveis, Módulos Rotativos e Disciplinas com suas ementas completas.
 */

const CURRICULUM_DATA = {
  courseName: "Curso Livre para Desenvolvimento Avançado em Teologia",
  levels: {
    expert: {
      id: "expert",
      name: "Nível Expert",
      description: "Dividido em 4 módulos rotativos, permitindo ingresso no 1º ou 3º módulo sem perda de conteúdo. Pré-requisito obrigatório para o Nível Master.",
      durationYears: 1,
      order: 1,
      modules: {
        modulo1: {
          id: "modulo1",
          name: "Módulo I",
          canEntry: true,
          subjects: [
            {
              id: "bibliologia",
              name: "Bibliologia",
              totalLessons: 4,
              questionsPerLesson: 5,
              description: "Esta disciplina tem como objetivo trazer conhecimento a respeito da Bíblia e do Cânon Bíblico. É de suma importância conhecer as versões bíblicas, o como e o porquê foram criadas, e entender como foi feita a junção dos livros, a divisão e classificação de cada um deles, bem como a autoria e ano em que cada livro foi escrito para que facilite a compreensão de muitos textos. Serão apresentadas também algumas curiosidades acerca da Bíblia, além de um estudo sobre a história de como o Cânon das Sagradas Escrituras foi constituído."
            },
            {
              id: "criacao_palavra",
              name: "Criação e a Palavra",
              totalLessons: 4,
              questionsPerLesson: 5,
              description: "Neste estudo, haverá um aprofundamento na Palavra de Deus com o objetivo de aprender com o Criador como foram criadas todas as coisas e como surgiu o primeiro ser humano. Estudaremos um pouco sobre algumas teorias que divergem da Palavra de Deus, além de aprendermos mais sobre a Soberania de Deus e o poder da Sua Palavra."
            },
            {
              id: "dispensacoes",
              name: "Dispensações I e II",
              totalLessons: 5,
              questionsPerLesson: 5,
              description: "De maneira teológica, a história da humanidade e os tempos bíblicos foram divididos em períodos de tempos, os quais foram devidamente denominados Dispensações. Este método de estudo da Bíblia é o mais antigo de todos e começa a contar o tempo desde o período da Criação até a era vindoura chamada de Período Milenar. A cada dispensação podemos observar que o Senhor faz um novo pacto com a humanidade e com isto é demonstrado o interesse do Senhor em se relacionar com o ser humano ao longo de toda a história!"
            }
          ]
        },
        modulo2: {
          id: "modulo2",
          name: "Módulo II",
          canEntry: false,
          subjects: [
            {
              id: "tipologia_biblica",
              name: "Tipologia Bíblica I, II e III",
              totalLessons: 5,
              questionsPerLesson: 5,
              description: "Embora a Bíblia seja um livro composto por vários livros, ela é homogênea, não existem contradições na Palavra de Deus e todos os seus livros falam do Senhor Jesus. Sendo assim, dizemos que ela é Cristocêntrica. Esta disciplina tem como objetivo apresentar os mistérios a respeito de Cristo que estão expressos de forma intrínseca nos textos do Antigo Testamento. Serão apresentados profecias, tipos, analogias, simbologias, etc. que apontavam para a vinda e vida do Senhor Jesus desde o princípio da humanidade, demonstrando que o plano de redenção já havia sido elaborado por Deus muito antes do que as pessoas imaginavam."
            },
            {
              id: "doutrina_religiao",
              name: "Doutrina e Religião",
              totalLessons: 4,
              questionsPerLesson: 5,
              description: "Muitas são as doutrinas de homens que têm sido acrescentadas com o tempo nos ensinamentos das diversas denominações existentes no ramo protestante. Estas têm aprisionado pessoas e até afastado a muitas do caminho do Senhor. Há alguns ousados que as aplicam como sendo regras de salvação, mas na verdade estes estão gerando religiosos e não verdadeiros servos de Deus que são direcionados pelo Espírito Santo. Neste estudo, aprenderemos sobre o que de fato a Bíblia condena e como devemos nos portar como servos do Senhor."
            }
          ]
        },
        modulo3: {
          id: "modulo3",
          name: "Módulo III",
          canEntry: true,
          subjects: [
            {
              id: "escatologia",
              name: "Escatologia I e II",
              totalLessons: 5,
              questionsPerLesson: 5,
              description: "Estas disciplinas têm como objetivo explicar as profecias bíblicas referentes às últimas coisas. Serão apresentadas algumas vertentes teológicas que falam sobre temas como Arrebatamento e Milênio, bem como será tratado de como será a vida após a morte de cada indivíduo à luz dos ensinamentos do Senhor Jesus."
            },
            {
              id: "dizimos_ofertas",
              name: "Dízimos e Ofertas",
              totalLessons: 4,
              questionsPerLesson: 5,
              description: "Existem muitas indagações sobre este assunto. Neste estudo, será apresentado o que a Palavra de Deus de fato ensina a este respeito, além de ensinar o segredo para que um servo de Deus venha a prosperar."
            },
            {
              id: "mordomia_crista",
              name: "Mordomia Cristã",
              totalLessons: 4,
              questionsPerLesson: 5,
              description: "Quando o Senhor criou o ser humano, deu-lhe uma responsabilidade de mordomia: cuidar do jardim do Éden e de tudo o que havia nele. E como bons servos, devemos administrar bem tudo o que Ele colocou em nossas mãos. Nesta disciplina, você aprenderá como deve ser exercida a mordomia para que no fim você seja louvado pelo Senhor."
            }
          ]
        },
        modulo4: {
          id: "modulo4",
          name: "Módulo IV",
          canEntry: false,
          subjects: [
            {
              id: "eclesiologia",
              name: "Eclesiologia",
              totalLessons: 4,
              questionsPerLesson: 5,
              description: "Sabendo que somos Igreja de Cristo, precisamos entender um pouco sobre o que é ser Igreja, qual a verdadeira identidade da Igreja de Cristo e sua missão, bem como compreendermos como tudo começou!"
            },
            {
              id: "historia_igreja",
              name: "História da Igreja I e II",
              totalLessons: 5,
              questionsPerLesson: 5,
              description: "Muitas foram as etapas vencidas pela Igreja de Cristo. Neste estudo, será apresentada a história da Igreja desde o princípio. Serão vistas as dificuldades enfrentadas pelos antigos cristãos e o caminho percorrido para que a Igreja conseguisse resistir durante tantos anos. Teremos uma noção de alguns Concílios que foram fundamentais para a formulação da teologia cristã que temos hoje e conheceremos personagens que foram fundamentais em cada um destes períodos."
            },
            {
              id: "pneumatologia",
              name: "Pneumatologia I e II",
              totalLessons: 5,
              questionsPerLesson: 5,
              description: "Esta disciplina fala sobre o Espírito Santo de Deus, a Terceira Pessoa da Trindade, O Parakletos. Iremos aprender sobre Sua personalidade, a importância de termos o Espírito Santo em nossas vidas, os dons que são distribuídos por Ele ao Corpo de Cristo, a classificação de cada dom, o Fruto do Espírito, bem como a Sua capacidade de convencer o homem de todo pecado. Aprenderemos sobre quem pode ser batizado com o Espírito Santo e com fogo e o que é preciso para que isso aconteça. Também aprenderemos qual é o pecado que não tem perdão!"
            }
          ]
        }
      }
    },
    master: {
      id: "master",
      name: "Nível Master",
      description: "Aprofundamento avançado em 4 módulos rotativos. Requer aprovação integral em todos os 4 módulos do Nível Expert.",
      durationYears: 1,
      order: 2,
      modules: {
        modulo1: {
          id: "modulo1",
          name: "Módulo I",
          canEntry: true,
          subjects: [
            {
              id: "at_pentateuco",
              name: "AT - Pentateuco",
              totalLessons: 5,
              questionsPerLesson: 5,
              description: "O Pentateuco é conhecido pelos judeus como Torah, ou a Lei, e é formado pelos cinco primeiros livros da Bíblia: Gênesis, Êxodo, Levítico, Números e Deuteronômio. Neles encontramos as 5 primeiras dispensações, além da narração da Criação de todas as coisas, o nascimento da Nação Eleita: Israel e vários ensinamentos para o povo hebreu e para cada um de nós. Neste estudo, aprenderemos acerca do caráter de Deus e do seu propósito para com a humanidade."
            },
            {
              id: "at_historicos",
              name: "AT - Livros Históricos",
              totalLessons: 5,
              questionsPerLesson: 5,
              description: "São 12 livros que contam histórias de diversos personagens bíblicos a partir da apropriação da Terra Prometida, que foram exemplos de fé, liderança, obediência e etc. Também vemos a história de homens e de nações que se rebelaram contra Deus e as consequências sofridas por causa disso. Ao nos aprofundarmos neste estudo, aprenderemos a sequência dos fatos ocorridos, quem foi o autor de cada livro (se for conhecido), a possível data em que se passou a história narrada e quando foi escrita. Também será estudada a importância que cada um dos livros tem no Cânon das Escrituras e o cenário histórico-cultural em que viveu cada personagem."
            },
            {
              id: "at_poeticos",
              name: "AT - Livros Poéticos",
              totalLessons: 4,
              questionsPerLesson: 5,
              description: "Neste estudo, aprenderemos o propósito de cada um destes livros, quem os escreveu, quando foram escritos, com qual intuito, entre outras coisas. Os livros poéticos são repletos de ensinamentos para o povo de Deus, além de expressarem a eterna Soberania do Senhor."
            },
            {
              id: "livros_apocrifos",
              name: "Livros Apócrifos",
              totalLessons: 4,
              questionsPerLesson: 5,
              description: "Os livros apócrifos não são considerados canônicos, ou seja, não foram considerados como tendo inspiração Divina e por este motivo não foram inseridos na TaNaK (Escrituras dos judeus) nem na Bíblia protestante. Neste estudo, entenderemos o porquê de o considerarmos sem inspiração divina, veremos a característica de cada um deles, abordando um conhecimento a respeito da história contada em cada um além de conhecermos a respeito de quando cada um foi escrito e por quem (se houver um autor conhecido). Além disso, aprenderemos sobre os livros deuterocanônicos, o que são e quando foram inseridos no cânon católico."
            }
          ]
        },
        modulo2: {
          id: "modulo2",
          name: "Módulo II",
          canEntry: false,
          subjects: [
            {
              id: "angelologia",
              name: "Angelologia",
              totalLessons: 4,
              questionsPerLesson: 5,
              description: "Esta disciplina tem como base o estudo bíblico acerca dos anjos, a hierarquia seguida por eles, personalidade e dever de cada um. Estudaremos também sobre os demônios, pois Satanás era um anjo de luz, e entenderemos como eles surgiram."
            },
            {
              id: "at_profeticos",
              name: "AT - Livros Proféticos",
              totalLessons: 5,
              questionsPerLesson: 5,
              description: "Os livros proféticos são divididos em duas classes: profetas maiores e profetas menores. Ao estudarmos sobre eles, entenderemos o porquê desta classificação, para qual público cada profeta se dirigia, como estava a situação do povo judeu na época em que cada um deles teve o seu ministério profético, além de estudarmos um pouco sobre a personalidade de cada profeta. Ficaremos cientes também da autoria de cada livro e do ano em que cada um foi escrito!"
            },
            {
              id: "heresiologia",
              name: "Heresiologia",
              totalLessons: 4,
              questionsPerLesson: 5,
              description: "Estudo crítico das correntes heterodoxas, seitas, desvios teológicos e distorções da sã doutrina ao longo dos séculos. O aluno aprenderá a discernir biblicamente ensinos falsos e fundamentar a apologética cristã contra doutrinas contrárias às Escrituras Sagradas."
            },
            {
              id: "hamartiologia",
              name: "Hamartiologia",
              totalLessons: 4,
              questionsPerLesson: 5,
              description: "Esta disciplina fala a respeito do pecado. Como aconteceu o primeiro pecado, quem foi o primeiro a praticá-lo, como o pecado entrou na humanidade, porque pecamos, quais as consequências do pecado neste mundo e no vindouro, qual a solução para o pecado da humanidade, são algumas indagações respondidas nesta disciplina."
            }
          ]
        },
        modulo3: {
          id: "modulo3",
          name: "Módulo III",
          canEntry: true,
          subjects: [
            {
              id: "batalha_espiritual",
              name: "Batalha Espiritual",
              totalLessons: 4,
              questionsPerLesson: 5,
              description: "Assim que recebemos a Jesus como nosso Único, Suficiente, Exclusivo e Eterno Salvador entramos em Batalha Espiritual, pois Satanás quer nos desviar de Deus. O Apóstolo Paulo declarou que somos como soldados, pois os servos do Senhor vivem em uma constante batalha. Nesta disciplina, estudaremos sobre como vencer nesta batalha, quais são as nossas armas, quem é o nosso inimigo, entre outras coisas."
            },
            {
              id: "nt_evangelhos",
              name: "NT – Evangelhos",
              totalLessons: 5,
              questionsPerLesson: 5,
              description: "Os Evangelhos revelam muito a respeito da vida e ministério do Senhor Jesus aqui na Terra, além de nos trazer palavras ditas pelo próprio Jesus, pessoalmente, a seus discípulos. Nesta disciplina, veremos alguns conceitos de maior importância tratados pelo Senhor Jesus nos Evangelhos. Também conheceremos um pouco mais do caráter do Mestre e obteremos conhecimento sobre quem os escreveu e quando foram escritos, aprenderemos sobre a personalidade de cada autor e o foco que eles tinham ao escrever cada uma das histórias, parábolas e milagres de Jesus."
            },
            {
              id: "nt_atos",
              name: "NT – Atos dos Apóstolos",
              totalLessons: 5,
              questionsPerLesson: 5,
              description: "O livro de Atos dos Apóstolos traz registros importantes sobre o início da Igreja de Cristo e seu processo de crescimento através dos apóstolos e evangelistas. Nele estão contidas as primeiras conversões, o batismo com Espírito Santo, as viagens de Paulo, entre outros assuntos. Neste estudo, veremos quem escreveu este livro, com qual propósito ele foi escrito e sua importância para os cristãos de hoje."
            },
            {
              id: "nt_paulinas",
              name: "NT – Epístolas Paulinas",
              totalLessons: 5,
              questionsPerLesson: 5,
              description: "Estas são epístolas escritas por Paulo e trazem grande valor doutrinário e ministerial. Ao estudarmos sobre estas epístolas veremos a que público cada carta se dirigiu, qual era o cenário da época, qual era o foco de ensinamento de cada uma delas. Aprenderemos, também, sobre alguns personagens que auxiliaram Paulo em seu ministério que, assim como ele, são exemplos de homens de Deus."
            }
          ]
        },
        modulo4: {
          id: "modulo4",
          name: "Módulo IV",
          canEntry: false,
          subjects: [
            {
              id: "nt_gerais",
              name: "NT – Epístolas Gerais",
              totalLessons: 4,
              questionsPerLesson: 5,
              description: "Nesta disciplina, conheceremos o autor de cada uma das epístolas gerais, porque são conhecidas por este nome, o público para o qual se dirigiam, qual o propósito de cada uma e quando foram escritas."
            },
            {
              id: "nt_apocalipse",
              name: "NT – Apocalipse",
              totalLessons: 5,
              questionsPerLesson: 5,
              description: "O livro de Apocalipse tem sido considerado há muito como sendo o de mais difícil interpretação. Nesta disciplina, desvendaremos um pouco dos mistérios deste livro, entenderemos o seu propósito e conheceremos o cenário pelo qual o povo da época vivia quando foi escrito. Além disso, estudaremos sobre o autor e entenderemos melhor a divisão do livro."
            },
            {
              id: "oracao_intercessao",
              name: "Oração e Intercessão",
              totalLessons: 4,
              questionsPerLesson: 5,
              description: "A oração é o canal pelo qual nos comunicamos com Deus. Através dela podemos alcançar uma maior intimidade com o Mestre e o seu favor. A intercessão é uma das armas que temos para conquistar grandes bênçãos, mas para que a oração e a intercessão produzam resultado precisamos aprender a orar e a buscar o Senhor de acordo com as Palavras do Mestre. Nesta disciplina, estudaremos sobre os mistérios da oração e intercessão revelados pela Palavra de Deus."
            },
            {
              id: "missiologia",
              name: "Missiologia",
              totalLessons: 4,
              questionsPerLesson: 5,
              description: "A Missão, tendo sido deixada por Jesus antes de ascender aos céus, é parte da identidade da Igreja de Cristo. Sendo assim, precisamos entender o que é missão, quem foi chamado a fazer missões, o que é preciso ter para ser um missionário, sabendo que nosso maior exemplo de missionário é o nosso Mestre Jesus."
            }
          ]
        }
      }
    }
  }
};

// Funções utilitárias para acessar dados da grade
function getSubjectById(levelId, moduleId, subjectId) {
  const level = CURRICULUM_DATA.levels[levelId];
  if (!level) return null;
  const mod = level.modules[moduleId];
  if (!mod) return null;
  return mod.subjects.find(s => s.id === subjectId) || null;
}

function getAllSubjectsForLevel(levelId) {
  const level = CURRICULUM_DATA.levels[levelId];
  if (!level) return [];
  const list = [];
  Object.keys(level.modules).forEach(modKey => {
    const mod = level.modules[modKey];
    mod.subjects.forEach(subj => {
      list.push({
        ...subj,
        moduleId: mod.id,
        moduleName: mod.name
      });
    });
  });
  return list;
}

if (typeof window !== "undefined") {
  window.CURRICULUM_DATA = CURRICULUM_DATA;
  window.getSubjectById = getSubjectById;
  window.getAllSubjectsForLevel = getAllSubjectsForLevel;
}

