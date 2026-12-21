(function () {
  "use strict";

  const app = document.getElementById("app");
  const spec = window.SCIENCE_GRADE4_SPEC;
  const progressKey = "nitzotz.v2.d";
  const gradeKey = "nitzotz.selected-grade";
  const lessonsById = {};
  const topicsById = {};
  let state = emptyState();
  let storageWarning = "";
  let storageAvailable = true;
  let active = false;
  let initialized = false;
  let searchQuery = "";
  let selectedTopicId = "";
  let teacherView = false;
  let draftAnswers = {};
  let selectedMatches = { term: "", example: "" };
  let pendingFocus = "";
  let lastRenderedHash = "";

  function emptyState() {
    return {
      schemaVersion: 2,
      lessons: {},
      lastLessonId: ""
    };
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[char];
    });
  }

  function text(key, values) {
    if (!spec || !spec.interface || !Object.prototype.hasOwnProperty.call(spec.interface, key)) {
      throw new Error("Missing Grade 4 interface key: " + key);
    }
    let result = spec.interface[key];
    Object.keys(values || {}).forEach(function (name) {
      result = result.split("{" + name + "}").join(String(values[name]));
    });
    return result;
  }

  function svgIcon(topicId) {
    const paths = {
      U01: '<circle cx="20" cy="20" r="11"/><path d="m28 28 9 9M15 20h10m-5-5v10"/>',
      U02: '<path d="m24 5 17 9v20l-17 9-17-9V14l17-9Z"/><path d="m7 14 17 9 17-9M24 23v20"/>',
      U03: '<path d="M24 5C19 14 11 22 11 30a13 13 0 0 0 26 0C37 22 29 14 24 5Z"/><path d="M18 31a6 6 0 0 0 6 6"/>',
      U04: '<path d="M5 18h21c8 0 8-10 1-10-4 0-5 2-6 4m-16 14h30c8 0 8 10 1 10-4 0-5-2-6-4"/>',
      U05: '<path d="M39 7C21 7 9 14 9 28a12 12 0 0 0 12 12C35 40 41 27 39 7Z"/><path d="M11 38 32 16"/>',
      U06: '<circle cx="17" cy="17" r="6"/><circle cx="31" cy="17" r="6"/><circle cx="13" cy="31" r="5"/><circle cx="24" cy="35" r="5"/><circle cx="35" cy="31" r="5"/>',
      U07: '<path d="M24 5 8 22h9L7 35h34L31 22h9L24 5Z"/><path d="M24 35v8"/>',
      U08: '<circle cx="24" cy="9" r="5"/><path d="M24 14v13m0-8-10 7m10-7 10 7m-10 1-8 15m8-15 8 15"/>',
      U09: '<path d="M24 8v12m0 0c-5-8-13-5-13 3v7c0 8 5 12 13 12m0-22c5-8 13-5 13 3v7c0 8-5 12-13 12"/>',
      U10: '<circle cx="24" cy="21" r="11"/><path d="M20 32v5h8v-5m-7 8h6M24 3v4M7 21h5m24 0h5M12 9l4 4m16 0 4-4"/>'
    };
    return '<svg class="g4-svg-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' +
      (paths[topicId] || paths.U01) + '</svg>';
  }

  function findClosest(element, attribute) {
    while (element && element !== app) {
      if (element.getAttribute && element.hasAttribute(attribute)) return element;
      element = element.parentNode;
    }
    return null;
  }

  function validateSpec() {
    if (!spec || !Array.isArray(spec.topics) || !Array.isArray(spec.lessons) ||
        !Array.isArray(spec.legacyMapping) || !spec.interface) {
      return "The Grade 4 curriculum data did not load.";
    }
    const requiredMessages = [
      "HOME.02", "HOME.03", "HOME.04", "HOME.05", "HOME.06", "HOME.07", "HOME.08",
      "HOME.09", "HOME.10", "HOME.11", "HOME.12", "HOME.13", "HOME.14", "HOME.15",
      "HOME.17", "HOME.18", "HOME.19", "HOME.20", "HOME.21", "HOME.22", "HOME.23",
      "HOME.25",
      "FIND.01", "FIND.02", "FIND.03", "FIND.04", "FIND.05",
      "FIND.06", "FIND.07", "FIND.08", "UNIT.01", "UNIT.02", "UNIT.03", "UNIT.04",
      "UNIT.05", "UNIT.06", "UNIT.07", "UNIT.08", "UNIT.09", "UNIT.10", "UNIT.11",
      "UNIT.12", "UNIT.13", "UNIT.14", "UNIT.15", "UNIT.16", "UNIT.17", "UNIT.18",
      "UNIT.21",
      "UNIT.19", "UNIT.20", "STEP.01", "STEP.02", "STEP.03", "STEP.04", "STEP.05",
      "STEP.06", "STEP.07", "STEP.08", "STEP.09", "STEP.10", "STEP.11", "STEP.12",
      "STEP.13", "STEP.14", "STEP.15", "STEP.16", "STEP.17", "STEP.18", "STEP.19",
      "TERM.01", "TERM.02", "TERM.03", "TERM.04", "TERM.05", "TERM.06", "TERM.07",
      "TERM.08", "TERM.09", "TERM.10", "TERM.11", "TERM.12", "TERM.13", "TERM.14",
      "TERM.15", "GAME.01", "GAME.02", "GAME.03", "GAME.04", "GAME.05", "GAME.06",
      "GAME.07", "GAME.08", "GAME.09", "GAME.10", "GAME.11", "GAME.12", "GAME.13",
      "QUIZ.01", "QUIZ.02", "QUIZ.03", "QUIZ.04", "QUIZ.05", "QUIZ.06", "QUIZ.07",
      "QUIZ.08", "QUIZ.09", "QUIZ.10", "QUIZ.11", "QUIZ.12", "QUIZ.13", "QUIZ.14",
      "QUIZ.15", "QUIZ.16", "QUIZ.17", "QUIZ.18", "AUDIO.01", "AUDIO.02", "AUDIO.03",
      "ERR.01", "ERR.02", "ERR.03", "ERR.04", "ERR.05", "ERR.06", "ERR.07",
      "TEACH.01", "TEACH.02", "TEACH.03", "TEACH.04", "TEACH.05", "TEACH.06",
      "TEACH.07", "TEACH.08", "TEACH.09", "TEACH.10", "TEACH.11", "TEACH.12",
      "TEACH.13", "TEACH.14", "TEACH.15", "TEACH.16", "TEACH.17", "TEACH.18"
    ];
    const missing = requiredMessages.filter(function (key) {
      return !Object.prototype.hasOwnProperty.call(spec.interface, key);
    });
    if (missing.length) return "Missing interface messages: " + missing.join(", ");
    if (spec.topics.length !== 10 || spec.lessons.length !== 50 ||
        spec.legacyMapping.length !== 66) {
      return "The Grade 4 curriculum data is incomplete.";
    }
    let invalidRecord = "";
    spec.topics.forEach(function (topic) {
      if (!topic.id || !topic.title || !topic.summary || topicsById[topic.id]) {
        invalidRecord = "Invalid or duplicate Grade 4 topic: " + topic.id;
        return;
      }
      topicsById[topic.id] = topic;
    });
    spec.lessons.forEach(function (lesson) {
      if (!lesson.id || !lesson.title || !topicsById[lesson.topicId] ||
          !Array.isArray(lesson.concepts) || lesson.concepts.length !== 3 ||
          !lesson.task || !lesson.challenge || !lesson.teacher || lessonsById[lesson.id]) {
        invalidRecord = "Invalid or duplicate Grade 4 lesson: " + lesson.id;
        return;
      }
      lessonsById[lesson.id] = lesson;
    });
    return invalidRecord;
  }

  function readSelectedGrade() {
    try {
      return localStorage.getItem(gradeKey) || "";
    } catch (error) {
      storageWarning = text("ERR.01");
      return "";
    }
  }

  function setSelectedGrade(grade) {
    try {
      localStorage.setItem(gradeKey, String(grade));
    } catch (error) {
      storageWarning = text("ERR.01");
    }
  }

  function validState(value) {
    if (!value || typeof value !== "object" || Array.isArray(value) ||
        value.schemaVersion !== 2 || !value.lessons ||
        typeof value.lessons !== "object" || Array.isArray(value.lessons) ||
        typeof value.lastLessonId !== "string" ||
        (value.lastLessonId && !lessonsById[value.lastLessonId])) return false;
    return Object.keys(value.lessons).every(function (lessonId) {
      const record = value.lessons[lessonId];
      const lesson = lessonsById[lessonId];
      if (!lesson || !record ||
          typeof record !== "object" || Array.isArray(record) ||
          ["not_started", "in_progress", "completed"].indexOf(record.status) === -1 ||
          !record.terms || typeof record.terms !== "object" || Array.isArray(record.terms) ||
          !Array.isArray(record.gameMatches) || !record.challenge ||
          typeof record.challenge !== "object" || Array.isArray(record.challenge)) {
        return false;
      }
      const conceptKeys = {};
      lesson.concepts.forEach(function (concept) {
        conceptKeys[concept.key] = true;
        conceptKeys["open_" + concept.key] = true;
      });
      const validTerms = Object.keys(record.terms).every(function (key) {
        return conceptKeys[key] && typeof record.terms[key] === "boolean";
      });
      const challenge = record.challenge;
      return validTerms &&
        Number.isInteger(record.stage) && record.stage >= 1 && record.stage <= 3 &&
        Number.isInteger(record.gameAttempts) && record.gameAttempts >= 0 &&
        typeof record.gameSkipped === "boolean" &&
        typeof record.selfAssessed === "boolean" &&
        record.gameMatches.length <= 3 &&
        record.gameMatches.every(function (key, index) {
          return conceptKeys[key] && key.indexOf("open_") !== 0 &&
            record.gameMatches.indexOf(key) === index;
        }) &&
        Number.isInteger(challenge.attempts) && challenge.attempts >= 0 &&
        typeof challenge.solved === "boolean" &&
        typeof challenge.revealed === "boolean" &&
        (!challenge.revealed || challenge.solved) &&
        Number.isInteger(challenge.selected) &&
        challenge.selected >= -1 && challenge.selected <= 2 &&
        (record.status !== "completed" || challenge.solved) &&
        (record.completedAt === undefined || typeof record.completedAt === "string") &&
        (record.migrated === undefined || typeof record.migrated === "boolean");
    });
  }

  function oldLessonData() {
    if (!Array.isArray(window.SCIENCE_LESSONS)) return [];
    return window.SCIENCE_LESSONS.filter(function (lesson) {
      return lesson.grade === 4;
    });
  }

  function migrateLegacyProgress(legacy) {
    const migrated = emptyState();
    const oldLessons = oldLessonData();
    const idCounts = {};
    oldLessons.forEach(function (lesson) {
      idCounts[lesson.id] = (idCounts[lesson.id] || 0) + 1;
    });
    const sourceRowsByTarget = {};
    const targetsBySource = {};
    spec.legacyMapping.forEach(function (row) {
      (sourceRowsByTarget[row.lessonId] || (sourceRowsByTarget[row.lessonId] = [])).push(row);
      (targetsBySource[row.oldNumber] || (targetsBySource[row.oldNumber] = [])).push(row.lessonId);
    });

    Object.keys(sourceRowsByTarget).forEach(function (lessonId) {
      const sourceRows = sourceRowsByTarget[lessonId];
      let allCompleted = sourceRows.length > 0;
      let hasProgress = false;
      let hasAmbiguousSource = false;
      let hasSplitSource = false;
      sourceRows.forEach(function (row) {
        const oldLesson = oldLessons[row.oldNumber - 1];
        const oldRecord = oldLesson && legacy[oldLesson.id];
        if (oldLesson && idCounts[oldLesson.id] > 1) hasAmbiguousSource = true;
        if ((targetsBySource[row.oldNumber] || []).length > 1) hasSplitSource = true;
        if (oldRecord) hasProgress = true;
        if (!oldRecord || oldRecord.completed !== true) allCompleted = false;
      });
      if (allCompleted && !hasAmbiguousSource && !hasSplitSource) {
        migrated.lessons[lessonId] = {
          status: "completed",
          stage: 3,
          terms: {},
          gameMatches: [],
          gameAttempts: 0,
          gameSkipped: false,
          selfAssessed: false,
          challenge: { attempts: 0, solved: true, revealed: false, selected: -1 },
          completedAt: new Date().toISOString(),
          migrated: true
        };
      } else if (hasProgress) {
        migrated.lessons[lessonId] = {
          status: "in_progress",
          stage: 1,
          terms: {},
          gameMatches: [],
          gameAttempts: 0,
          gameSkipped: false,
          selfAssessed: false,
          challenge: { attempts: 0, solved: false, revealed: false, selected: -1 },
          migrated: true
        };
      }
    });
    return migrated;
  }

  function loadState() {
    let saved;
    try {
      saved = localStorage.getItem(progressKey);
    } catch (error) {
      storageAvailable = false;
      storageWarning = text("ERR.01");
      return emptyState();
    }
    if (saved !== null) {
      let parsed;
      try {
        parsed = JSON.parse(saved);
      } catch (error) {
        storageAvailable = false;
        storageWarning = text("ERR.07");
        return emptyState();
      }
      if (!validState(parsed)) {
        storageAvailable = false;
        storageWarning = text("ERR.07");
        return emptyState();
      }
      return parsed;
    }

    let legacy = {};
    try {
      const rawLegacy = localStorage.getItem("nitzotz-progress-v1");
      if (rawLegacy) {
        const parsedLegacy = JSON.parse(rawLegacy);
        if (parsedLegacy && typeof parsedLegacy === "object" && !Array.isArray(parsedLegacy)) {
          legacy = parsedLegacy;
        } else {
          storageWarning = text("ERR.07");
        }
      }
    } catch (error) {
      storageWarning = text("ERR.07");
    }
    const migrated = migrateLegacyProgress(legacy);
    if (Object.keys(migrated.lessons).length) saveState(migrated);
    return migrated;
  }

  function saveState(nextState) {
    if (nextState) state = nextState;
    if (!storageAvailable) return;
    try {
      localStorage.setItem(progressKey, JSON.stringify(state));
    } catch (error) {
      storageAvailable = false;
      storageWarning = text("ERR.01");
      showStorageNotice();
    }
  }

  function showStorageNotice() {
    const notice = document.getElementById("storage-notice");
    if (notice) notice.textContent = storageWarning || "";
    const persistenceNote = document.getElementById("storage-persistence-note");
    if (persistenceNote) {
      persistenceNote.textContent = storageWarning ? "" : "הלמידה נשמרת במכשיר הזה בלבד";
    }
  }

  function lessonRecord(lessonId) {
    let record = state.lessons[lessonId];
    if (!record) {
      record = {
        status: "not_started",
        stage: 1,
        terms: {},
        gameMatches: [],
        gameAttempts: 0,
        gameSkipped: false,
        selfAssessed: false,
        challenge: { attempts: 0, solved: false, revealed: false, selected: -1 }
      };
      state.lessons[lessonId] = record;
    }
    return record;
  }

  function completed(lesson) {
    const record = state.lessons[lesson.id];
    return Boolean(record && record.status === "completed");
  }

  function allLessons() {
    return spec.lessons.slice().sort(function (left, right) {
      return left.topicId.localeCompare(right.topicId) || left.order - right.order;
    });
  }

  function baseLessons() {
    return allLessons().filter(function (lesson) { return !lesson.optional; });
  }

  function completedBaseCount() {
    return baseLessons().filter(completed).length;
  }

  function completedOptionalCount(topicId) {
    return allLessons().filter(function (lesson) {
      return lesson.optional && lesson.topicId === topicId && completed(lesson);
    }).length;
  }

  function lessonsForTopic(topicId, optional) {
    return allLessons().filter(function (lesson) {
      return lesson.topicId === topicId && lesson.optional === optional;
    });
  }

  function topicCompleted(topicId) {
    const items = lessonsForTopic(topicId, false);
    return items.length > 0 && items.every(completed);
  }

  function topicProgressText(topicId) {
    const items = lessonsForTopic(topicId, false);
    const done = items.filter(completed).length;
    return text("UNIT.02", { done: done, total: items.length });
  }

  function overallProgress() {
    const done = completedBaseCount();
    const total = baseLessons().length;
    const percentage = total ? Math.round(done * 100 / total) : 0;
    const label = text("HOME.12", { done: done, total: total });
    return '<section class="g4-progress" aria-label="' + escapeHtml(label) + '">' +
      '<div class="g4-progress-heading"><strong>' + escapeHtml(label) + '</strong>' +
      '<span>' + percentage + '%</span></div><progress max="' + total + '" value="' + done +
      '" aria-label="' + escapeHtml(label) + '">' + percentage + '%</progress></section>';
  }

  function parseRoute(hash) {
    if (!hash || hash === "#" || hash === "#/g/4") return { type: "home" };
    if (hash === "#/g/6") return { type: "grade6" };
    let match = hash.match(/^#\/t\/(U\d{2})$/);
    if (match) return { type: "topic", topicId: match[1] };
    match = hash.match(/^#\/d\/(D\d{2})\/([1-3])$/);
    if (match) return { type: "lesson", lessonId: match[1], step: Number(match[2]) };
    return { type: "invalid" };
  }

  function shouldStart() {
    const route = parseRoute(window.location.hash);
    return route.type !== "grade6";
  }

  function routeHash(route) {
    if (route.type === "home") return "#/g/4";
    if (route.type === "topic") return "#/t/" + route.topicId;
    return "#/d/" + route.lessonId + "/" + route.step;
  }

  function captureView() {
    return {
      grade4View: true,
      searchQuery: searchQuery,
      selectedTopicId: selectedTopicId,
      scrollY: window.scrollY || window.pageYOffset || 0,
      focusId: document.activeElement && document.activeElement.id ?
        document.activeElement.id : ""
    };
  }

  function restoreView(view) {
    if (!view || !view.grade4View) return;
    searchQuery = typeof view.searchQuery === "string" ? view.searchQuery : "";
    selectedTopicId = typeof view.selectedTopicId === "string" ? view.selectedTopicId : "";
    window.requestAnimationFrame(function () {
      window.scrollTo(0, Number(view.scrollY) || 0);
      if (view.focusId) {
        const target = document.getElementById(view.focusId);
        if (target) target.focus({ preventScroll: true });
      }
      history.replaceState(captureView(), "", window.location.href);
    });
  }

  function updateUrl(route, mode) {
    const hash = routeHash(route);
    if (mode === "push") {
      history.replaceState(captureView(), "", window.location.href);
      history.pushState(null, "", hash);
    } else {
      history.replaceState(captureView(), "", hash);
    }
    lastRenderedHash = window.location.hash;
  }

  function stopSpeech() {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  }

  function navigate(route, mode) {
    stopSpeech();
    const currentRoute = parseRoute(window.location.hash);
    if (route.type !== "lesson" || currentRoute.type !== "lesson" ||
        route.lessonId !== currentRoute.lessonId) {
      teacherView = false;
    }
    pendingFocus = "";
    updateUrl(route, mode || "push");
    renderRoute();
    window.scrollTo(0, 0);
    history.replaceState(captureView(), "", window.location.href);
  }

  function searchMatches(lesson, query) {
    const topic = topicsById[lesson.topicId];
    const oldTitles = spec.legacyMapping.filter(function (row) {
      return row.lessonId === lesson.id;
    }).map(function (row) { return row.oldTitle; });
    const content = [
      lesson.id,
      lesson.title,
      lesson.opening,
      lesson.explanations.join(" "),
      lesson.task.activity,
      lesson.task.openQuestion,
      topic.title,
      topic.opening,
      topic.summary,
      lesson.concepts.map(function (concept) {
        return concept.term + " " + concept.definition + " " + concept.example;
      }).join(" "),
      oldTitles.join(" ")
    ].join(" ").toLocaleLowerCase("he");
    return content.indexOf(query.toLocaleLowerCase("he")) !== -1;
  }

  function lessonRouteButton(lesson, index, total) {
    const record = state.lessons[lesson.id];
    const done = completed(lesson);
    const action = done ? text("UNIT.14") :
      record && record.status === "in_progress" ? text("UNIT.19") : text("UNIT.20");
    const position = lesson.optional ? text("UNIT.04") :
      index >= 0 && total > 0 ? text("UNIT.17", { index: index + 1, total: total }) : "";
    return '<button id="g4-lesson-' + escapeHtml(lesson.id) +
      '" class="g4-lesson-card' + (done ? " is-done" : "") +
      (lesson.optional ? " is-optional" : "") + '" type="button" data-route="#/d/' +
      escapeHtml(lesson.id) + '/' + (record && record.stage ? record.stage : 1) +
      '" aria-label="' + escapeHtml(lesson.title + ". " + action) + '">' +
      '<span class="g4-lesson-icon" aria-hidden="true">' + svgIcon(lesson.topicId) + '</span>' +
    '<span class="g4-lesson-copy"><span class="g4-lesson-meta">' + escapeHtml(position) +
      (done ? " · " + escapeHtml(text("UNIT.13")) : "") +
      '</span><strong>' + escapeHtml(lesson.title) + '</strong></span>' +
      '<span class="g4-lesson-action">' + escapeHtml(action) + '</span></button>';
  }

  function renderGradeChoice() {
    active = true;
    document.title = text("HOME.16");
    app.innerHTML =
      '<section class="g4-home g4-choice">' +
        '<div class="g4-hero"><span class="g4-hero-icon" aria-hidden="true">' + svgIcon("U01") + '</span>' +
          '<h1 id="g4-grade-choice-title" tabindex="-1">' + escapeHtml(text("HOME.02")) + '</h1>' +
          '<p>' + escapeHtml(text("HOME.25")) + '</p></div>' +
        renderLearningGuide() +
        '<div class="g4-grade-choice" role="group" aria-label="' + escapeHtml(text("HOME.04")) + '">' +
          '<h2>' + escapeHtml(text("HOME.04")) + '</h2>' +
            '<button id="g4-grade-choice-4" class="g4-grade-button g4-grade-four" type="button" data-grade-choice="4">' +
            '<span aria-hidden="true">' + svgIcon("U01") + '</span><strong>' + escapeHtml(text("HOME.05")) + '</strong>' +
          '</button>' +
          '<button id="g4-grade-choice-6" class="g4-grade-button g4-grade-six" type="button" data-grade-choice="6">' +
            '<span aria-hidden="true">' + svgIcon("U10") + '</span><strong>' + escapeHtml(text("HOME.06")) + '</strong>' +
          '</button>' +
        '</div>' +
        '<p class="g4-book-link"><a href="https://edu.kinbooks.co.il/book/%D7%9E%D7%A1%D7%A2-%D7%9E%D7%93%D7%A2-%D7%93" target="_blank" rel="noopener noreferrer">' +
            escapeHtml(text("HOME.13")) + '</a></p>' +
      '</section>';
    showStorageNotice();
    focusAfterRender("g4-grade-choice-title");
  }

  function getStartLesson() {
    const lastId = state.lastLessonId;
    const lastRecord = lastId && state.lessons[lastId];
    if (lastRecord && lastRecord.status === "in_progress" && lessonsById[lastId]) {
      return lessonsById[lastId];
    }
    const nextBase = baseLessons().find(function (lesson) { return !completed(lesson); });
    if (nextBase) return nextBase;
    const nextOptional = allLessons().find(function (lesson) {
      return lesson.optional && !completed(lesson);
    });
    return nextOptional || baseLessons()[0];
  }

  function homeActionLabel(lesson) {
    if (completedBaseCount() === baseLessons().length) return text("HOME.10");
    const record = lesson && state.lessons[lesson.id];
    return record && record.status === "in_progress" ?
      text("HOME.08") : text("HOME.07");
  }

  function renderLearningGuide() {
    const steps = ["HOME.21", "HOME.22"];
    return '<aside class="g4-learning-guide" aria-labelledby="g4-learning-guide-title">' +
      '<header class="g4-learning-guide-header">' +
        '<span class="g4-learning-guide-icon" aria-hidden="true">🧭</span>' +
        '<div><h2 id="g4-learning-guide-title">' + escapeHtml(text("HOME.19")) + '</h2>' +
        '<p>' + escapeHtml(text("HOME.20")) + '</p></div></header>' +
      '<ol class="g4-learning-guide-steps">' + steps.map(function (key, index) {
        return '<li><span class="g4-guide-step-number" aria-hidden="true">' +
          (index + 1) + '</span><p>' + escapeHtml(text(key)) + '</p></li>';
      }).join("") + '</ol>' +
      '<p class="g4-learning-guide-note"><span aria-hidden="true">✨</span>' +
        escapeHtml(text("HOME.23")) + '</p></aside>';
  }

  function renderTopicCards() {
    return spec.topics.map(function (topic) {
      const items = lessonsForTopic(topic.id, false);
      const done = items.filter(completed).length;
      const topicDone = topicCompleted(topic.id);
      const progressLabel = topicDone ? text("UNIT.06") :
        done ? text("UNIT.08") : text("UNIT.07");
      return '<button id="g4-topic-' + escapeHtml(topic.id) +
        '" class="g4-topic-card' + (topicDone ? " is-done" : "") +
        '" type="button" data-route="#/t/' + escapeHtml(topic.id) +
        '" aria-label="' + escapeHtml(topic.title + ". " +
          text("UNIT.02", { done: done, total: items.length })) + '">' +
        '<span class="g4-topic-icon" aria-hidden="true">' + svgIcon(topic.id) + '</span>' +
        '<span class="g4-topic-copy"><strong>' + escapeHtml(topic.title) + '</strong>' +
        '<span class="g4-topic-question">' + escapeHtml(topic.opening) + '</span>' +
        '<span class="g4-topic-progress">' + escapeHtml(topicProgressText(topic.id)) +
          ' · ' + escapeHtml(progressLabel) + '</span></span></button>';
    }).join("");
  }

  function renderSearchResults() {
    const query = searchQuery.trim();
    const matching = allLessons().filter(function (lesson) {
      return (!query || searchMatches(lesson, query)) &&
        (!selectedTopicId || lesson.topicId === selectedTopicId);
    });
    const label = text("FIND.05", { count: matching.length });
    return '<section class="g4-search-results" aria-labelledby="g4-results-heading">' +
      '<div class="g4-section-heading"><h2 id="g4-results-heading">' +
      escapeHtml(text("FIND.08")) + '</h2><span role="status" aria-label="' +
      escapeHtml(label) + '">' + escapeHtml(label) + '</span></div>' +
      (matching.length ? matching.map(function (lesson) {
        return lessonRouteButton(lesson, 0, 0);
      }).join("") : '<p class="g4-empty-state">' + escapeHtml(text("FIND.03")) + '</p>') +
      '<button class="g4-text-button" type="button" data-action="all-topics">' +
        escapeHtml(text("FIND.04")) + '</button></section>';
  }

  function unfinishedTerms() {
    const result = [];
    const seen = {};
    allLessons().forEach(function (lesson) {
      const record = state.lessons[lesson.id];
      if (!lesson || !record || record.status === "not_started") return;
      lesson.concepts.forEach(function (concept) {
        const key = concept.term.toLocaleLowerCase("he").replace(/[\s\u200f\u200e]/g, "");
        if (!record.terms[concept.key] && !seen[key]) {
          seen[key] = true;
          result.push({ lesson: lesson, concept: concept, stage: record.stage || 1 });
        }
      });
    });
    return result;
  }

  function renderVocabularyReview() {
    const items = unfinishedTerms();
    const visited = Object.keys(state.lessons).some(function (lessonId) {
      return lessonsById[lessonId] && state.lessons[lessonId].status !== "not_started";
    });
    return '<details class="g4-vocabulary-review">' +
      '<summary><span id="g4-vocabulary-review-title">' + escapeHtml(text("TERM.15")) +
        '</span>' + (items.length ? '<small>' + escapeHtml(text("TERM.08")) + '</small>' : '') +
      '</summary>' +
      (!visited ? '<p>' + escapeHtml(text("TERM.12")) + '</p>' :
        !items.length ? '<p>' + escapeHtml(text("TERM.11")) + '</p>' :
          '<div class="g4-review-word-list">' + items.map(function (item) {
            return '<button class="g4-review-word" type="button" data-route="#/d/' +
              escapeHtml(item.lesson.id) + '/' + item.stage + '" aria-label="' +
              escapeHtml(text("TERM.14", {
                term: item.concept.term,
                lesson: item.lesson.title
              })) + '">' + escapeHtml(item.concept.term) +
              '<span>' + escapeHtml(item.lesson.title) + '</span></button>';
          }).join("") + '</div>') +
      '</details>';
  }

  function renderHome() {
    active = true;
    teacherView = false;
    document.title = text("HOME.16");
    const startLesson = getStartLesson();
    const startRecord = startLesson && state.lessons[startLesson.id];
    const startStep = startRecord && startRecord.stage ? startRecord.stage : 1;
    const continueName = startLesson ? text("HOME.09", { lesson: startLesson.title }) : "";
    const query = searchQuery.trim();
    const allBaseDone = completedBaseCount() === baseLessons().length;
    app.innerHTML =
      '<section class="g4-home">' +
        '<div class="g4-hero"><span class="g4-hero-icon" aria-hidden="true">' + svgIcon("U01") + '</span>' +
          '<p class="g4-eyebrow">' + escapeHtml(text("HOME.01")) + '</p>' +
          '<h1 id="g4-home-title" tabindex="-1">' + escapeHtml(text("HOME.02")) + '</h1>' +
          '<p>' + escapeHtml(text("HOME.03")) + '</p>' +
          '<button id="g4-continue-button" class="g4-primary-button" type="button" data-route="' +
            "#/d/" + startLesson.id + "/" + startStep + '">' +
            escapeHtml(homeActionLabel(startLesson)) + ' <span aria-hidden="true">←</span></button>' +
          (continueName ? '<span class="g4-continue-name">' + escapeHtml(continueName) + '</span>' : '') +
          (allBaseDone ? '<p class="g4-all-base-done">' + escapeHtml(text("HOME.15")) +
            '</p>' : '') +
        '</div>' +
        overallProgress() +
        '<div class="g4-home-toolbar">' +
          '<label for="grade4-search">' + escapeHtml(text("FIND.01")) + '</label>' +
          '<div class="g4-search-row"><input id="grade4-search" type="search" value="' +
            escapeHtml(searchQuery) + '" placeholder="' + escapeHtml(text("FIND.02")) +
            '" autocomplete="off" aria-controls="grade4-search-results">' +
            (query ? '<button class="g4-icon-button" type="button" data-action="clear-search" aria-label="' +
              escapeHtml(text("FIND.07")) + '">×</button>' : '') +
          '</div>' +
          '<label for="grade4-topic-filter">' + escapeHtml(text("FIND.06")) + '</label>' +
          '<select id="grade4-topic-filter"><option value="">' +
            escapeHtml(text("FIND.06")) + '</option>' +
            spec.topics.map(function (topic) {
              return '<option value="' + escapeHtml(topic.id) + '"' +
                (selectedTopicId === topic.id ? " selected" : "") + '>' +
                escapeHtml(topic.title) + '</option>';
            }).join("") +
          '</select>' +
          '<button class="g4-switch-grade" type="button" data-action="switch-grade">' +
            escapeHtml(text("HOME.06")) + '</button>' +
        '</div>' +
        (query || selectedTopicId ? '<div id="grade4-search-results">' + renderSearchResults() + '</div>' :
          '<section class="g4-topic-overview" aria-labelledby="g4-topics-heading">' +
            '<div class="g4-section-heading"><div><h2 id="g4-topics-heading">' +
              escapeHtml(text("HOME.11")) + '</h2>' +
              '<p>' + escapeHtml(text("UNIT.05")) + '</p></div>' +
              '<span class="g4-overall-count">' + escapeHtml(text("HOME.12", {
                done: completedBaseCount(), total: baseLessons().length
              })) + '</span></div>' +
            '<div class="g4-topic-grid">' + renderTopicCards() + '</div>' +
          '</section>') +
        renderVocabularyReview() +
        '<p class="g4-book-link"><a href="https://edu.kinbooks.co.il/book/%D7%9E%D7%A1%D7%A2-%D7%9E%D7%93%D7%A2-%D7%93" target="_blank" rel="noopener noreferrer">' +
          escapeHtml(text("HOME.13")) + '</a></p>' +
        '<p class="g4-save-note">' + escapeHtml(storageWarning || text("HOME.14")) + '</p>' +
      '</section>';
    showStorageNotice();
    focusAfterRender(pendingFocus || "g4-home-title");
  }

  function renderTopic(topic) {
    active = true;
    teacherView = false;
    selectedTopicId = topic.id;
    document.title = topic.title + " — ניצוץ";
    const base = lessonsForTopic(topic.id, false);
    const optional = lessonsForTopic(topic.id, true);
    const done = base.filter(completed).length;
    const optionalDone = completedOptionalCount(topic.id);
    const allDone = base.length > 0 && done === base.length;
    app.innerHTML =
      '<section class="g4-topic-page">' +
        '<nav class="g4-page-nav" aria-label="' + escapeHtml(text("HOME.11")) + '">' +
          '<button id="g4-back-home" class="g4-text-button" type="button" data-route="#/g/4">' +
            '← ' + escapeHtml(text("UNIT.11")) + '</button>' +
          '<button class="g4-switch-grade" type="button" data-action="switch-grade">' +
            escapeHtml(text("HOME.06")) + '</button></nav>' +
        overallProgress() +
        '<header class="g4-topic-header">' +
          '<span class="g4-topic-icon" aria-hidden="true">' + svgIcon(topic.id) + '</span>' +
          '<h1 id="g4-topic-title" tabindex="-1">' + escapeHtml(topic.title) + '</h1>' +
          '<p class="g4-topic-opening">' + escapeHtml(topic.opening) + '</p>' +
          '<p class="g4-topic-progress">' + escapeHtml(topicProgressText(topic.id)) +
                ' · ' + escapeHtml(allDone ? text("UNIT.06") : done ? text("UNIT.08") : text("UNIT.07")) +
                '</p>' +
          (optional.length ? '<p class="g4-enrichment-count">' +
            escapeHtml(text("UNIT.18", { done: optionalDone, total: optional.length })) + '</p>' : '') +
        '</header>' +
        '<section class="g4-topic-summary" aria-labelledby="g4-summary-title">' +
          '<h2 id="g4-summary-title" tabindex="-1">' +
            escapeHtml(text("UNIT.09", { topic: topic.title.replace(/[?؟]+$/, "") })) + '</h2>' +
          '<p>' + escapeHtml(topic.summary) + '</p>' +
          '<h3>' + escapeHtml(text("UNIT.10")) + '</h3>' +
          '<p>' + escapeHtml(topic.endQuestion) + '</p>' +
        '</section>' +
        '<section class="g4-lesson-list g4-topic-subtopics" aria-labelledby="g4-base-lessons">' +
          '<div class="g4-section-heading"><h2 id="g4-base-lessons">' +
            escapeHtml(text("UNIT.21")) + '</h2>' +
            '<span>' + escapeHtml(text("UNIT.02", { done: done, total: base.length })) + '</span></div>' +
          '<div class="g4-subtopic-grid">' + base.map(function (lesson, index) {
            return lessonRouteButton(lesson, index, base.length);
          }).join("") + '</div>' +
        '</section>' +
        (optional.length ? '<section class="g4-lesson-list g4-enrichment g4-topic-subtopics" aria-labelledby="g4-enrichment-title">' +
          '<div class="g4-section-heading"><div><h2 id="g4-enrichment-title">' +
            escapeHtml(text("UNIT.03")) + '</h2><p>' + escapeHtml(text("UNIT.05")) +
            '</p></div><span class="g4-optional-label">' + escapeHtml(text("UNIT.04")) +
            '</span></div><div class="g4-subtopic-grid">' + optional.map(function (lesson, index) {
              return lessonRouteButton(lesson, index, optional.length);
            }).join("") + '</div></section>' : '') +
        (allDone ? '<aside class="g4-topic-complete" role="status">' +
          '<strong>' + escapeHtml(text("UNIT.06")) + '</strong>' +
          '<p>' + escapeHtml(text("UNIT.16")) + '</p>' +
          '<button class="g4-text-button" type="button" data-action="topic-summary">' +
            escapeHtml(text("UNIT.15")) + '</button></aside>' : '') +
      '</section>';
    showStorageNotice();
    focusAfterRender(pendingFocus || "g4-topic-title");
  }

  function lessonNumber(lesson) {
    return baseLessons().indexOf(lesson) + 1;
  }

  function renderLessonProgress(lesson, record) {
    const baseCount = baseLessons().length;
    const completedCount = completedBaseCount();
    const position = lesson.optional ? text("UNIT.04") :
      text("UNIT.17", { index: lessonNumber(lesson), total: baseCount });
    return '<section class="g4-lesson-progress">' + overallProgress() +
      '<div class="g4-lesson-context"><span>' + escapeHtml(text("STEP.17")) + '</span>' +
      '<span>' + escapeHtml(position) + '</span>' +
      '<span>' + escapeHtml(topicsById[lesson.topicId].title) + '</span></div>' +
      (record.status === "completed" ? '<p class="g4-completed-note">' +
        escapeHtml(text("STEP.15")) + '</p>' : '') +
      '</section>';
  }

  function stageTabs(lesson, step) {
    const labels = [text("STEP.01"), text("STEP.02"), text("STEP.03")];
    return '<nav class="g4-step-nav" aria-label="' + escapeHtml(text("STEP.11")) + '">' +
      labels.map(function (label, index) {
        const number = index + 1;
        return '<button id="g4-step-route-' + escapeHtml(lesson.id + "-" + number) +
          '" type="button" class="g4-step-tab' + (step === number ? " is-active" : "") +
          (number < step ? " is-past" : "") + '" data-route="#/d/' + escapeHtml(lesson.id) +
          '/' + number + '" aria-current="' + (step === number ? "step" : "false") + '">' +
          '<span>' + number + '</span><strong>' + escapeHtml(label) + '</strong></button>';
      }).join("") + '</nav>';
  }

  function renderConcepts(lesson, record) {
    const checkedCount = lesson.concepts.filter(function (concept) {
      return Boolean(record.terms[concept.key]);
    }).length;
    return '<section class="g4-concepts" aria-labelledby="g4-terms-title">' +
      '<div class="g4-section-heading"><div><h3 id="g4-terms-title">' +
        escapeHtml(text("TERM.01")) + '</h3><p>' + escapeHtml(text("TERM.02")) +
        '</p></div><span class="g4-term-count" aria-live="polite">' +
          escapeHtml(text("TERM.05", { count: checkedCount })) + '</span></div>' +
      lesson.concepts.map(function (concept) {
        const definitionOpen = Boolean(record.terms["open_" + concept.key]);
        const checked = Boolean(record.terms[concept.key]);
        return '<article class="g4-concept-card">' +
          '<label class="g4-concept-check" for="g4-term-' + escapeHtml(lesson.id + "-" + concept.key) + '">' +
            '<input id="g4-term-' + escapeHtml(lesson.id + "-" + concept.key) +
              '" type="checkbox" data-term-check="' + escapeHtml(concept.key) + '"' +
              (checked ? " checked" : "") + ' aria-label="' +
              escapeHtml(text("TERM.09", { term: concept.term })) + '">' +
            '<strong>' + escapeHtml(concept.term) + '</strong></label>' +
          '<button class="g4-text-button" type="button" data-action="toggle-definition" ' +
            'id="g4-toggle-' + escapeHtml(lesson.id + "-" + concept.key) +
            '" data-concept-key="' + escapeHtml(concept.key) + '" aria-expanded="' + definitionOpen +
            '" aria-controls="g4-definition-' + escapeHtml(lesson.id + "-" + concept.key) + '">' +
            escapeHtml(definitionOpen ? text("TERM.04") : text("TERM.03")) + '</button>' +
          '<div class="g4-concept-definition" id="g4-definition-' +
            escapeHtml(lesson.id + "-" + concept.key) + '"' +
            (definitionOpen ? "" : " hidden") + '><p><strong>הגדרה:</strong> ' +
            escapeHtml(concept.definition) + '</p><p><strong>דוגמה:</strong> ' +
            escapeHtml(concept.example) + '</p></div>' +
        '</article>';
      }).join("") +
      '<p class="g4-term-feedback" aria-live="polite">' +
        (checkedCount === 3 ? escapeHtml(text("TERM.06")) : escapeHtml(text("TERM.13"))) +
      '</p></section>';
  }

  function renderExplanations(lesson) {
    return '<section class="g4-explanations" aria-label="' + escapeHtml(text("STEP.11")) +
      '" data-speech-root>' +
      '<p class="g4-opening-question">' + escapeHtml(lesson.opening) + '</p>' +
      lesson.explanations.map(function (paragraph, index) {
        return '<article class="g4-explanation-card"><span aria-hidden="true">' +
          (index + 1) + '</span><p>' + escapeHtml(paragraph) + '</p></article>';
      }).join("") + '</section>';
  }

  function renderMatchingGame(lesson, record) {
    const concepts = lesson.concepts;
    const matched = record.gameMatches || [];
    const terms = shuffle(concepts);
    const examples = shuffle(concepts);
    const pairs = matched.length;
    return '<section class="g4-game" aria-labelledby="g4-game-title">' +
      '<div class="g4-section-heading"><div><h3 id="g4-game-title">' +
        escapeHtml(text("GAME.01")) + '</h3><p>' + escapeHtml(text("GAME.02")) +
        '</p></div><span class="g4-game-count" aria-live="polite">' +
          escapeHtml(text("GAME.06", { count: pairs })) + '</span></div>' +
      '<div class="g4-match-columns">' +
        '<div><h4>' + escapeHtml(text("GAME.11")) + '</h4>' +
          terms.map(function (concept) {
            const isMatched = matched.indexOf(concept.key) !== -1;
            return '<button class="g4-match-card' + (isMatched ? " is-matched" : "") +
              (selectedMatches.term === concept.key ? " is-selected" : "") +
              '" type="button" data-action="match-term" data-match-term="' + escapeHtml(concept.key) + '"' +
              (isMatched ? " disabled" : "") + '>' + escapeHtml(concept.term) +
              (isMatched ? ' <span aria-hidden="true">✓</span>' : '') + '</button>';
          }).join("") +
        '</div><div><h4>' + escapeHtml(text("GAME.12")) + '</h4>' +
          examples.map(function (concept) {
            const isMatched = matched.indexOf(concept.key) !== -1;
            return '<button class="g4-match-card g4-example-card' +
              (isMatched ? " is-matched" : "") +
              (selectedMatches.example === concept.key ? " is-selected" : "") +
              '" type="button" data-action="match-example" data-match-example="' + escapeHtml(concept.key) + '"' +
              (isMatched ? " disabled" : "") + ' aria-label="' +
              escapeHtml(text("GAME.10", {
                term: concept.term,
                example: concept.example
              })) + '">' + escapeHtml(concept.example) +
              (isMatched ? ' <span aria-hidden="true">✓</span>' : '') + '</button>';
          }).join("") +
        '</div></div>' +
      '<p class="g4-game-status" role="status" aria-live="polite">' +
        (pairs === 3 ? escapeHtml(text("GAME.05")) :
          selectedMatches.term ? escapeHtml(text("GAME.13", {
            term: lesson.concepts.find(function (item) { return item.key === selectedMatches.term; }).term
          })) : escapeHtml(text("GAME.02"))) + '</p>' +
      (pairs === 3 ? '<button class="g4-secondary-button" type="button" data-action="reset-game">' +
        escapeHtml(text("GAME.08")) + '</button>' : '') +
      '<button class="g4-text-button" type="button" data-action="skip-game">' +
        escapeHtml(text("GAME.09")) + '</button></section>';
  }

  function renderStageOne(lesson, record) {
    return '<section class="g4-stage-content" id="g4-step-content" tabindex="-1">' +
      '<div class="g4-stage-heading"><p class="g4-eyebrow">' +
        escapeHtml(text("STEP.18")) + '</p><h2>' + escapeHtml(lesson.title) +
        '</h2><button class="g4-audio-button" type="button" data-action="read-aloud">' +
          escapeHtml(text("AUDIO.01")) + '</button><p class="g4-audio-status" role="status" ' +
          'aria-live="polite"></p></div>' +
      renderExplanations(lesson) + renderConcepts(lesson, record) +
      '<div class="g4-stage-actions"><button class="g4-primary-button" type="button" ' +
        'data-route="#/d/' + escapeHtml(lesson.id) + '/2">' + escapeHtml(text("STEP.05")) +
        ' ←</button></div></section>';
  }

  function renderStageTwo(lesson, record) {
    return '<section class="g4-stage-content" id="g4-step-content" tabindex="-1">' +
      '<div class="g4-stage-heading"><p class="g4-eyebrow">' +
        escapeHtml(text("STEP.13")) + '</p><h2>' + escapeHtml(lesson.title) +
        '</h2><button class="g4-audio-button" type="button" data-action="read-aloud">' +
          escapeHtml(text("AUDIO.01")) + '</button><p class="g4-audio-status" role="status" ' +
          'aria-live="polite"></p></div>' +
      '<section class="g4-activity-card" data-speech-root><h3>' +
        escapeHtml(text("STEP.13")) + '</h3><p>' + escapeHtml(lesson.task.activity) +
        '</p></section>' + renderMatchingGame(lesson, record) +
      '<div class="g4-stage-actions"><button class="g4-secondary-button" type="button" ' +
        'data-route="#/d/' + escapeHtml(lesson.id) + '/1">' + escapeHtml(text("STEP.07")) +
        '</button><button class="g4-primary-button" type="button" data-route="#/d/' +
        escapeHtml(lesson.id) + '/3">' + escapeHtml(text("STEP.06")) + ' ←</button></div>' +
      '</section>';
  }

  function quizFeedback(lesson, record) {
    const challenge = lesson.challenge;
    const answer = challenge.options[["A", "B", "C"].indexOf(challenge.correct)];
    const quiz = record.challenge;
    if (quiz.solved && quiz.revealed) {
      return text("QUIZ.06", { correct: answer, why: challenge.explanation });
    }
    if (quiz.solved) return text("QUIZ.04", { why: challenge.explanation });
    if (quiz.attempts > 0) return text("QUIZ.05", { hint: challenge.hint });
    if (quiz.selected >= 0) return text("QUIZ.18");
    return "";
  }

  function renderChallenge(lesson, record) {
    const challenge = lesson.challenge;
    const result = record.challenge;
    return '<section class="g4-challenge" aria-labelledby="g4-challenge-title">' +
      '<h3 id="g4-challenge-title" tabindex="-1">' + escapeHtml(text("QUIZ.01")) + '</h3>' +
      '<fieldset><legend>' + escapeHtml(challenge.question) + '</legend>' +
      challenge.options.map(function (option, index) {
        const key = ["A", "B", "C"][index];
        return '<label class="g4-quiz-option"><input type="radio" name="challenge-option" ' +
          'value="' + key + '"' + (result.selected === index ? " checked" : "") +
          '><span>' + escapeHtml(option) + '</span></label>';
      }).join("") +
      '</fieldset><div class="g4-quiz-actions">' +
        '<button class="g4-primary-button" type="button" data-action="check-answer">' +
          escapeHtml(text("QUIZ.02")) + '</button>' +
        (result.attempts > 0 && !result.solved ?
          '<button class="g4-secondary-button" type="button" data-action="retry">' +
            escapeHtml(text("QUIZ.07")) + '</button>' +
          '<button class="g4-text-button" type="button" data-action="reveal">' +
            escapeHtml(text("QUIZ.08")) + '</button>' : '') +
      '</div><p class="g4-quiz-feedback" role="status" aria-live="polite">' +
        escapeHtml(quizFeedback(lesson, record)) + '</p></section>';
  }

  function nextLessonAfter(lesson) {
    const course = allLessons();
    const index = course.indexOf(lesson);
    for (let nextIndex = index + 1; nextIndex < course.length; nextIndex += 1) {
      if (!course[nextIndex].optional && !completed(course[nextIndex])) return course[nextIndex];
    }
    return baseLessons().find(function (item) { return !completed(item); }) ||
      allLessons().find(function (item) { return item.optional && !completed(item); }) || null;
  }

  function renderStageThree(lesson, record) {
    const completedMessage = completed(lesson);
    const next = nextLessonAfter(lesson);
    return '<section class="g4-stage-content" id="g4-step-content" tabindex="-1">' +
      '<div class="g4-stage-heading"><p class="g4-eyebrow">' +
        escapeHtml(text("STEP.03")) + '</p><h2>' + escapeHtml(text("QUIZ.09")) +
        '</h2><button class="g4-audio-button" type="button" data-action="read-aloud">' +
          escapeHtml(text("AUDIO.01")) + '</button><p class="g4-audio-status" role="status" ' +
          'aria-live="polite"></p></div>' +
      renderChallenge(lesson, record) +
      '<section class="g4-open-question" data-speech-root><h3>' +
        escapeHtml(text("QUIZ.09")) + '</h3><p>' + escapeHtml(lesson.task.openQuestion) +
        '</p><p>' + escapeHtml(text("QUIZ.10")) + '</p>' +
        '<label for="g4-final-draft-' + escapeHtml(lesson.id) + '">' +
          escapeHtml(text("QUIZ.11")) + '</label>' +
        '<textarea class="g4-answer-draft" id="g4-final-draft-' + escapeHtml(lesson.id) +
          '" maxlength="300" data-draft-answer placeholder="' +
          escapeHtml(text("ERR.06")) + '">' + escapeHtml(draftAnswers[lesson.id] || "") +
          '</textarea><p class="g4-char-count" data-char-count aria-live="polite">' +
          escapeHtml(text("QUIZ.15", { remaining: Math.max(0, 300 -
            (draftAnswers[lesson.id] || "").length) })) + '</p>' +
        '<button class="g4-text-button" type="button" data-action="sample-answer" ' +
          'aria-expanded="false">' + escapeHtml(text("QUIZ.12")) + '</button>' +
        '<div class="g4-sample-answer" data-sample-answer hidden><strong>' +
          escapeHtml(text("QUIZ.17")) + '</strong><p>' +
          escapeHtml(lesson.task.sampleAnswer) + '</p><p>' +
          escapeHtml(text("QUIZ.13")) + '</p></div></section>' +
      '<label class="g4-self-check"><input type="checkbox" data-self-assess' +
        (record.selfAssessed ? " checked" : "") + '><span><strong>' +
        escapeHtml(text("TERM.10")) + '</strong>' +
        escapeHtml(lesson.task.selfEvaluation) + '</span></label>' +
      (lesson.concepts.some(function (concept) { return !record.terms[concept.key]; }) ?
        '<p class="g4-unfinished-terms">' + escapeHtml(text("TERM.07")) + '</p>' :
        '<p class="g4-term-feedback">' + escapeHtml(text("TERM.06")) + '</p>') +
      (completedMessage ? '<p class="g4-completion-message" role="status">' +
        escapeHtml(text("STEP.10")) + '</p>' : '') +
      '<div class="g4-stage-actions"><button class="g4-secondary-button" type="button" ' +
        'data-route="#/d/' + escapeHtml(lesson.id) + '/2">' + escapeHtml(text("STEP.07")) +
        '</button><button class="g4-primary-button" type="button" data-action="finish-lesson">' +
        escapeHtml(completedMessage ? text("STEP.14") : text("STEP.08")) + '</button></div>' +
      '<p class="g4-finish-feedback" role="status" aria-live="polite"></p>' +
      (completedMessage && next ? '<button class="g4-next-lesson" type="button" data-route="#/d/' +
        escapeHtml(next.id) + '/1">' + escapeHtml(text(next.optional ? "UNIT.03" : "STEP.09")) + ' · ' +
        escapeHtml(next.title) + '</button>' :
        completedMessage ? '<button class="g4-next-lesson" type="button" data-route="#/g/4">' +
          escapeHtml(text("STEP.16")) + '</button>' : '') +
      (completedMessage ? '<button class="g4-text-button" type="button" data-route="#/d/' +
        escapeHtml(lesson.id) + '/1">' + escapeHtml(text("STEP.19")) + '</button>' : '') +
      '</section>';
  }

  function renderTeacherPlan(lesson) {
    const times = [
      ["TEACH.13", "TEACH.06", 2],
      ["TEACH.14", "TEACH.07", 5],
      ["TEACH.15", "TEACH.08", 6],
      ["TEACH.16", "TEACH.09", 5],
      ["TEACH.17", "TEACH.10", 2]
    ];
    const correctAnswer = lesson.challenge.options[
      ["A", "B", "C"].indexOf(lesson.challenge.correct)
    ];
    return '<section class="g4-teacher-plan" aria-labelledby="g4-teacher-title">' +
      '<div class="g4-teacher-header"><h2 id="g4-teacher-title">' +
        escapeHtml(text("TEACH.01")) + ': ' + escapeHtml(lesson.title) +
        '</h2><span>' + escapeHtml(text("TEACH.12")) + '</span></div>' +
      '<section class="g4-teacher-card"><h3>' + escapeHtml(text("TEACH.01")) +
        '</h3><p>' + escapeHtml(lesson.teacher.goal) + '</p></section>' +
      '<section class="g4-teacher-card"><h3>' + escapeHtml(text("TEACH.02")) +
        '</h3><p>' + escapeHtml(lesson.teacher.prompt) + '</p><p>' +
        escapeHtml(text("TEACH.11")) + '</p></section>' +
      '<ol class="g4-timeline">' + times.map(function (item) {
        return '<li><span>' + escapeHtml(text("TEACH.18", { minutes: item[2] })) +
          '</span><div><h3>' + escapeHtml(text(item[0])) + '</h3><p>' +
          escapeHtml(text(item[1])) + '</p></div></li>';
      }).join("") + '</ol>' +
      '<section class="g4-teacher-card"><h3>' + escapeHtml(text("TEACH.03")) +
        '</h3><ul>' + lesson.concepts.map(function (concept) {
          return '<li><strong>' + escapeHtml(concept.term) + ':</strong> ' +
            escapeHtml(concept.definition) + ' <strong>לדוגמה:</strong> ' +
            escapeHtml(concept.example) + '</li>';
        }).join("") + '<li><strong>' + escapeHtml(correctAnswer) + ':</strong> ' +
        escapeHtml(lesson.challenge.explanation) + '</li><li>' +
        escapeHtml(lesson.task.sampleAnswer) + '</li></ul></section>' +
      '<p class="g4-teacher-note">' + escapeHtml(text("TEACH.04")) + '</p>' +
      '<button class="g4-secondary-button" type="button" data-action="teacher-toggle">' +
        escapeHtml(text("TEACH.05")) + '</button></section>';
  }

  function renderLesson(lesson, step) {
    active = true;
    const record = lessonRecord(lesson.id);
    if (record.status !== "completed") record.status = "in_progress";
    record.stage = step;
    state.lastLessonId = lesson.id;
    saveState();
    selectedMatches = { term: "", example: "" };
    document.title = lesson.title + " — ניצוץ";
    const topic = topicsById[lesson.topicId];
    const position = lesson.optional ? "" :
      text("UNIT.17", { index: lessonNumber(lesson), total: baseLessons().length });
    app.innerHTML =
      '<article class="g4-lesson-page">' +
        '<nav class="g4-page-nav"><button id="g4-back-topic" class="g4-text-button" type="button" data-route="#/t/' +
          escapeHtml(topic.id) + '">' + escapeHtml(text("UNIT.12")) + '</button>' +
          '<button class="g4-switch-grade" type="button" data-action="switch-grade">' +
            escapeHtml(text("HOME.06")) + '</button></nav>' +
        renderLessonProgress(lesson, record) +
        '<header class="g4-lesson-header"><p class="g4-eyebrow">' +
          escapeHtml(text("STEP.17")) + ' · ' + escapeHtml(position) +
          (lesson.optional ? ' · ' + escapeHtml(text("UNIT.04")) : '') + '</p>' +
          '<h1 id="g4-lesson-title" tabindex="-1">' + escapeHtml(lesson.title) + '</h1>' +
          '<button class="g4-view-toggle" type="button" data-action="teacher-toggle">' +
            escapeHtml(text(teacherView ? "STEP.11" : "STEP.12")) + '</button></header>' +
        (teacherView ? renderTeacherPlan(lesson) :
          '<div class="g4-step-count">' +
            escapeHtml(text("STEP.04", { step: step })) + '</div>' +
            stageTabs(lesson, step) +
            (step === 1 ? renderStageOne(lesson, record) :
              step === 2 ? renderStageTwo(lesson, record) : renderStageThree(lesson, record))) +
      '</article>';
    showStorageNotice();
    focusAfterRender(pendingFocus || "g4-lesson-title");
  }

  function renderInvalidRoute(message) {
    active = true;
    document.title = text("HOME.16");
    app.innerHTML = '<section class="g4-error-state" role="alert">' + overallProgress() +
      '<h1 id="g4-error-title" tabindex="-1">' + escapeHtml(message || text("ERR.02")) +
      '</h1><button class="g4-primary-button" ' +
      'type="button" data-route="#/g/4">' + escapeHtml(text("UNIT.11")) + '</button></section>';
    focusAfterRender("g4-error-title");
  }

  function renderRoute(options) {
    const route = parseRoute(window.location.hash);
    lastRenderedHash = window.location.hash;
    if (route.type === "grade6") {
      active = false;
      return;
    }
    if (route.type === "home") {
      if (!window.location.hash || window.location.hash === "#") renderGradeChoice();
      else renderHome();
    } else if (route.type === "topic") {
      const topic = topicsById[route.topicId];
      if (!topic) {
        renderInvalidRoute(text("ERR.02"));
        return;
      }
      renderTopic(topic);
    } else if (route.type === "lesson") {
      const lesson = lessonsById[route.lessonId];
      if (!lesson) {
        renderInvalidRoute(text("ERR.02"));
        return;
      }
      renderLesson(lesson, route.step);
    } else {
      renderInvalidRoute(text("ERR.02"));
      return;
    }
    if (options && options.restoreView) restoreView(options.restoreView);
  }

  function focusAfterRender(targetId) {
    if (!targetId) return;
    window.requestAnimationFrame(function () {
      const target = document.getElementById(targetId);
      if (target) target.focus({ preventScroll: true });
      if (window.history && window.location.hash) {
        history.replaceState(captureView(), "", window.location.href);
      }
    });
    pendingFocus = "";
  }

  function shuffle(items) {
    const result = items.slice();
    for (let index = result.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(Math.random() * (index + 1));
      const value = result[index];
      result[index] = result[swap];
      result[swap] = value;
    }
    return result;
  }

  function switchToGrade6() {
    setSelectedGrade(6);
    active = false;
    if (window.location.hash !== "#/g/6") {
      history.pushState(null, "", "#/g/6");
    }
    if (window.SCIENCE_LEGACY_APP) window.SCIENCE_LEGACY_APP.startGrade6();
  }

  function chooseGrade(grade) {
    if (Number(grade) === 6) {
      switchToGrade6();
      return;
    }
    setSelectedGrade(4);
    active = true;
    if (!initialized) {
      if (window.location.hash !== "#/g/4") {
        history.pushState(null, "", "#/g/4");
      }
      start();
      return;
    }
    navigate({ type: "home" }, window.location.hash ? "push" : "replace");
  }

  function toggleDefinition(button) {
    const lesson = lessonsById[parseRoute(window.location.hash).lessonId];
    if (!lesson) return;
    const record = lessonRecord(lesson.id);
    const key = button.dataset.conceptKey;
    const openKey = "open_" + key;
    record.terms[openKey] = !record.terms[openKey];
    pendingFocus = button.id || "";
    saveState();
    renderRoute();
  }

  function matchSelection(type, key) {
    const route = parseRoute(window.location.hash);
    const lesson = lessonsById[route.lessonId];
    if (!lesson) return;
    const record = lessonRecord(lesson.id);
    if ((record.gameMatches || []).indexOf(key) !== -1) return;
    if (type === "example" && !selectedMatches.term) {
      selectedMatches.example = "";
      setGameStatus(text("GAME.07"));
      return;
    }
    if (type === "term") selectedMatches.term = key;
    if (type === "example") selectedMatches.example = key;
    app.querySelectorAll(".g4-match-card.is-selected").forEach(function (item) {
      item.classList.remove("is-selected");
    });
    const cards = app.querySelectorAll(type === "term" ?
      "[data-match-term]" : "[data-match-example]");
    Array.prototype.forEach.call(cards, function (card) {
      if (card.dataset.matchTerm === key || card.dataset.matchExample === key) {
        card.classList.add("is-selected");
      }
    });
    if (selectedMatches.term && selectedMatches.example) {
      record.gameAttempts = (record.gameAttempts || 0) + 1;
      if (selectedMatches.term === selectedMatches.example) {
        record.gameMatches = record.gameMatches || [];
        record.gameMatches.push(selectedMatches.term);
        const concept = lesson.concepts.find(function (item) {
          return item.key === selectedMatches.term;
        });
        const status = record.gameMatches.length === 3 ? text("GAME.05") :
          text("GAME.03", { term: concept.term });
        selectedMatches = { term: "", example: "" };
        saveState();
        renderRoute();
        setGameStatus(status);
      } else {
        setGameStatus(text("GAME.04"));
        selectedMatches = { term: "", example: "" };
        app.querySelectorAll(".g4-match-card.is-selected").forEach(function (item) {
          item.classList.remove("is-selected");
        });
      }
      return;
    }
    if (selectedMatches.term) {
      const concept = lesson.concepts.find(function (item) {
        return item.key === selectedMatches.term;
      });
      setGameStatus(text("GAME.13", { term: concept.term }));
    }
  }

  function setGameStatus(message) {
    const status = app.querySelector(".g4-game-status");
    if (status) status.textContent = message;
  }

  function showSampleAnswer(button) {
    const section = button.parentNode.querySelector("[data-sample-answer]");
    if (!section) return;
    const willOpen = section.hidden;
    section.hidden = !willOpen;
    button.setAttribute("aria-expanded", String(willOpen));
    button.textContent = text(willOpen ? "QUIZ.16" : "QUIZ.12");
    if (willOpen) section.scrollIntoView({ block: "nearest" });
  }

  function readVisibleStage() {
    const route = parseRoute(window.location.hash);
    const lesson = lessonsById[route.lessonId];
    if (!lesson) return "";
    const pieces = [lesson.title];
    if (route.step === 1) {
      pieces.push(lesson.opening);
      pieces.push(lesson.explanations.join(" "));
      lesson.concepts.forEach(function (concept) {
        pieces.push(concept.term);
        const record = lessonRecord(lesson.id);
        if (record.terms["open_" + concept.key]) {
          pieces.push("הגדרה", concept.definition, "דוגמה", concept.example);
        }
      });
    } else if (route.step === 2) {
      pieces.push(lesson.task.activity);
      lesson.concepts.forEach(function (concept) {
        pieces.push(concept.term, concept.example);
      });
    } else {
      pieces.push(lesson.challenge.question);
      pieces.push(lesson.challenge.options.join(" "));
      pieces.push(lesson.task.openQuestion);
    }
    return pieces.join(" ");
  }

  function readAloud(button) {
    const status = button.parentNode.querySelector(".g4-audio-status");
    if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
      if (status) status.textContent = text("AUDIO.03");
      return;
    }
    if (window.speechSynthesis.speaking) {
      stopSpeech();
      button.textContent = text("AUDIO.01");
      if (status) status.textContent = text("AUDIO.02");
      return;
    }
    const voices = window.speechSynthesis.getVoices();
    const hebrewVoice = voices.find(function (voice) {
      return voice.lang && voice.lang.toLocaleLowerCase("en").indexOf("he") === 0;
    });
    if (!hebrewVoice) {
      if (status) status.textContent = text("AUDIO.03");
      return;
    }
    stopSpeech();
    const utterance = new SpeechSynthesisUtterance(readVisibleStage());
    utterance.lang = "he-IL";
    utterance.voice = hebrewVoice;
    utterance.rate = 0.9;
    utterance.onend = function () {
      button.textContent = text("AUDIO.01");
      if (status) status.textContent = "";
    };
    utterance.onerror = function () {
      button.textContent = text("AUDIO.01");
      if (status) status.textContent = text("AUDIO.03");
    };
    button.textContent = text("AUDIO.02");
    window.speechSynthesis.speak(utterance);
  }

  function checkAnswer() {
    const route = parseRoute(window.location.hash);
    const lesson = lessonsById[route.lessonId];
    if (!lesson) return;
    const record = lessonRecord(lesson.id);
    const challenge = record.challenge;
    if (challenge.selected < 0 || challenge.selected > 2) {
      const feedback = app.querySelector(".g4-quiz-feedback");
      if (feedback) feedback.textContent = text("QUIZ.03");
      const firstOption = app.querySelector('input[name="challenge-option"]');
      if (firstOption) firstOption.focus();
      return;
    }
    const correctIndex = ["A", "B", "C"].indexOf(lesson.challenge.correct);
    challenge.attempts = (challenge.attempts || 0) + 1;
    if (challenge.selected === correctIndex) {
      challenge.solved = true;
      challenge.revealed = false;
    } else if (challenge.attempts > 1) {
      challenge.solved = true;
      challenge.revealed = true;
    }
    saveState();
    pendingFocus = "g4-challenge-title";
    renderRoute();
  }

  function finishLesson() {
    const route = parseRoute(window.location.hash);
    const lesson = lessonsById[route.lessonId];
    if (!lesson) return;
    const record = lessonRecord(lesson.id);
    if (!record.challenge.solved) {
      const feedback = app.querySelector(".g4-finish-feedback");
      if (feedback) feedback.textContent = text("QUIZ.14");
      const firstOption = app.querySelector('input[name="challenge-option"]');
      if (firstOption) firstOption.focus();
      return;
    }
    record.status = "completed";
    record.completedAt = record.completedAt || new Date().toISOString();
    saveState();
    pendingFocus = "g4-step-content";
    renderRoute();
  }

  function handleClick(event) {
    const gradeButton = findClosest(event.target, "data-grade-choice");
    if (gradeButton) {
      chooseGrade(gradeButton.dataset.gradeChoice);
      return;
    }
    const routeButton = findClosest(event.target, "data-route");
    if (routeButton) {
      event.preventDefault();
      const match = routeButton.dataset.route.match(/^#\/d\/(D\d{2})\/([1-3])$/);
      if (match) {
        const lesson = lessonsById[match[1]];
        if (lesson) {
          const record = lessonRecord(lesson.id);
          record.stage = Number(match[2]);
          state.lastLessonId = lesson.id;
          saveState();
          selectedTopicId = lesson.topicId;
        }
      }
      const topicMatch = routeButton.dataset.route.match(/^#\/t\/(U\d{2})$/);
      if (topicMatch) selectedTopicId = topicMatch[1];
      if (routeButton.dataset.action === "all-topics") {
        selectedTopicId = "";
        searchQuery = "";
        navigate({ type: "home" }, "push");
        return;
      }
      const route = parseRoute(routeButton.dataset.route);
      if (route.type === "home") selectedTopicId = "";
      if (route.type === "lesson" && !lessonsById[route.lessonId]) {
        renderInvalidRoute(text("ERR.02"));
        return;
      }
      const currentRoute = parseRoute(window.location.hash);
      const sameLessonStages = currentRoute.type === "lesson" &&
        route.type === "lesson" && currentRoute.lessonId === route.lessonId;
      navigate(route, sameLessonStages ? "replace" : "push");
      return;
    }

    const actionButton = findClosest(event.target, "data-action");
    if (!actionButton) return;
    const action = actionButton.dataset.action;
    if (action === "switch-grade") {
      switchToGrade6();
    } else if (action === "clear-search") {
      searchQuery = "";
      pendingFocus = "grade4-search";
      renderRoute();
    } else if (action === "all-topics") {
      selectedTopicId = "";
      searchQuery = "";
      navigate({ type: "home" }, "push");
    } else if (action === "toggle-definition") {
      toggleDefinition(actionButton);
    } else if (action === "match-term") {
      matchSelection("term", actionButton.dataset.matchTerm);
    } else if (action === "match-example") {
      matchSelection("example", actionButton.dataset.matchExample);
    } else if (action === "skip-game") {
      const route = parseRoute(window.location.hash);
      const record = lessonRecord(route.lessonId);
      record.gameSkipped = true;
      saveState();
      const status = app.querySelector(".g4-game-status");
      if (status) status.textContent = text("GAME.09");
    } else if (action === "reset-game") {
      const route = parseRoute(window.location.hash);
      const record = lessonRecord(route.lessonId);
      record.gameMatches = [];
      record.gameAttempts = 0;
      record.gameSkipped = false;
      selectedMatches = { term: "", example: "" };
      saveState();
      renderRoute();
    } else if (action === "sample-answer") {
      showSampleAnswer(actionButton);
    } else if (action === "read-aloud") {
      readAloud(actionButton);
    } else if (action === "check-answer") {
      checkAnswer();
    } else if (action === "retry") {
      const route = parseRoute(window.location.hash);
      const record = lessonRecord(route.lessonId);
      record.challenge.selected = -1;
      saveState();
      pendingFocus = "g4-challenge-title";
      renderRoute();
    } else if (action === "reveal") {
      const route = parseRoute(window.location.hash);
      const lesson = lessonsById[route.lessonId];
      if (!lesson) return;
      const record = lessonRecord(lesson.id);
      record.challenge.solved = true;
      record.challenge.revealed = true;
      saveState();
      pendingFocus = "g4-challenge-title";
      renderRoute();
    } else if (action === "finish-lesson") {
      finishLesson();
    } else if (action === "teacher-toggle") {
      teacherView = !teacherView;
      pendingFocus = teacherView ? "g4-teacher-title" : "g4-lesson-title";
      renderRoute();
    } else if (action === "topic-summary") {
      const summary = document.getElementById("g4-summary-title");
      if (summary) {
        summary.scrollIntoView({ block: "start" });
        summary.focus({ preventScroll: true });
      }
    } else if (action === "retry-load") {
      window.location.reload();
    }
  }

  function handleChange(event) {
    const checkbox = event.target;
    if (checkbox.id === "grade4-topic-filter") {
      selectedTopicId = checkbox.value;
      pendingFocus = "grade4-topic-filter";
      renderRoute();
      return;
    }
    if (checkbox.hasAttribute("data-term-check")) {
      const route = parseRoute(window.location.hash);
      const record = lessonRecord(route.lessonId);
      record.terms[checkbox.dataset.termCheck] = checkbox.checked;
      pendingFocus = checkbox.id;
      saveState();
      renderRoute();
      return;
    }
    if (checkbox.hasAttribute("data-self-assess")) {
      const route = parseRoute(window.location.hash);
      const record = lessonRecord(route.lessonId);
      record.selfAssessed = checkbox.checked;
      pendingFocus = checkbox.id;
      saveState();
      renderRoute();
      return;
    }
    if (checkbox.name === "challenge-option") {
      const route = parseRoute(window.location.hash);
      const record = lessonRecord(route.lessonId);
      record.challenge.selected = ["A", "B", "C"].indexOf(checkbox.value);
      saveState();
    }
  }

  function handleInput(event) {
    if (event.target.id === "grade4-search") {
      searchQuery = event.target.value;
      const position = event.target.selectionStart;
      pendingFocus = "grade4-search";
      renderRoute();
      const input = document.getElementById("grade4-search");
      if (input) {
        input.focus();
        input.setSelectionRange(position, position);
      }
    } else if (event.target.hasAttribute("data-draft-answer")) {
      const route = parseRoute(window.location.hash);
      draftAnswers[route.lessonId] = event.target.value.slice(0, 300);
      const count = app.querySelector("[data-char-count]");
      if (count) count.textContent = text("QUIZ.15", {
        remaining: Math.max(0, 300 - draftAnswers[route.lessonId].length)
      });
    }
  }

  function handleHistoryChange(event) {
    if (window.location.hash === lastRenderedHash) return;
    stopSpeech();
    lastRenderedHash = window.location.hash;
    active = parseRoute(window.location.hash).type !== "grade6";
    if (!active) {
      if (window.SCIENCE_LEGACY_APP) window.SCIENCE_LEGACY_APP.startGrade6();
      return;
    }
    if (event && event.state && event.state.grade4View) {
      searchQuery = event.state.searchQuery || "";
      selectedTopicId = event.state.selectedTopicId || "";
      pendingFocus = event.state.focusId || "";
    }
    renderRoute();
    restoreView(event && event.state);
  }

  function handleBrandClick(event) {
    if (!active) return;
    event.preventDefault();
    showGradeChoice();
  }

  function showGradeChoice() {
    searchQuery = "";
    selectedTopicId = "";
    teacherView = false;
    if (window.location.hash) {
      history.pushState(null, "", window.location.pathname + window.location.search);
    }
    lastRenderedHash = window.location.hash;
    if (!initialized) {
      start();
      return;
    }
    active = true;
    renderGradeChoice();
  }

  function setSkipLink() {
    const skip = document.querySelector(".skip-link");
    if (skip) skip.textContent = text("HOME.17");
    const brand = document.querySelector(".brand");
    if (brand) brand.setAttribute("aria-label", text("HOME.18"));
    if (brand && !brand.dataset.grade4Bound) {
      brand.addEventListener("click", handleBrandClick);
      brand.dataset.grade4Bound = "true";
    }
  }

  function start() {
    if (!app) return;
    if (initialized) {
      active = true;
      renderRoute();
      return;
    }
    const validationError = validateSpec();
    if (validationError) {
      const message = spec && spec.interface && spec.interface["ERR.03"] ?
        spec.interface["ERR.03"] : "השיעורים לא נטענו. כדאי לנסות שוב.";
      const retryLabel = spec && spec.interface && spec.interface["ERR.04"] ?
        spec.interface["ERR.04"] : "ניסיון נוסף";
      app.innerHTML = '<section class="g4-error-state" role="alert"><h1>' +
        escapeHtml(message) + '</h1><button class="g4-primary-button" type="button" ' +
        'data-action="retry-load">' + escapeHtml(retryLabel) + '</button></section>';
      app.querySelector("[data-action='retry-load']").addEventListener("click", function () {
        window.location.reload();
      });
      return;
    }
    initialized = true;
    state = loadState();
    setSkipLink();
    app.addEventListener("click", handleClick);
    app.addEventListener("change", handleChange);
    app.addEventListener("input", handleInput);
    window.addEventListener("popstate", handleHistoryChange);
    window.addEventListener("hashchange", handleHistoryChange);
    const initialRoute = parseRoute(window.location.hash);
    if (initialRoute.type === "home" && (!window.location.hash || window.location.hash === "#")) {
      renderGradeChoice();
    } else if (initialRoute.type === "home" && readSelectedGrade() === "4") {
      history.replaceState(null, "", "#/g/4");
      lastRenderedHash = window.location.hash;
      renderHome();
    } else if (initialRoute.type === "home" && !readSelectedGrade()) {
      renderGradeChoice();
    } else if (initialRoute.type === "home" && readSelectedGrade() === "6") {
      active = false;
      if (window.SCIENCE_LEGACY_APP) window.SCIENCE_LEGACY_APP.startGrade6();
    } else {
      setSelectedGrade(4);
      lastRenderedHash = window.location.hash;
      renderRoute();
    }
  }

  window.SCIENCE_GRADE4_APP = {
    shouldStart: shouldStart,
    start: start,
    chooseGrade: chooseGrade,
    switchToGrade6: switchToGrade6,
    showGradeChoice: showGradeChoice
  };
}());
