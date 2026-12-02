/**
 * Motor de Cálculo - Gestor de Horas & Ponto Pro
 * Baseado nas fórmulas auditadas da planilha "Hora Extra 6.0 CCR.xlsm"
 * (PROJEÇÃO GERAL 2026 + Abas Mensais + Cadastro) e validado contra os
 * Cartões de Ponto oficiais (Motiva / Metrô Bahia).
 */

(function (global) {
  'use strict';

  const WEEKDAY_NAMES = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const MONTH_NAMES = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  const DEFAULT_SETTINGS = {
    employee: {
      name: 'RONALDO PARANHOS CARVALHO',
      chapa: '02354',
      ctps: '6721006 - 0010',
      role: 'Analista Administrativo JR',
      cargo: 'ANALISTAS',
      department: 'Apoio Administrativo - Metrôbahia',
      section: '0.039.01.01.04.02',
      salaryBase: 2000.00,
      monthlyHours: 220
    },
    initialBalanceMin: -543, // N6 da planilha: -09:03 (9h03 negativas em 31/12/2025)
    toleranceMin: 10,        // Cadastro!B10 = 00:10
    interjornadaMin: 660,    // 11:00h entre jornadas (Art. 66 CLT)
    intrajornadaMin: 60,     // 01:00h mínimo de almoço (Art. 71 CLT)
    nightStartMin: 1320,     // 22:00
    nightEndMin: 300,        // 05:00
    // Jornada padrão por dia da semana (0=Dom..6=Sáb) -> 44h/sem = 220h/mês
    schedule: {
      0: { start: '', lunchStart: '', lunchEnd: '', end: '', expectedMin: 0, lunchMin: 0 },
      1: { start: '08:00', lunchStart: '12:00', lunchEnd: '13:00', end: '18:00', expectedMin: 540, lunchMin: 60 },
      2: { start: '08:00', lunchStart: '12:00', lunchEnd: '13:00', end: '18:00', expectedMin: 540, lunchMin: 60 },
      3: { start: '08:00', lunchStart: '12:00', lunchEnd: '13:00', end: '18:00', expectedMin: 540, lunchMin: 60 },
      4: { start: '08:00', lunchStart: '12:00', lunchEnd: '13:00', end: '18:00', expectedMin: 540, lunchMin: 60 },
      5: { start: '08:00', lunchStart: '12:00', lunchEnd: '13:00', end: '17:00', expectedMin: 480, lunchMin: 60 },
      6: { start: '', lunchStart: '', lunchEnd: '', end: '', expectedMin: 0, lunchMin: 0 }
    },
    // Acréscimos da aba Cadastro (B2:B9) e alerta CLT (A19:A32)
    rates: {
      weekday: 0.25,      // Planilha: 25% (CLT min 50%)
      saturday: 0.40,     // Planilha: 40% (CLT min 50%)
      sunday: 1.00,       // Planilha: 100%
      holiday: 1.00,      // Planilha: 100%
      dsr: 0.50,          // Planilha: 50% (CLT min 100%)
      night: 0.20,        // Aba mensal AA35: 20% (Cadastro B5: 50%)
      interjornada: 0.30, // Planilha: 30% (CLT min 50%)
      intrajornada: 0.30  // Planilha: 30% (CLT min 50%)
    },
    holidays: {
      '2026-01-01': 'Confraternização Universal',
      '2026-02-17': 'Carnaval',
      '2026-04-03': 'Paixão de Cristo',
      '2026-04-21': 'Tiradentes',
      '2026-05-01': 'Dia do Trabalho',
      '2026-06-04': 'Corpus Christi',
      '2026-06-24': 'Dia de São João',
      '2026-07-02': 'Independência da Bahia',
      '2026-09-07': 'Independência do Brasil',
      '2026-10-12': 'Nossa Sr.ª Aparecida - Padroeira do Brasil',
      '2026-11-02': 'Finados',
      '2026-11-15': 'Proclamação da República',
      '2026-11-20': 'Dia Nacional de Zumbi e da Consciência Negra',
      '2026-12-25': 'Natal'
    }
  };

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function parseTimeToMin(str) {
    if (str === null || str === undefined) return null;
    const s = String(str).trim();
    if (!s || s === '*' || s === '-' || s === 'None') return null;
    const m = s.match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    const h = parseInt(m[1], 10);
    const min = parseInt(m[2], 10);
    if (h < 0 || h > 47 || min < 0 || min > 59) return null;
    return h * 60 + min;
  }

  function minToHHMM(totalMin, options) {
    const opts = options || {};
    if (totalMin === null || totalMin === undefined || Number.isNaN(totalMin)) {
      return opts.empty || '00:00';
    }
    const rounded = Math.round(totalMin);
    if (rounded === 0 && opts.zeroAsDash) return '-';
    const sign = rounded < 0 ? '-' : (opts.forcePlus && rounded > 0 ? '+' : '');
    const abs = Math.abs(rounded);
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    return `${sign}${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }

  function parseDateISO(isoStr) {
    const [y, m, d] = isoStr.split('-').map(Number);
    return new Date(y, m - 1, d);
  }

  function formatDateBR(isoStr) {
    if (!isoStr) return '';
    const [y, m, d] = isoStr.split('-');
    return `${d}/${m}/${y}`;
  }

  function getWeekdayIndex(isoStr) {
    return parseDateISO(isoStr).getDay();
  }

  function getWeekdayName(isoStr) {
    return WEEKDAY_NAMES[getWeekdayIndex(isoStr)];
  }

  /**
   * Calcula minutos trabalhados no horário noturno (22:00 às 05:00),
   * suportando turnos que viram a madrugada (ex: 08:00 às 01:00 = 3h noturnas).
   */
  function calcNightMinutes(shifts, nightStart, nightEnd) {
    if (!shifts || !shifts.length) return 0;
    // Janelas noturnas cobrindo dia D e dia D+1:
    // [0, nightEnd], [nightStart, 1440 + nightEnd], [1440 + nightStart, 2880]
    const windows = [
      [0, nightEnd],
      [nightStart, 1440 + nightEnd],
      [1440 + nightStart, 2880]
    ];
    let total = 0;
    for (const [s, e] of shifts) {
      for (const [ws, we] of windows) {
        const overlap = Math.min(e, we) - Math.max(s, ws);
        if (overlap > 0) total += overlap;
      }
    }
    return total;
  }

  /**
   * Extrai pares de turnos [entrada, saída] em minutos desde 00:00 do dia.
   * Suporta virada de madrugada (sai < ent -> +1440).
   */
  function buildShifts(rec) {
    const rawPairs = [
      [parseTimeToMin(rec.ent1), parseTimeToMin(rec.sai1)],
      [parseTimeToMin(rec.ent2), parseTimeToMin(rec.sai2)],
      [parseTimeToMin(rec.ent3), parseTimeToMin(rec.sai3)],
      [parseTimeToMin(rec.ent4), parseTimeToMin(rec.sai4)],
      [parseTimeToMin(rec.ent5), parseTimeToMin(rec.sai5)]
    ];
    const shifts = [];
    let offset = 0;
    let prevTime = null;
    for (const [s0, e0] of rawPairs) {
      if (s0 === null || e0 === null) continue;
      let s = s0 + offset;
      if (prevTime !== null && s < prevTime) {
        offset += 1440;
        s = s0 + offset;
      }
      let e = e0 + offset;
      if (e < s) {
        offset += 1440;
        e = e0 + offset;
      }
      shifts.push([s, e]);
      prevTime = e;
    }
    return shifts;
  }

  /**
   * Calcula todos os indicadores de um único dia.
   */
  function calcDay(rec, settings, prevExitAbsMin) {
    const cfg = settings || DEFAULT_SETTINGS;
    const wdIdx = getWeekdayIndex(rec.date);
    const wdName = WEEKDAY_NAMES[wdIdx];
    const sched = cfg.schedule[wdIdx] || { expectedMin: 0, lunchMin: 0 };
    const tol = Number(cfg.toleranceMin ?? 10);

    const stdIn = parseTimeToMin(sched.start) ?? 0;
    const stdOut = parseTimeToMin(sched.end) ?? 0;
    const lStart = parseTimeToMin(sched.lunchStart) ?? 720;
    const lEnd = parseTimeToMin(sched.lunchEnd) ?? 780;
    const lDur = sched.lunchMin ?? 60;
    const expectedMin = sched.expectedMin ?? 0;

    const tipo = rec.tipo || 'Normal';
    const acao = rec.acao || 'Banco de horas';
    const shifts = buildShifts(rec);

    // Horas Trabalhadas (H)
    let workedMin = 0;
    if (shifts.length === 1) {
      const [s, e] = shifts[0];
      const span = e - s;
      // Desconta 1h de almoço em dia útil se atravessa todo o intervalo [12:00, 13:00]
      if (expectedMin > 0 && s < lStart && e > lEnd) {
        workedMin = Math.max(0, span - lDur);
      } else {
        workedMin = Math.max(0, span);
      }
    } else if (shifts.length >= 2) {
      workedMin = shifts.reduce((acc, [s, e]) => acc + Math.max(0, e - s), 0);
    }

    // Cálculo de Extra Compensada (compMin / I) e Extra Executada (execMin / J)
    let compMin = 0;
    let execMin = 0;
    let intrajornadaMin = 0; // Tempo faltante de almoço (< 1h) quando houve 2+ turnos

    if (tipo === 'Falta Justificada') {
      compMin = 0;
      execMin = 0;
      // Se trabalhou mesmo marcado como Falta Justificada, mantém workedMin = 0 conforme planilha, ou zera
      if (shifts.length === 0) workedMin = 0;
    } else if (tipo === 'Feriado') {
      if (shifts.length > 0) {
        compMin = 0;
        execMin = workedMin;
      } else {
        compMin = 0;
        execMin = 0;
        workedMin = 0;
      }
    } else if (tipo === 'Falta') {
      compMin = expectedMin;
      execMin = 0;
      workedMin = 0;
    } else if (expectedMin === 0) {
      // Sábado ou Domingo: toda hora trabalhada é extra
      compMin = 0;
      execMin = shifts.length > 0 ? workedMin : 0;
    } else if (shifts.length === 0) {
      // Dia útil normal (ou Folga(DSR) usado como falta compensada) sem batidas
      compMin = expectedMin;
      execMin = 0;
      workedMin = 0;
    } else if (tipo === 'Folga(DSR)') {
      // Folga(DSR) em dia útil COM batidas: tudo vira extra DSR
      compMin = 0;
      execMin = workedMin;
    } else {
      // Dia útil normal (ou ZERADO) com batidas
      const firstIn = shifts[0][0];
      const lastOut = shifts[shifts.length - 1][1];

      // 1) Entrada: atraso (delayIn) ou antecipação (earlyIn)
      let delayIn = 0;
      let earlyIn = 0;
      if (firstIn - stdIn > tol) {
        if (firstIn <= lStart) {
          delayIn = firstIn - stdIn;
        } else if (firstIn < lEnd) {
          delayIn = lStart - stdIn;
        } else {
          delayIn = firstIn - stdIn - lDur;
        }
      } else if (stdIn - firstIn > tol) {
        earlyIn = stdIn - firstIn;
      }

      // 2) Saída e Almoço
      let earlyOut = 0;
      let lateOut = 0;
      let extraLunch = 0;
      let delayLunch = 0;

      if (shifts.length === 1) {
        if (lastOut <= lStart) {
          if (stdOut - lastOut > tol) {
            earlyOut = (lStart - lastOut) + (stdOut - lEnd);
          }
        } else if (lastOut < lEnd) {
          earlyOut = stdOut - lEnd;
          extraLunch = lastOut - lStart;
        } else {
          if (stdOut - lastOut > tol) {
            earlyOut = stdOut - lastOut;
          } else if (lastOut - stdOut > tol) {
            lateOut = lastOut - stdOut;
          }
        }
      } else {
        // 2+ turnos (almoço marcado)
        if (stdOut - lastOut > tol) {
          earlyOut = stdOut - lastOut;
        } else if (lastOut - stdOut > tol) {
          lateOut = lastOut - stdOut;
        }
        // Soma dos intervalos entre turnos
        let gapTotal = 0;
        for (let i = 1; i < shifts.length; i++) {
          gapTotal += Math.max(0, shifts[i][0] - shifts[i - 1][1]);
        }
        if (gapTotal < lDur) {
          extraLunch = lDur - gapTotal;
          intrajornadaMin = extraLunch;
        } else if (gapTotal > lDur) {
          delayLunch = gapTotal - lDur;
        }
      }

      compMin = delayIn + earlyOut + delayLunch;
      execMin = earlyIn + lateOut + extraLunch;
    }

    const extraNetMin = Math.max(0, execMin - compMin); // Coluna K (EXTRA)
    const atrasoNetMin = Math.max(0, compMin - execMin); // Coluna L (ATRASO)

    // Adicional Noturno (22:00 às 05:00)
    const nightMin = calcNightMinutes(
      shifts,
      cfg.nightStartMin ?? 1320,
      cfg.nightEndMin ?? 300
    );

    // Interjornada (descanso mínimo de 11h entre jornadas)
    const dayEpochMin = Math.floor(parseDateISO(rec.date).getTime() / 60000);
    let interjornadaViolationMin = 0;
    let nextAllowedReturnDate = null; // Pode voltar (11h depois)
    if (shifts.length > 0) {
      const firstInAbs = dayEpochMin + shifts[0][0];
      const lastOutAbs = dayEpochMin + shifts[shifts.length - 1][1];
      if (prevExitAbsMin !== null && firstInAbs < prevExitAbsMin + (cfg.interjornadaMin ?? 660)) {
        interjornadaViolationMin = (prevExitAbsMin + (cfg.interjornadaMin ?? 660)) - firstInAbs;
      }
      nextAllowedReturnDate = lastOutAbs + (cfg.interjornadaMin ?? 660);
    }

    return {
      ...rec,
      wdIdx,
      wdName,
      tipo,
      acao,
      expectedMin,
      workedMin,
      compMin,
      execMin,
      extraNetMin,
      atrasoNetMin,
      netMin: extraNetMin - atrasoNetMin,
      intrajornadaMin,
      interjornadaViolationMin,
      nightMin,
      shifts,
      nextAllowedReturnAbsMin: nextAllowedReturnDate,
      lastOutAbsMin: shifts.length > 0 ? (dayEpochMin + shifts[shifts.length - 1][1]) : null
    };
  }

  /**
   * Processa uma lista ordenada de registros diários, calculando o saldo
   * acumulado contínuo (com suporte a 'ZERADO'), picos positivos/negativos e
   * checagem de interjornada entre dias consecutivos.
   */
  function computeTimeline(records, settings) {
    const cfg = settings || DEFAULT_SETTINGS;
    const sorted = [...records].sort((a, b) => a.date.localeCompare(b.date));

    let runningBalanceMin = Number(cfg.initialBalanceMin || 0);
    let prevExitAbsMin = null;
    let minBalanceMin = runningBalanceMin;
    let maxBalanceMin = runningBalanceMin;
    let minBalanceDate = null;
    let maxBalanceDate = null;

    const computed = sorted.map((rec) => {
      const dayRes = calcDay(rec, cfg, prevExitAbsMin);
      if (dayRes.lastOutAbsMin !== null) {
        prevExitAbsMin = dayRes.lastOutAbsMin;
      }
      const prevBal = dayRes.tipo === 'ZERADO' ? 0 : runningBalanceMin;
      runningBalanceMin = prevBal + dayRes.extraNetMin - dayRes.atrasoNetMin;

      if (runningBalanceMin < minBalanceMin) {
        minBalanceMin = runningBalanceMin;
        minBalanceDate = dayRes.date;
      }
      if (runningBalanceMin > maxBalanceMin) {
        maxBalanceMin = runningBalanceMin;
        maxBalanceDate = dayRes.date;
      }

      return {
        ...dayRes,
        prevBalanceMin: prevBal,
        balanceMin: runningBalanceMin
      };
    });

    return {
      rows: computed,
      currentBalanceMin: runningBalanceMin,
      minBalanceMin,
      maxBalanceMin,
      minBalanceDate,
      maxBalanceDate
    };
  }

  /**
   * Gera relatório detalhado para um subconjunto de dias (ex: um mês ou o ano),
   * replicando a tabela "Totais" das abas mensais (Seg..Dom, Feriado, DSR,
   * Intrajornada, Interjornada, Noturno) com acréscimos % e valores em R$.
   */
  function buildReport(rows, settings, periodInfo) {
    const cfg = settings || DEFAULT_SETTINGS;
    const hourlyRate = (cfg.employee.salaryBase || 0) / (cfg.employee.monthlyHours || 220);

    const categories = [
      { key: 'Dom', label: 'Domingo', rate: cfg.rates.sunday, cltMin: 1.00 },
      { key: 'Seg', label: 'Segunda', rate: cfg.rates.weekday, cltMin: 0.50 },
      { key: 'Ter', label: 'Terça', rate: cfg.rates.weekday, cltMin: 0.50 },
      { key: 'Qua', label: 'Quarta', rate: cfg.rates.weekday, cltMin: 0.50 },
      { key: 'Qui', label: 'Quinta', rate: cfg.rates.weekday, cltMin: 0.50 },
      { key: 'Sex', label: 'Sexta', rate: cfg.rates.weekday, cltMin: 0.50 },
      { key: 'Sáb', label: 'Sábado', rate: cfg.rates.saturday, cltMin: 0.50 },
      { key: 'Feriado', label: 'Feriado (trab.)', rate: cfg.rates.holiday, cltMin: 1.00 },
      { key: 'Folga(DSR)', label: 'Folga DSR (trab.)', rate: cfg.rates.dsr, cltMin: 1.00 },
      { key: 'Intrajornada', label: 'Intrajornada (<1h)', rate: cfg.rates.intrajornada, cltMin: 0.50 },
      { key: 'Interjornada', label: 'Interjornada (<11h)', rate: cfg.rates.interjornada, cltMin: 0.50 },
      { key: 'Noturno', label: 'Adic. Noturno (22h-05h)', rate: cfg.rates.night, cltMin: 0.20, isAdditionalOnly: true }
    ];

    const breakdown = {};
    for (const c of categories) {
      breakdown[c.key] = {
        ...c,
        rawExtraMin: 0,
        bancoExtraMin: 0,
        paidExtraMin: 0,
        rawAtrasoMin: 0,
        bancoAtrasoMin: 0,
        paidAtrasoMin: 0,
        weightedExtraMin: 0,
        estimatedValueBRL: 0
      };
    }

    let totalWorkedMin = 0;
    let totalExpectedMin = 0;
    let totalExecMin = 0;
    let totalCompMin = 0;
    let totalExtraNetMin = 0;
    let totalAtrasoNetMin = 0;
    let totalIntraMin = 0;
    let totalInterMin = 0;
    let totalNightMin = 0;
    let workedDays = 0;
    let faltasCount = 0;
    let justifiedCount = 0;
    let holidaysCount = 0;

    for (const r of rows) {
      totalWorkedMin += r.workedMin;
      if (r.tipo === 'Normal' && r.expectedMin > 0) totalExpectedMin += r.expectedMin;
      totalExecMin += r.execMin;
      totalCompMin += r.compMin;
      totalExtraNetMin += r.extraNetMin;
      totalAtrasoNetMin += r.atrasoNetMin;
      totalIntraMin += r.intrajornadaMin;
      totalInterMin += r.interjornadaViolationMin;
      totalNightMin += r.nightMin;

      if (r.workedMin > 0) workedDays++;
      if (r.tipo === 'Falta' || (r.tipo === 'Normal' && r.expectedMin > 0 && r.shifts.length === 0)) {
        faltasCount++;
      }
      if (r.tipo === 'Falta Justificada') justifiedCount++;
      if (r.tipo === 'Feriado') holidaysCount++;

      const isPaid = r.acao === 'Hora extra';

      if (r.tipo === 'Feriado' && r.workedMin > 0) {
        const b = breakdown['Feriado'];
        b.rawExtraMin += r.extraNetMin;
        if (isPaid) b.paidExtraMin += r.extraNetMin;
        else b.bancoExtraMin += r.extraNetMin;
      } else if (r.tipo === 'Folga(DSR)' && r.workedMin > 0) {
        const b = breakdown['Folga(DSR)'];
        b.rawExtraMin += r.extraNetMin;
        if (isPaid) b.paidExtraMin += r.extraNetMin;
        else b.bancoExtraMin += r.extraNetMin;
      } else {
        const b = breakdown[r.wdName];
        if (b) {
          b.rawExtraMin += r.extraNetMin;
          b.rawAtrasoMin += r.atrasoNetMin;
          if (isPaid) {
            b.paidExtraMin += r.extraNetMin;
            b.paidAtrasoMin += r.atrasoNetMin;
          } else {
            b.bancoExtraMin += r.extraNetMin;
            b.bancoAtrasoMin += r.atrasoNetMin;
          }
        }
      }

      if (r.intrajornadaMin > 0) {
        const b = breakdown['Intrajornada'];
        b.rawExtraMin += r.intrajornadaMin;
        if (isPaid) b.paidExtraMin += r.intrajornadaMin;
        else b.bancoExtraMin += r.intrajornadaMin;
      }
      if (r.interjornadaViolationMin > 0) {
        const b = breakdown['Interjornada'];
        b.rawExtraMin += r.interjornadaViolationMin;
        if (isPaid) b.paidExtraMin += r.interjornadaViolationMin;
        else b.bancoExtraMin += r.interjornadaViolationMin;
      }
      if (r.nightMin > 0) {
        const b = breakdown['Noturno'];
        b.rawExtraMin += r.nightMin;
        if (isPaid) b.paidExtraMin += r.nightMin;
        else b.bancoExtraMin += r.nightMin;
      }
    }

    let totalWeightedExtraMin = 0;
    let totalEstimatedBRL = 0;
    const breakdownList = categories.map((c) => {
      const b = breakdown[c.key];
      const mult = c.isAdditionalOnly ? c.rate : (1 + c.rate);
      b.weightedExtraMin = Math.round(b.rawExtraMin * mult);
      b.estimatedValueBRL = (b.rawExtraMin / 60) * hourlyRate * mult;
      if (!c.isAdditionalOnly && c.key !== 'Intrajornada' && c.key !== 'Interjornada') {
        totalWeightedExtraMin += b.weightedExtraMin;
      }
      totalEstimatedBRL += b.estimatedValueBRL;
      return b;
    });

    const periodNetMin = totalExtraNetMin - totalAtrasoNetMin;
    const startBalanceMin = rows.length > 0 ? rows[0].prevBalanceMin : Number(cfg.initialBalanceMin || 0);
    const endBalanceMin = rows.length > 0 ? rows[rows.length - 1].balanceMin : startBalanceMin;

    // Meta diária de compensação (se saldo negativo) nos dias úteis restantes
    let remainingWorkDays = 0;
    if (periodInfo && periodInfo.year && periodInfo.month) {
      const daysInMonth = new Date(periodInfo.year, periodInfo.month, 0).getDate();
      const recordedDates = new Set(rows.map((r) => r.date));
      for (let d = 1; d <= daysInMonth; d++) {
        const iso = `${periodInfo.year}-${String(periodInfo.month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const wd = getWeekdayIndex(iso);
        const isHoliday = Boolean(cfg.holidays && cfg.holidays[iso]);
        if (wd >= 1 && wd <= 5 && !isHoliday && !recordedDates.has(iso)) {
          remainingWorkDays++;
        }
      }
    }

    const dailyGoalMin = (endBalanceMin < 0 && remainingWorkDays > 0)
      ? Math.ceil(Math.abs(endBalanceMin) / remainingWorkDays)
      : 0;

    return {
      totalWorkedMin,
      totalExpectedMin,
      totalExecMin,
      totalCompMin,
      totalExtraNetMin,
      totalAtrasoNetMin,
      periodNetMin,
      startBalanceMin,
      endBalanceMin,
      totalIntraMin,
      totalInterMin,
      totalNightMin,
      workedDays,
      faltasCount,
      justifiedCount,
      holidaysCount,
      remainingWorkDays,
      dailyGoalMin,
      hourlyRate,
      totalWeightedExtraMin,
      totalEstimatedBRL,
      breakdown: breakdownList
    };
  }

  /**
   * Agrupa a linha do tempo por mês (YYYY-MM).
   */
  function groupByMonth(rows) {
    const map = new Map();
    for (const r of rows) {
      const ym = r.date.slice(0, 7);
      if (!map.has(ym)) map.set(ym, []);
      map.get(ym).push(r);
    }
    return map;
  }

  global.TimeCalc = {
    WEEKDAY_NAMES,
    MONTH_NAMES,
    DEFAULT_SETTINGS,
    deepClone,
    parseTimeToMin,
    minToHHMM,
    parseDateISO,
    formatDateBR,
    getWeekdayIndex,
    getWeekdayName,
    calcNightMinutes,
    buildShifts,
    calcDay,
    computeTimeline,
    buildReport,
    groupByMonth
  };
})(window);
