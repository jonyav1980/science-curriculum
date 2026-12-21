(function () {
  "use strict";

  const app = document.getElementById("app");
  const storageKey = "nitzotz-progress-v1";
  let lessons = [];
  let selectedGrade = 4;
  let selectedLessonId = "";
  let lessonSearch = "";
  let selectedUnit = "";
  let activeTab = "study";
  let storageWarning = "";
  let progress = loadProgress();

  function loadProgress() {
    try {
      const saved = localStorage.getItem(storageKey);
      if (!saved) return {};
      const parsed = JSON.parse(saved);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        storageWarning = "נתוני ההתקדמות השמורים אינם תקינים. אפשר להמשיך ללמוד ולתרגל.";
        return {};
      }
      return parsed;
    } catch (error) {
      storageWarning = "לא ניתן לקרוא התקדמות שמורה במכשיר הזה. אפשר להמשיך ללמוד ולתרגל.";
      return {};
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(progress));
    } catch (error) {
      showNotice("לא ניתן לשמור התקדמות במכשיר הזה. אפשר להמשיך ללמוד ולתרגל כרגיל.");
    }
  }

  function showNotice(message) {
    const notice = document.getElementById("storage-notice");
    if (notice) notice.textContent = message;
    const persistenceNote = document.getElementById("storage-persistence-note");
    if (persistenceNote) {
      persistenceNote.textContent = message ? "" : "הלמידה נשמרת במכשיר הזה בלבד";
    }
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  function lessonsForGrade(grade) {
    return lessons.filter(function (lesson) { return lesson.grade === grade; });
  }

  function gradeLabel(grade) {
    return grade === 4 ? "ד׳" : "ו׳";
  }

  function courseDuration(lessonCount) {
    const minutes = lessonCount * 20;
    const hours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    return hours + " ש׳" + (remainder ? " ו-" + remainder + " דק׳" : "");
  }

  function visibleLessons(gradeLessons) {
    const query = lessonSearch.trim().toLocaleLowerCase("he");
    return gradeLessons.filter(function (lesson) {
      const matchesUnit = !selectedUnit || lesson.unit === selectedUnit;
      const text = [lesson.title, lesson.topic, lesson.unit].join(" ").toLocaleLowerCase("he");
      return matchesUnit && (!query || text.indexOf(query) !== -1);
    });
  }

  function currentLesson() {
    return lessonsForGrade(selectedGrade).find(function (lesson) {
      return lesson.id === selectedLessonId;
    });
  }

  function savedResult(lessonId) {
    return progress[lessonId] || null;
  }

  function completedCount(grade) {
    return lessonsForGrade(grade).filter(function (lesson) {
      return savedResult(lesson.id) && savedResult(lesson.id).completed;
    }).length;
  }

  function unitGroups(gradeLessons) {
    const groups = [];
    gradeLessons.forEach(function (lesson) {
      let group = groups.find(function (item) { return item.name === lesson.unit; });
      if (!group) {
        group = { name: lesson.unit, lessons: [] };
        groups.push(group);
      }
      group.lessons.push(lesson);
    });
    return groups;
  }

  function unitProgressKey(grade, unit) {
    return "__unit__" + grade + "__" + unit;
  }

  function unitCompletionRecord(grade, unit) {
    const key = unitProgressKey(grade, unit);
    if (progress[key] && progress[key].completed) return progress[key];
    if (grade === 4 && unit === "חומרים ומדידה") {
      const previousRecord = progress[unitProgressKey(grade, "חומרים")];
      if (previousRecord && previousRecord.completed) {
        progress[key] = previousRecord;
        saveProgress();
        return previousRecord;
      }
    }
    return null;
  }

  function completedUnitCount(grade, gradeLessons) {
    return unitGroups(gradeLessons).filter(function (group) {
      return unitCompletionRecord(grade, group.name);
    }).length;
  }

  function completedInUnit(group) {
    return group.lessons.filter(function (lesson) {
      return savedResult(lesson.id) && savedResult(lesson.id).completed;
    }).length;
  }

  function svgIcon(name) {
    const paths = {
      flask: '<path d="M18 5h12M21 5v13L11 35a5 5 0 0 0 4 8h18a5 5 0 0 0 4-8L27 18V5"/><path d="M16 31h16"/>',
      body: '<path d="M24 7v11m0 0c-4-7-11-5-11 2v10c0 6 4 10 11 10m0-22c4-7 11-5 11 2v10c0 6-4 10-11 10"/><path d="M18 24h-5m22 0h-5"/>',
      light: '<circle cx="24" cy="23" r="10"/><path d="M20 33v4h8v-4m-7 8h6M24 3v5M7 23h5m24 0h5M12 11l4 4m16 0 4-4M12 35l4-4m16 0 4 4"/>',
      leaf: '<path d="M39 7C21 7 9 14 9 28a12 12 0 0 0 12 12C35 40 41 27 39 7Z"/><path d="M11 38 32 16"/>',
      bolt: '<path d="M28 4 11 27h12l-3 17 17-25H25l3-15Z"/>',
      water: '<path d="M24 5C19 14 11 22 11 30a13 13 0 0 0 26 0C37 22 29 14 24 5Z"/><path d="M18 31a6 6 0 0 0 6 6"/>',
      search: '<circle cx="21" cy="21" r="12"/><path d="m30 30 10 10"/>',
      cube: '<path d="m24 5 17 9v20l-17 9-17-9V14l17-9Z"/><path d="m7 14 17 9 17-9M24 23v20"/>',
      bubbles: '<circle cx="19" cy="27" r="10"/><circle cx="32" cy="16" r="6"/><circle cx="35" cy="34" r="4"/>',
      ruler: '<path d="M7 15 15 7l27 27-8 8L7 15Z"/><path d="m13 13 5 5m0-10 5 5m0 5 5 5m0-10 5 5m0 5 5 5"/>',
      speaker: '<path d="M7 19h8l11-9v28l-11-9H7V19Z"/><path d="M32 18a9 9 0 0 1 0 12m4-17a15 15 0 0 1 0 22"/>',
      stop: '<rect x="13" y="13" width="22" height="22" rx="3"/>'
    };
    return '<svg class="line-icon" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' +
      paths[name] + '</svg>';
  }

  function unitIcon(unit) {
    if (/חומר|מדידה/.test(unit)) return "flask";
    if (/גוף|בריאות|נשימה|דם/.test(unit)) return "body";
    if (/אור|קול|חוש/.test(unit)) return "light";
    if (/סביבה|חיים|בעלי חיים|צמח/.test(unit)) return "leaf";
    if (/אנרגיה|חשמל/.test(unit)) return "bolt";
    if (/מים|מחזור/.test(unit)) return "water";
    return "search";
  }

  function renderUnitTiles(gradeLessons) {
    const palette = ["#ff806e", "#8b70e8", "#36a9a0", "#e7a52f", "#4d9cd6"];
    return '<section class="unit-overview" aria-labelledby="unit-overview-title">' +
      '<div class="section-heading"><div><h2 id="unit-overview-title">היחידות שלך</h2>' +
      '<p>כל יחידה היא מסע קטן. השלמת יחידה תצבע את האריח שלה!</p></div>' +
      '<span class="unit-progress-count">' + completedUnitCount(selectedGrade, gradeLessons) +
      ' מתוך ' + unitGroups(gradeLessons).length + ' יחידות הושלמו</span></div>' +
      '<div class="unit-grid">' + unitGroups(gradeLessons).map(function (group, index) {
        const done = Boolean(unitCompletionRecord(selectedGrade, group.name));
        const completedLessons = completedInUnit(group);
        const active = selectedUnit === group.name;
        return '<button class="unit-tile' + (done ? ' is-completed' : '') +
          (active ? ' is-selected' : '') + '" type="button" data-unit="' + escapeHtml(group.name) +
          '" style="--tile-color:' + palette[index % palette.length] + '" aria-pressed="' + active + '">' +
          '<span class="unit-tile-icon">' + svgIcon(unitIcon(group.name)) + '</span>' +
          '<span class="unit-tile-title">' + escapeHtml(group.name) + '</span>' +
          '<span class="unit-tile-count">' + completedLessons + ' מתוך ' + group.lessons.length + ' שיעורים</span>' +
          '<span class="unit-tile-status">' + (done ? '✓ הושלמה' : 'עוד לא הושלמה') + '</span>' +
        '</button>';
      }).join("") + '</div></section>';
  }

  function renderCurriculumProgress(grade) {
    const total = lessonsForGrade(grade).length;
    const completed = completedCount(grade);
    const percentage = total ? Math.round((completed / total) * 100) : 0;
    const label = "התקדמות כוללת בתוכנית כיתה " + gradeLabel(grade);
    return '<section class="curriculum-progress" aria-label="' + escapeHtml(label) + '">' +
      '<div class="curriculum-progress-heading"><strong>' + escapeHtml(label) + '</strong>' +
        '<span>' + completed + ' מתוך ' + total + ' שיעורים · ' + percentage + '%</span></div>' +
      '<progress class="curriculum-progress-bar" value="' + completed + '" max="' + total +
        '" aria-label="' + escapeHtml(label) + '" aria-valuetext="' + completed + ' מתוך ' + total +
        ' שיעורים, ' + percentage + ' אחוז">' + percentage + '%</progress>' +
      '<span class="curriculum-progress-note">כולל שיעורי הרחבה לבחירה</span>' +
    '</section>';
  }

  function render() {
    document.title = "ניצוץ, מדעים לכיתה " + gradeLabel(selectedGrade);
    const gradeLessons = lessonsForGrade(selectedGrade);
    if (!gradeLessons.length) {
      app.innerHTML = '<div class="empty-state">עדיין אין שיעורים לכיתה הזאת.</div>';
      return;
    }
    if (!gradeLessons.some(function (lesson) { return lesson.id === selectedLessonId; })) {
      selectedLessonId = gradeLessons[0].id;
    }

    app.innerHTML =
      '<section class="hero">' +
        '<span class="hero-spark" aria-hidden="true">✳</span>' +
        '<div class="hero-content">' +
          '<p class="eyebrow">ברוכים הבאים למעבדת המדע</p>' +
          '<h1>כל שאלה היא<br>התחלה של גילוי.</h1>' +
          '<p>שיעורים קצרים, ניסויים שאפשר לעשות בבית ורעיונות שיעזרו לנו להבין איך העולם עובד.</p>' +
        '</div>' +
      '</section>' +
      '<div class="grade-row" role="group" aria-label="בחירת כיתה">' +
        '<span class="grade-label">אני לומד/ת בכיתה</span>' +
        [4, 6].map(function (grade) {
          return '<button class="grade-button" type="button" data-grade="' + grade + '" aria-pressed="' +
            (selectedGrade === grade) + '">כיתה ' + gradeLabel(grade) + '</button>';
        }).join("") +
      '</div>' +
      '<section class="dashboard-stats" aria-label="התקדמות בלמידה">' +
        statCard("✎", gradeLessons.length, "שיעורים קצרים לכיתה " + gradeLabel(selectedGrade)) +
        statCard("✓", completedCount(selectedGrade), "שיעורים שהושלמו") +
        statCard("★", completedUnitCount(selectedGrade, gradeLessons) + "/" +
          unitGroups(gradeLessons).length, "יחידות שהושלמו") +
        statCard("◷", courseDuration(gradeLessons.length), "משך הקורס · 20 דקות למפגש") +
      '</section>' +
      '<p class="curriculum-reference">לצד תוכנית הלימוד: ' +
        (selectedGrade === 4 ?
          '<a href="https://edu.kinbooks.co.il/book/%D7%9E%D7%A1%D7%A2-%D7%9E%D7%93%D7%A2-%D7%93" target="_blank" rel="noopener noreferrer">מסע מדע ד׳</a>' :
          '<a href="https://mabat.tau.ac.il/%d7%a1%d7%91%d7%99%d7%91%d7%95%d7%aa-%d7%9c%d7%9e%d7%99%d7%93%d7%94/%d7%9b%d7%99%d7%aa%d7%94-%d7%95/" target="_blank" rel="noopener noreferrer">במבט חדש — מדע וטכנולוגיה לכיתה ו׳</a>') +
      '</p>' +
      '<div class="section-heading">' +
        '<div><h2>מסע הלמידה שלך</h2><p>בוחרים שיעור, מגלים רעיון חדש ומתרגלים</p></div>' +
      '</div>' +
      renderUnitTiles(gradeLessons) +
      '<section class="lesson-layout" aria-label="שיעורים">' +
        '<nav class="lesson-list" aria-label="רשימת שיעורים">' +
          '<p class="lesson-list-title">השיעורים שלנו</p>' +
          '<label class="lesson-filter-label" for="lesson-search">חיפוש שיעור</label>' +
          '<input class="lesson-search" id="lesson-search" type="search" value="' + escapeHtml(lessonSearch) +
            '" placeholder="למשל: מים, אור, גוף">' +
          '<label class="lesson-filter-label" for="unit-filter">תחום לימוד</label>' +
          '<select class="unit-filter" id="unit-filter"><option value="">כל התחומים</option>' +
            Array.from(new Set(gradeLessons.map(function (lesson) { return lesson.unit; }))).map(function (unit) {
              return '<option value="' + escapeHtml(unit) + '"' + (selectedUnit === unit ? ' selected' : '') +
                '>' + escapeHtml(unit) + '</option>';
            }).join("") +
          '</select>' +
          '<div class="lesson-list-items" id="lesson-list-items"></div>' +
        '</nav>' +
        '<article class="lesson-panel" id="lesson-content"></article>' +
      '</section>';
    if (storageWarning) showNotice(storageWarning);

    document.querySelectorAll("[data-grade]").forEach(function (button) {
      button.addEventListener("click", function () {
        const grade = Number(button.dataset.grade);
        if (grade === 4 && window.SCIENCE_GRADE4_APP) {
          window.SCIENCE_GRADE4_APP.chooseGrade(4);
          return;
        }
        selectedGrade = 6;
        try {
          localStorage.setItem("nitzotz.selected-grade", "6");
        } catch (error) {
          showNotice("אפשר להמשיך ללמוד. בחירת הכיתה לא נשמרה בדפדפן הזה.");
        }
        selectedLessonId = "";
        lessonSearch = "";
        selectedUnit = "";
        render();
      });
    });
    document.querySelectorAll("[data-unit]").forEach(function (button) {
      button.addEventListener("click", function () {
        selectedUnit = button.dataset.unit;
        lessonSearch = "";
        const firstLesson = gradeLessons.find(function (lesson) { return lesson.unit === selectedUnit; });
        if (firstLesson) selectedLessonId = firstLesson.id;
        render();
      });
    });
    const searchInput = document.getElementById("lesson-search");
    const unitFilter = document.getElementById("unit-filter");
    searchInput.addEventListener("input", function () {
      lessonSearch = searchInput.value;
      updateLessonList(gradeLessons);
    });
    unitFilter.addEventListener("change", function () {
      selectedUnit = unitFilter.value;
      updateLessonList(gradeLessons);
    });
    updateLessonList(gradeLessons);
    renderLesson();
  }

  function updateLessonList(gradeLessons) {
    const list = document.getElementById("lesson-list-items");
    if (!list) return;
    const filtered = visibleLessons(gradeLessons);
    list.innerHTML = filtered.length ? filtered.map(function (lesson) {
      return lessonButton(lesson, gradeLessons.indexOf(lesson));
    }).join("") : '<p class="empty-list">לא נמצאו שיעורים מתאימים.</p>';
    list.querySelectorAll("[data-lesson]").forEach(function (button) {
      button.addEventListener("click", function () {
        selectedLessonId = button.dataset.lesson;
        activeTab = "study";
        render();
      });
    });
  }

  function statCard(icon, value, label) {
    return '<div class="stat-card"><span class="stat-icon" aria-hidden="true">' + icon +
      '</span><span><span class="stat-value">' + escapeHtml(value) + '</span><span class="stat-label">' +
      escapeHtml(label) + '</span></span></div>';
  }

  function lessonButton(lesson, index) {
    const result = savedResult(lesson.id);
    const done = result && result.completed;
    return '<button class="lesson-button" type="button" data-lesson="' + escapeHtml(lesson.id) +
      '" aria-current="' + (lesson.id === selectedLessonId) + '">' +
      '<span class="lesson-number">' + String(index + 1).padStart(2, "0") + '</span>' +
      '<span class="lesson-button-copy"><span class="lesson-button-title">' + escapeHtml(lesson.title) +
      '</span><span class="lesson-button-meta">' + escapeHtml(lesson.unit) + ' · 20 דקות' +
      (lesson.optional ? ' · הרחבה' : '') + '</span></span>' +
      (done ? '<span class="lesson-done" aria-label="הושלם">✓</span>' : '') + '</button>';
  }

  function renderLesson() {
    const lesson = currentLesson();
    const container = document.getElementById("lesson-content");
    if (!lesson || !container) return;
    document.title = lesson.title + " — ניצוץ";
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    const result = savedResult(lesson.id);
    const gradeIndex = lessonsForGrade(selectedGrade).indexOf(lesson) + 1;
    container.innerHTML =
      '<div class="lesson-panel-inner">' +
        renderCurriculumProgress(selectedGrade) +
        '<span class="lesson-kicker">כיתה ' + gradeLabel(selectedGrade) + ' · שיעור ' + gradeIndex + ' · ' +
          escapeHtml(lesson.unit) + (lesson.optional ? ' · הרחבה לבחירה' : '') + '</span>' +
        '<h2 class="lesson-title">' + escapeHtml(lesson.title) + '</h2>' +
        '<p class="lesson-summary">' + escapeHtml(lesson.summary) + '</p>' +
        '<div class="lesson-tabs" role="tablist" aria-label="תוכן השיעור">' +
          tabButton("study", "לומדים ומתרגלים") + tabButton("teacher", "תכנון למורה") +
        '</div>' +
        '<div class="tab-content" id="active-tab-panel" role="tabpanel" aria-labelledby="tab-' + activeTab + '"></div>' +
      '</div>';
    container.querySelectorAll("[data-tab]").forEach(function (button) {
      button.addEventListener("click", function () {
        activeTab = button.dataset.tab;
        renderLesson();
      });
    });
    const panel = document.getElementById("active-tab-panel");
    panel.innerHTML = activeTab === "teacher" ? renderTeacher(lesson) : renderStudy(lesson, result);
    if (activeTab === "study") {
      bindQuiz(lesson);
      bindReadAloud(lesson);
      bindMiniGame(lesson);
      bindUnitFinish(lesson);
      bindVocabularyChecks();
    }
  }

  function tabButton(name, label) {
    return '<button class="tab-button" id="tab-' + name + '" type="button" role="tab" data-tab="' +
      name + '" aria-selected="' + (activeTab === name) + '" aria-controls="active-tab-panel">' +
      label + '</button>';
  }

  function renderDiagram(lesson, showCopyInstruction) {
    const nodes = lesson.diagram.nodes;
    const width = Math.max(560, nodes.length * 205 + 70);
    const boxWidth = Math.min(175, (width - 100) / nodes.length - 20);
    const gap = nodes.length > 1 ? (width - nodes.length * boxWidth - 80) / (nodes.length - 1) : 0;
    const start = width - 40 - boxWidth;
    const boxes = nodes.map(function (node, index) {
      const x = start - index * (boxWidth + gap);
      const lines = wrapSvgText(String(node), 18);
      const tspans = lines.map(function (line, lineIndex) {
        return '<tspan x="' + (x + boxWidth / 2) + '" dy="' + (lineIndex ? 21 : 0) + '">' +
          escapeHtml(line) + '</tspan>';
      }).join("");
      const textY = 75 - ((lines.length - 1) * 10);
      const arrow = index < nodes.length - 1 ?
        '<path class="diagram-arrow" marker-end="url(#arrow-head)" d="M ' + (x - 6) +
        ' 75 L ' + (x - boxWidth - gap + 6) + ' 75" />' : "";
      return '<rect class="diagram-node" x="' + x + '" y="39" width="' + boxWidth +
        '" height="72" rx="18"></rect><text class="diagram-label" text-anchor="middle" direction="rtl" ' +
        'unicode-bidi="plaintext" x="' + (x + boxWidth / 2) + '" y="' + textY + '">' + tspans +
        '</text>' + arrow;
    }).join("");
    return '<figure class="diagram-card"><figcaption class="diagram-caption">' +
      escapeHtml(lesson.diagram.caption) + '</figcaption><svg class="diagram-svg" role="img" ' +
      'aria-label="' + escapeHtml(lesson.diagram.caption + ": " + nodes.join(" ← ")) +
      '" viewBox="0 0 ' + width + ' 150" xmlns="http://www.w3.org/2000/svg">' +
      '<defs><marker id="arrow-head" markerWidth="8" markerHeight="8" refX="6" refY="4" ' +
      'orient="auto"><path d="M0,0 L8,4 L0,8" fill="#6ea58c"></path></marker></defs>' + boxes +
      '</svg>' + (showCopyInstruction ? '<p class="diagram-copy-instruction">' +
        escapeHtml(lesson.diagram.copyInstruction) + '</p>' : '') + '</figure>';
  }

  function wrapSvgText(value, maxLength) {
    const words = value.split(/\s+/);
    const lines = [];
    let line = "";
    words.forEach(function (word) {
      const next = line ? line + " " + word : word;
      if (next.length > maxLength && line) {
        lines.push(line);
        line = word;
      } else {
        line = next;
      }
    });
    if (line) lines.push(line);
    return lines.slice(0, 3);
  }

  function renderStudy(lesson, result) {
    return '<div class="explanation-header"><div><span class="section-kicker">לומדים צעד אחר צעד</span>' +
      '<h3>בואו נגלה: ' + escapeHtml(lesson.title) + '</h3></div>' +
      '<div class="read-aloud-controls"><button class="secondary-button read-aloud-button" type="button" data-read-aloud>' +
      readAloudButtonContent(false) + '</button>' +
      '<span id="read-aloud-status" class="read-aloud-status" aria-live="polite"></span></div></div>' +
      renderStudentExplanation(lesson) +
      (lesson.learningActivity ? '<aside class="try-it-card"><strong>בואו ננסה</strong><p>' +
        escapeHtml(lesson.learningActivity) + '</p></aside>' : '') +
      renderVocabulary(lesson) +
      (lesson.guidingQuestions && lesson.guidingQuestions.length ?
        '<section class="content-card guiding-questions"><h3>שאלות לשיחה עם הורה או מורה</h3><ul>' +
          lesson.guidingQuestions.map(function (question) {
            return '<li>' + escapeHtml(question) + '</li>';
          }).join("") + '</ul></section>' : '') +
      renderDiagram(lesson) +
      '<section class="mini-game-section"><div class="mini-game-heading"><span class="section-kicker">לומדים תוך כדי משחק</span>' +
        '<h3>משחקון: ' + escapeHtml(lesson.title) + '</h3></div>' + renderMiniGame(lesson) + '</section>' +
      renderQuiz(lesson, result) +
      renderUnitFinish(lesson);
  }

  function renderStudentExplanation(lesson) {
    if (lesson.studentSections && lesson.studentSections.length) {
      return '<section class="student-explanation student-sections" aria-label="הסבר לתלמידים">' +
        lesson.studentSections.map(function (section) {
          return '<article class="student-section"><h4>' + escapeHtml(section.heading) + '</h4><p>' +
            escapeHtml(section.text) + '</p></article>';
        }).join("") + '</section>';
    }
    return '<section class="student-explanation" aria-label="הסבר לתלמידים">' +
      lesson.studentExplanation.map(function (paragraph) {
        return '<p>' + escapeHtml(paragraph) + '</p>';
      }).join("") + '</section>';
  }

  const supportingVocabulary = [
    { term: "משורה", definition: "כלי שקוף עם סימוני נפח, שבו קוראים כמה נוזל יש." },
    { term: "מאזניים", definition: "כלי שמשווה או מודד מסה של חפצים." },
    { term: "מסה", definition: "כמות החומר בגוף; מודדים אותה במאזניים." },
    { term: "נפח", definition: "המקום שחומר או גוף תופס." },
    { term: "מיליליטר", definition: "יחידה קטנה למדידת נפח של נוזל." },
    { term: "מצב צבירה", definition: "הצורה שבה חומר מופיע: מוצק, נוזל או גז." },
    { term: "התאדות", definition: "תהליך שבו נוזל הופך לגז." },
    { term: "התעבות", definition: "תהליך שבו גז מתקרר והופך לנוזל." },
    { term: "התכה", definition: "תהליך שבו מוצק מתחמם והופך לנוזל." },
    { term: "התמצקות", definition: "תהליך שבו נוזל מתקרר והופך למוצק." },
    { term: "משקעים", definition: "מים שיורדים מן העננים, כמו גשם, שלג או ברד." },
    { term: "חמצן", definition: "גז באוויר שגוף האדם ובעלי חיים צריכים לנשימה." },
    { term: "פוטוסינתזה", definition: "תהליך שבו צמחים משתמשים באור כדי לייצר לעצמם מזון." },
    { term: "יצרן", definition: "יצור חי, כמו צמח, שמייצר לעצמו מזון." },
    { term: "צרכן", definition: "יצור חי שמקבל מזון מאכילת יצורים חיים אחרים." },
    { term: "מערכת אקולוגית", definition: "סביבה שבה יצורים חיים והסביבה הדוממת משפיעים זה על זה." },
    { term: "תצפית", definition: "איסוף מידע בעזרת החושים או כלי מדידה." },
    { term: "השערה", definition: "ניחוש שאפשר לבדוק בעזרת תצפית או ניסוי." },
    { term: "מוליך", definition: "חומר שמעביר חום או חשמל בקלות יחסית." },
    { term: "מבודד", definition: "חומר שמאט מעבר של חום או חשמל." }
  ];

  function vocabularyForLesson(lesson) {
    const candidates = vocabularyCandidates(lesson);
    const gradeLessons = lessonsForGrade(lesson.grade);
    const lessonIndex = gradeLessons.findIndex(function (item) { return item.id === lesson.id; });
    const earlierTerms = {};
    gradeLessons.slice(0, lessonIndex < 0 ? 0 : lessonIndex).forEach(function (earlierLesson) {
      vocabularyCandidates(earlierLesson).forEach(function (item) {
        earlierTerms[vocabularyKey(item.term)] = true;
      });
    });
    const seenTerms = {};
    return candidates.filter(function (item) {
      const key = vocabularyKey(item.term);
      if (seenTerms[key] || earlierTerms[key]) return false;
      seenTerms[key] = true;
      return true;
    });
  }

  function vocabularyCandidates(lesson) {
    const explicit = lesson.vocabulary || [];
    const quizText = lesson.quiz.multipleChoice.map(function (question) {
      return question.prompt + " " + question.options.join(" ");
    }).join(" ") + " " + lesson.quiz.openQuestion;
    const explicitTerms = explicit.map(function (item) { return item.term; });
    const additions = supportingVocabulary.filter(function (item) {
      return quizText.indexOf(item.term) !== -1 && explicitTerms.indexOf(item.term) === -1;
    });
    return explicit.concat(additions);
  }

  function vocabularyKey(term) {
    const key = String(term).toLocaleLowerCase("he").replace(/[^א-תa-z0-9]/g, "");
    const aliases = {
      ml: "מיליליטר",
      מלml: "מיליליטר",
      מיליליטרים: "מיליליטר",
      kg: "קילוגרם",
      קגkg: "קילוגרם",
      cm: "סנטימטר",
      סמcm: "סנטימטר"
    };
    return aliases[key] || key;
  }

  function renderVocabulary(lesson) {
    const vocabulary = vocabularyForLesson(lesson);
    if (!vocabulary.length) return "";
    return '<section class="content-card vocabulary-card"><h3>מילים שכדאי להכיר</h3>' +
      '<p class="vocabulary-instruction">סמנו ✓ ליד מילה שאתם יכולים להסביר.</p><dl>' +
      vocabulary.map(function (item) {
        const key = vocabularyProgressKey(lesson.grade, item.term);
        const checked = Boolean(progress[key] && progress[key].completed);
        return '<div class="vocabulary-item"><dt><label><input type="checkbox" data-vocabulary-check="' +
          escapeHtml(key) + '"' + (checked ? ' checked' : '') + '><span>' + escapeHtml(item.term) +
          '</span></label></dt><dd>' +
          escapeHtml(item.definition) + '</dd></div>';
      }).join("") + '</dl></section>';
  }

  function vocabularyProgressKey(grade, term) {
    return "__vocabulary__" + grade + "__" + vocabularyKey(term);
  }

  function bindVocabularyChecks() {
    document.querySelectorAll("[data-vocabulary-check]").forEach(function (checkbox) {
      checkbox.addEventListener("change", function () {
        const key = checkbox.dataset.vocabularyCheck;
        if (checkbox.checked) {
          progress[key] = { completed: true, checkedAt: new Date().toISOString() };
        } else {
          delete progress[key];
        }
        saveProgress();
      });
    });
  }

  function renderMiniGame(lesson) {
    if (lesson.grade === 4 && (/חומר|מדידה/.test(lesson.unit) || /חומר/.test(lesson.title))) {
      return renderSortingGame();
    }
    if (/מחזור|מעגל|תהליך|מסלול|שרשרת|רצף|שינוי/.test(lesson.unit + lesson.title)) {
      return renderSequenceGame(lesson);
    }
    return renderMatchingGame(lesson);
  }

  function renderSortingGame() {
    const items = shuffleArray([
      { name: "ספה", category: "solid" },
      { name: "קמח", category: "solid" },
      { name: "קוביית קרח", category: "solid" },
      { name: "מים", category: "liquid" },
      { name: "שמן", category: "liquid" },
      { name: "אוויר", category: "gas" },
      { name: "mL", category: "unit" },
      { name: "kg", category: "unit" },
      { name: "cm", category: "unit" }
    ]);
    return '<div class="sorting-game" data-game="sorting">' +
      '<p class="game-instructions">לחצו על פריט ואז על הארגז המתאים. יחידות מדידה הן לא חומרים!</p>' +
      '<div class="sorting-items" aria-label="פריטים למיון">' + items.map(function (item) {
        return '<button class="sorting-item" type="button" data-sort-item="' + item.category +
          '" data-item-name="' + escapeHtml(item.name) + '">' + escapeHtml(item.name) + '</button>';
      }).join("") + '</div>' +
      '<div class="sorting-crates">' +
        '<button class="sorting-crate solid-crate" type="button" data-sort-crate="solid"><span>' + svgIcon("cube") + '</span><strong>מוצק</strong></button>' +
        '<button class="sorting-crate liquid-crate" type="button" data-sort-crate="liquid"><span>' + svgIcon("water") + '</span><strong>נוזל</strong></button>' +
        '<button class="sorting-crate gas-crate" type="button" data-sort-crate="gas"><span>' + svgIcon("bubbles") + '</span><strong>גז</strong></button>' +
        '<button class="sorting-crate unit-crate" type="button" data-sort-crate="unit"><span>' + svgIcon("ruler") + '</span><strong>יחידות מדידה</strong></button>' +
      '</div><p class="game-status" data-game-status aria-live="polite">מיינו את כל 9 הפריטים.</p></div>';
  }

  function renderSequenceGame(lesson) {
    return '<div class="sequence-game" data-game="sequence">' +
      '<p class="game-instructions">לחצו על השלבים לפי הסדר הנכון בתרשים של השיעור.</p>' +
      '<div class="sequence-options">' + shuffleArray(lesson.diagram.nodes).map(function (node) {
        return '<button class="sequence-option" type="button" data-sequence-item>' +
          escapeHtml(node) + '</button>';
      }).join("") + '</div><div class="sequence-answer" data-sequence-answer aria-live="polite"></div>' +
      '<div class="game-controls"><button class="secondary-button" type="button" data-sequence-reset>התחלה מחדש</button>' +
      '<p class="game-status" data-game-status aria-live="polite">בנו את הרצף הנכון.</p></div></div>';
  }

  function renderMatchingGame(lesson) {
    const pairs = lesson.quiz.multipleChoice.slice(0, 4).map(function (question, index) {
      return { id: String(index), question: question.prompt, answer: question.options[0] };
    });
    const cards = [];
    pairs.forEach(function (pair) {
      cards.push({ pair: pair.id, side: "question", text: pair.question });
      cards.push({ pair: pair.id, side: "answer", text: pair.answer });
    });
    return '<div class="matching-game" data-game="matching">' +
      '<p class="game-instructions">הפכו קלף אחד ואז חפשו את התשובה המתאימה לו.</p>' +
      '<div class="matching-cards">' + shuffleArray(cards).map(function (card) {
        return '<button class="matching-card" type="button" data-pair="' + card.pair +
          '" data-card-side="' + card.side + '" data-card-text="' + escapeHtml(card.text) +
          '" aria-label="קלף מוסתר">?</button>';
      }).join("") + '</div><p class="game-status" data-game-status aria-live="polite">מצאו את כל ארבעת הזוגות.</p></div>';
  }

  function shuffleArray(items) {
    const shuffled = items.slice();
    for (let index = shuffled.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      const value = shuffled[index];
      shuffled[index] = shuffled[swapIndex];
      shuffled[swapIndex] = value;
    }
    return shuffled;
  }

  function renderUnitFinish(lesson) {
    const group = unitGroups(lessonsForGrade(lesson.grade)).find(function (item) {
      return item.name === lesson.unit;
    });
    if (!group || group.lessons[group.lessons.length - 1].id !== lesson.id) return "";
    const key = unitProgressKey(lesson.grade, lesson.unit);
    const done = Boolean(unitCompletionRecord(lesson.grade, lesson.unit));
    const customSummary = group.lessons.find(function (item) { return item.unitSummary; });
    const summary = customSummary ? [customSummary.unitSummary] :
      group.lessons.reduce(function (points, item) {
        return points.concat(item.review);
      }, []).slice(0, 4);
    return '<section class="unit-finish-card" data-unit-finish="' + escapeHtml(key) + '">' +
      '<span class="section-kicker">סוף היחידה</span><h3>מה למדנו ב״' + escapeHtml(group.name) + '״?</h3>' +
      '<ul>' + summary.map(function (point) {
        return '<li>' + escapeHtml(point) + '</li>';
      }).join("") + '</ul>' +
      (done ? '<p class="unit-finished-message">✓ היחידה הושלמה! האריח שלה צבעוני עכשיו.</p>' :
        '<label class="unit-check-label"><input type="checkbox" data-unit-check> קראתי את הסיכום ואני מרגיש/ה מוכן/ה לסיים את היחידה.</label>' +
        '<button class="primary-button unit-finish-button" type="button" data-finish-unit disabled>סיום היחידה ✓</button>') +
    '</section>';
  }

  function bindReadAloud(lesson) {
    const button = document.querySelector("[data-read-aloud]");
    if (!button) return;
    button.addEventListener("click", function () {
      const status = document.getElementById("read-aloud-status");
      if (!("speechSynthesis" in window) || typeof SpeechSynthesisUtterance === "undefined") {
        if (status) status.textContent = "ההקראה בקול אינה זמינה בדפדפן הזה.";
        return;
      }
      if (window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
        button.innerHTML = readAloudButtonContent(false);
        if (status) status.textContent = "ההקראה נעצרה.";
        return;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(lesson.studentExplanation.join(" "));
      utterance.lang = "he-IL";
      utterance.rate = 0.9;
      utterance.onend = function () {
        button.innerHTML = readAloudButtonContent(false);
        if (status) status.textContent = "ההקראה הסתיימה.";
      };
      utterance.onerror = function () {
        button.innerHTML = readAloudButtonContent(false);
        if (status) status.textContent = "לא ניתן להקריא את הטקסט כרגע.";
      };
      button.innerHTML = readAloudButtonContent(true);
      if (status) status.textContent = "מקריאים את ההסבר…";
      window.speechSynthesis.speak(utterance);
    });
  }

  function readAloudButtonContent(isSpeaking) {
    return '<span class="button-icon">' + svgIcon(isSpeaking ? "stop" : "speaker") + '</span>' +
      (isSpeaking ? "עצור הקראה" : "הקראה בקול");
  }

  function bindMiniGame(lesson) {
    const game = document.querySelector("[data-game]");
    if (!game) return;
    const status = game.querySelector("[data-game-status]");
    if (game.dataset.game === "sorting") {
      let selectedItem = null;
      let sortedCount = 0;
      game.querySelectorAll("[data-sort-item]").forEach(function (item) {
        item.addEventListener("click", function () {
          if (item.disabled) return;
          game.querySelectorAll(".sorting-item.is-selected").forEach(function (selected) {
            selected.classList.remove("is-selected");
          });
          selectedItem = item;
          item.classList.add("is-selected");
          status.textContent = "בחרתם: " + item.dataset.itemName + ". עכשיו בחרו ארגז.";
        });
      });
      game.querySelectorAll("[data-sort-crate]").forEach(function (crate) {
        crate.addEventListener("click", function () {
          if (!selectedItem) {
            status.textContent = "בחרו קודם פריט למיון.";
            return;
          }
          if (crate.dataset.sortCrate === selectedItem.dataset.sortItem) {
            selectedItem.disabled = true;
            selectedItem.classList.remove("is-selected");
            selectedItem.classList.add("is-sorted");
            selectedItem = null;
            sortedCount += 1;
            status.textContent = sortedCount === 9 ?
              "כל הכבוד! מיינתם נכון את כל הפריטים." : "נכון! מיינו את הפריט הבא.";
          } else {
            status.textContent = "נסו שוב: חשבו אם זה חומר או יחידת מדידה.";
          }
        });
      });
      return;
    }
    if (game.dataset.game === "sequence") {
      const answer = game.querySelector("[data-sequence-answer]");
      const expected = lesson.diagram.nodes;
      const selected = [];
      function resetSequence() {
        selected.length = 0;
        answer.innerHTML = "";
        game.querySelectorAll("[data-sequence-item]").forEach(function (item) {
          item.disabled = false;
          item.classList.remove("is-selected");
        });
        status.textContent = "בנו את הרצף הנכון.";
      }
      game.querySelectorAll("[data-sequence-item]").forEach(function (item) {
        item.addEventListener("click", function () {
          if (item.disabled) return;
          item.disabled = true;
          item.classList.add("is-selected");
          selected.push(item.textContent);
          answer.innerHTML = selected.map(function (node, index) {
            return '<span class="sequence-chip">' + (index + 1) + '. ' + escapeHtml(node) + '</span>';
          }).join("");
          if (selected.length === expected.length) {
            const correct = selected.every(function (node, index) { return node === expected[index]; });
            status.textContent = correct ? "מעולה! בניתם את הרצף הנכון." :
              "כמעט. השוו לתרשים ונסו שוב.";
          }
        });
      });
      game.querySelector("[data-sequence-reset]").addEventListener("click", resetSequence);
      return;
    }
    const revealed = [];
    let matchedCount = 0;
    let locked = false;
    game.querySelectorAll("[data-pair]").forEach(function (card) {
      card.addEventListener("click", function () {
        if (locked || card.disabled || revealed.indexOf(card) !== -1) return;
        card.textContent = card.dataset.cardText;
        card.classList.add("is-revealed");
        card.setAttribute("aria-label", card.dataset.cardText);
        revealed.push(card);
        if (revealed.length < 2) return;
        const first = revealed[0];
        const second = revealed[1];
        const isPair = first.dataset.pair === second.dataset.pair &&
          first.dataset.cardSide !== second.dataset.cardSide;
        if (isPair) {
          first.disabled = true;
          second.disabled = true;
          first.classList.add("is-matched");
          second.classList.add("is-matched");
          revealed.length = 0;
          matchedCount += 1;
          status.textContent = matchedCount === 4 ? "ניצחתם! מצאתם את כל הזוגות." :
            "זוג מצוין! המשיכו לחפש.";
          return;
        }
        locked = true;
        status.textContent = "אלה לא זוג תואם. נסו שני קלפים אחרים.";
        window.setTimeout(function () {
          revealed.forEach(function (revealedCard) {
            revealedCard.textContent = "?";
            revealedCard.classList.remove("is-revealed");
            revealedCard.setAttribute("aria-label", "קלף מוסתר");
          });
          revealed.length = 0;
          locked = false;
        }, 850);
      });
    });
  }

  function bindUnitFinish() {
    const checkbox = document.querySelector("[data-unit-check]");
    const button = document.querySelector("[data-finish-unit]");
    const section = document.querySelector("[data-unit-finish]");
    if (!checkbox || !button || !section) return;
    checkbox.addEventListener("change", function () {
      button.disabled = !checkbox.checked;
    });
    button.addEventListener("click", function () {
      if (!checkbox.checked) return;
      progress[section.dataset.unitFinish] = {
        completed: true,
        completedAt: new Date().toISOString()
      };
      saveProgress();
      render();
    });
  }

  function renderQuiz(lesson, result) {
    const questions = lesson.quiz.multipleChoice;
    const quizItems = questions.map(function (question, index) {
      const options = question.options.map(function (option, optionIndex) {
        return { text: option, answer: optionIndex === 0 };
      }).sort(function () { return Math.random() - .5; });
      return '<fieldset class="question-card"><legend><span class="question-number">' + (index + 1) +
        '</span> ' + escapeHtml(question.prompt) + '</legend>' +
        options.map(function (option) {
          return '<label class="answer-option"><input required type="radio" name="q-' + index +
            '" value="' + (option.answer ? "1" : "0") + '"><span>' + escapeHtml(option.text) +
            '</span></label>';
        }).join("") + '</fieldset>';
    }).join("");
    return '<section class="content-card quiz-card" aria-labelledby="quiz-title">' +
      '<div class="quiz-header"><h3 id="quiz-title">בודקים מה גילינו</h3><span class="quiz-count">10 שאלות</span></div>' +
      '<p class="quiz-note">9 שאלות בחירה ושאלה פתוחה אחת. בשאלה הפתוחה כדאי להסביר במילים שלכם.</p>' +
      '<form id="quiz-form" data-lesson="' + escapeHtml(lesson.id) + '">' + quizItems +
        '<fieldset class="question-card"><legend><span class="question-number">10</span> ' +
          escapeHtml(lesson.quiz.openQuestion) + '</legend>' +
          '<label class="sr-only" for="open-answer">התשובה שלך לשאלה הפתוחה</label>' +
          '<textarea class="open-answer" id="open-answer" name="open-answer" required ' +
          'placeholder="כתבו תשובה קצרה במילים שלכם..."></textarea></fieldset>' +
        '<div class="quiz-actions"><button class="primary-button" type="submit">בדיקת התשובות <span aria-hidden="true">←</span></button>' +
        (result ? '<span class="quiz-note">הניסיון הקודם: ' + result.score + ' מתוך 9</span>' : '') +
        '</div><div id="quiz-result" aria-live="polite"></div></form></section>';
  }

  function renderTeacher(lesson) {
    return renderDiagram(lesson, true) +
      '<div class="teacher-header"><h3>מהלך שיעור שאפשר ללמד ב-20 דקות</h3><span class="duration-pill">20 דקות</span></div>' +
      '<div class="teacher-brief">' +
        '<section class="content-card"><h3>מטרות</h3><ul>' +
          lesson.teacher.goals.map(function (goal) { return '<li>' + escapeHtml(goal) + '</li>'; }).join("") +
        '</ul></section>' +
        '<section class="content-card"><h3>ציוד והכנה</h3><ul>' +
          lesson.teacher.materials.map(function (material) { return '<li>' + escapeHtml(material) + '</li>'; }).join("") +
        '</ul></section>' +
      '</div>' +
      '<section class="content-card teacher-explanation"><h3>הסבר למורה</h3><p>' +
        escapeHtml(lesson.teacher.explanation) + '</p></section>' +
      (lesson.teacher.examples.length ? '<section class="teacher-examples"><h3>דוגמאות להמחשה למורה</h3><ul>' +
        lesson.teacher.examples.map(function (example) {
          return '<li>' + escapeHtml(example) + '</li>';
        }).join("") + '</ul></section>' : '') +
      '<ol class="steps">' + lesson.teacher.steps.map(function (step) {
        return '<li class="step"><span class="step-time">' + escapeHtml(step.time) +
          '</span><div><h4>' + escapeHtml(step.title) + '</h4><p>' + escapeHtml(step.description) +
          '</p></div></li>';
      }).join("") + '</ol>' +
      '<div class="teacher-writing-grid">' +
        '<section class="content-card"><h3>מה לכתוב על הלוח</h3><pre class="board-text">' +
          escapeHtml(lesson.teacher.boardText) + '</pre></section>' +
        '<section class="content-card"><h3>להעתקה או להכתבה למחברת</h3><p class="notebook-text">' +
          escapeHtml(lesson.teacher.notebookText) + '</p></section>' +
      '</div>' +
      (lesson.teacher.safety ? '<aside class="safety-note"><strong>בטיחות:</strong> ' +
        escapeHtml(lesson.teacher.safety) + '</aside>' : '');
  }

  function bindQuiz(lesson) {
    const form = document.getElementById("quiz-form");
    if (!form) return;
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const data = new FormData(form);
      let score = 0;
      lesson.quiz.multipleChoice.forEach(function (_, index) {
        if (data.get("q-" + index) === "1") score += 1;
      });
      const answer = String(data.get("open-answer") || "").trim();
      const expected = lesson.quiz.sampleAnswer;
      const result = document.getElementById("quiz-result");
      const completed = score >= 6;
      progress[lesson.id] = { score: score, completed: completed, answeredAt: new Date().toISOString() };
      saveProgress();
      result.innerHTML = '<div class="quiz-result ' + (completed ? "success" : "retry") + '">' +
        '<strong>' + score + ' מתוך 9 תשובות נכונות.</strong> ' +
        (completed ? 'כל הכבוד, השלמתם את השיעור!' : 'כדאי לחזור על הרעיון ולנסות שוב.') +
        '<p><strong>רעיונות לתשובה הפתוחה:</strong> ' + escapeHtml(expected) + '</p>' +
        '<p>כתבתם: ' + escapeHtml(answer) + '</p></div>';
      render();
      const refreshedResult = document.getElementById("quiz-result");
      if (refreshedResult) refreshedResult.innerHTML = result.innerHTML;
    });
  }

  function start() {
    if (!Array.isArray(window.SCIENCE_LESSONS)) {
      app.innerHTML = '<div class="empty-state">לא הצלחנו לטעון את השיעורים. יש לוודא שקובץ data/lessons.js נמצא בתיקייה.</div>';
      return;
    }
    lessons = window.SCIENCE_LESSONS;
    if (window.SCIENCE_GRADE4_APP && window.SCIENCE_GRADE4_APP.shouldStart()) {
      window.SCIENCE_GRADE4_APP.start();
      return;
    }
    startGrade6();
  }

  function startGrade6() {
    selectedGrade = 6;
    selectedLessonId = "";
    lessonSearch = "";
    selectedUnit = "";
    activeTab = "study";
    try {
      localStorage.setItem("nitzotz.selected-grade", "6");
    } catch (error) {
      storageWarning = "אפשר להמשיך ללמוד. בחירת הכיתה לא נשמרה בדפדפן הזה.";
    }
    const brand = document.querySelector(".brand");
    if (brand && !brand.dataset.legacyBound) {
      brand.addEventListener("click", function (event) {
        if (window.SCIENCE_GRADE4_APP && window.SCIENCE_GRADE4_APP.shouldStart()) return;
        event.preventDefault();
        if (window.SCIENCE_GRADE4_APP) {
          window.SCIENCE_GRADE4_APP.showGradeChoice();
          return;
        }
        if (window.location.hash !== "#/g/6") {
          history.replaceState(null, "", "#/g/6");
        }
        render();
      });
      brand.dataset.legacyBound = "true";
    }
    render();
  }

  window.SCIENCE_LEGACY_APP = { startGrade6: startGrade6 };

  start();
}());
