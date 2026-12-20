(function () {
  "use strict";

  const app = document.getElementById("app");
  const storageKey = "nitzotz-progress-v1";
  let lessons = [];
  let selectedGrade = 4;
  let selectedLessonId = "";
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
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  function lessonsForGrade(grade) {
    return lessons.filter(function (lesson) { return lesson.grade === grade; });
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

  function render() {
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
            (selectedGrade === grade) + '">כיתה ' + grade + '</button>';
        }).join("") +
      '</div>' +
      '<section class="dashboard-stats" aria-label="התקדמות בלמידה">' +
        statCard("✎", gradeLessons.length, "שיעורים קצרים לכיתה " + selectedGrade) +
        statCard("✓", completedCount(selectedGrade), "שיעורים שהושלמו") +
        statCard("◷", "20", "דקות לכל שיעור") +
      '</section>' +
      '<div class="section-heading">' +
        '<div><h2>מסע הלמידה שלך</h2><p>בוחרים שיעור, מגלים רעיון חדש ומתרגלים</p></div>' +
      '</div>' +
      '<section class="lesson-layout" aria-label="שיעורים">' +
        '<nav class="lesson-list" aria-label="רשימת שיעורים">' +
          '<p class="lesson-list-title">השיעורים שלנו</p>' +
          gradeLessons.map(lessonButton).join("") +
        '</nav>' +
        '<article class="lesson-panel" id="lesson-content"></article>' +
      '</section>';
    if (storageWarning) showNotice(storageWarning);

    document.querySelectorAll("[data-grade]").forEach(function (button) {
      button.addEventListener("click", function () {
        selectedGrade = Number(button.dataset.grade);
        selectedLessonId = "";
        render();
      });
    });
    document.querySelectorAll("[data-lesson]").forEach(function (button) {
      button.addEventListener("click", function () {
        selectedLessonId = button.dataset.lesson;
        activeTab = "study";
        render();
      });
    });
    renderLesson();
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
      '</span><span class="lesson-button-meta">' + escapeHtml(lesson.topic) + ' · 20 דקות</span></span>' +
      (done ? '<span class="lesson-done" aria-label="הושלם">✓</span>' : '') + '</button>';
  }

  function renderLesson() {
    const lesson = currentLesson();
    const container = document.getElementById("lesson-content");
    if (!lesson || !container) return;
    const result = savedResult(lesson.id);
    const gradeIndex = lessonsForGrade(selectedGrade).indexOf(lesson) + 1;
    container.innerHTML =
      '<div class="lesson-panel-inner">' +
        '<span class="lesson-kicker">כיתה ' + selectedGrade + ' · שיעור ' + gradeIndex + ' · ' +
          escapeHtml(lesson.topic) + '</span>' +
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
    if (activeTab === "study") bindQuiz(lesson);
  }

  function tabButton(name, label) {
    return '<button class="tab-button" id="tab-' + name + '" type="button" role="tab" data-tab="' +
      name + '" aria-selected="' + (activeTab === name) + '" aria-controls="active-tab-panel">' +
      label + '</button>';
  }

  function renderDiagram(lesson) {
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
      '</svg></figure>';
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
    return renderDiagram(lesson) +
      '<div class="study-grid">' +
        '<section class="content-card"><h3><span aria-hidden="true">✦</span> הרעיון המרכזי</h3>' +
          '<ul>' + lesson.review.map(function (point) { return '<li>' + escapeHtml(point) + '</li>'; }).join("") + '</ul></section>' +
        '<section class="content-card"><h3><span aria-hidden="true">⌕</span> חושבים כמו מדענים</h3>' +
          '<ul>' + lesson.skills.map(function (point) { return '<li>' + escapeHtml(point) + '</li>'; }).join("") + '</ul></section>' +
      '</div>' + renderQuiz(lesson, result);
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
    return renderDiagram(lesson) +
      '<div class="teacher-header"><h3>מהלך שיעור שאפשר ללמד ב-20 דקות</h3><span class="duration-pill">20 דקות</span></div>' +
      '<div class="teacher-brief">' +
        '<section class="content-card"><h3>🎯 מטרות</h3><ul>' +
          lesson.teacher.goals.map(function (goal) { return '<li>' + escapeHtml(goal) + '</li>'; }).join("") +
        '</ul></section>' +
        '<section class="content-card"><h3>🧰 ציוד והכנה</h3><ul>' +
          lesson.teacher.materials.map(function (material) { return '<li>' + escapeHtml(material) + '</li>'; }).join("") +
        '</ul></section>' +
      '</div>' +
      '<ol class="steps">' + lesson.teacher.steps.map(function (step) {
        return '<li class="step"><span class="step-time">' + escapeHtml(step.time) +
          '</span><div><h4>' + escapeHtml(step.title) + '</h4><p>' + escapeHtml(step.description) +
          '</p></div></li>';
      }).join("") + '</ol>' +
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
    render();
  }

  start();
}());
