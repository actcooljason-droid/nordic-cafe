/**
 * Nordic Cafe — 生词巩固练习
 * Fill-in-the-blank vocabulary quiz
 */
(function () {
  'use strict';

  // ========== Constants ==========
  var STORAGE_KEY = 'nordic_cafe_words';
  var DATA_URL = 'data/words.json';
  var QUIZ_SIZE = 20; // max questions per round

  // ========== DOM Elements ==========
  var sidebar = document.getElementById('sidebar');
  var overlay = document.getElementById('sidebarOverlay');
  var hamburger = document.getElementById('hamburgerBtn');
  var vocabToggle = document.getElementById('vocabToggle');
  var vocabDropdown = document.getElementById('vocabDropdown');

  var gradeFilter = document.getElementById('gradeFilter');
  var startBtn = document.getElementById('startBtn');
  var restartBtn = document.getElementById('restartBtn');
  var vocabProgress = document.getElementById('vocabProgress');
  var progressText = document.getElementById('progressText');
  var progressAccuracy = document.getElementById('progressAccuracy');
  var progressBarFill = document.getElementById('progressBarFill');
  var vocabCard = document.getElementById('vocabCard');
  var vocabDifficulty = document.getElementById('vocabDifficulty');
  var vocabGrade = document.getElementById('vocabGrade');
  var meaningText = document.getElementById('meaningText');
  var sentenceText = document.getElementById('sentenceText');
  var vocabInput = document.getElementById('vocabInput');
  var submitBtn = document.getElementById('submitBtn');
  var vocabFeedback = document.getElementById('vocabFeedback');
  var hintBtn = document.getElementById('hintBtn');
  var hintText = document.getElementById('hintText');
  var nextBtn = document.getElementById('nextBtn');
  var vocabSummary = document.getElementById('vocabSummary');
  var vocabEmpty = document.getElementById('vocabEmpty');

  // Summary elements
  var summaryTotal = document.getElementById('summaryTotal');
  var summaryCorrect = document.getElementById('summaryCorrect');
  var summaryWrong = document.getElementById('summaryWrong');
  var summaryAccuracy = document.getElementById('summaryAccuracy');
  var summaryWrongList = document.getElementById('summaryWrongList');
  var wrongWords = document.getElementById('wrongWords');
  var retryBtn = document.getElementById('retryBtn');

  // ========== State ==========
  var allWords = [];
  var quizWords = [];
  var currentIndex = 0;
  var correctCount = 0;
  var wrongCount = 0;
  var hintLevel = 0; // 0 = no hint, 1 = first hint, 2 = second, 3 = show answer
  var answered = false;
  var wrongList = [];

  // ========== Sidebar Logic (shared across pages) ==========
  var mainWrapper = document.querySelector('.main-wrapper');

  function isMobile() {
    return window.innerWidth <= 768;
  }

  function openSidebar() {
    sidebar.classList.add('open');
    sidebar.classList.remove('collapsed');
    if (isMobile()) {
      overlay.classList.add('visible');
      document.body.style.overflow = 'hidden';
    } else {
      mainWrapper.style.marginLeft = '';
    }
  }

  function closeSidebar() {
    if (isMobile()) {
      sidebar.classList.remove('open');
      overlay.classList.remove('visible');
      document.body.style.overflow = '';
    } else {
      sidebar.classList.add('collapsed');
      mainWrapper.style.marginLeft = '0';
    }
  }

  hamburger.addEventListener('click', function () {
    if (isMobile()) {
      sidebar.classList.contains('open') ? closeSidebar() : openSidebar();
    } else {
      sidebar.classList.contains('collapsed') ? openSidebar() : closeSidebar();
    }
  });

  overlay.addEventListener('click', closeSidebar);

  // Vocab dropdown
  vocabToggle.addEventListener('click', function (e) {
    e.preventDefault();
    this.classList.toggle('open');
    vocabDropdown.classList.toggle('open');
  });

  // ========== Data Loading ==========
  function loadWords(callback) {
    // Try localStorage first
    var stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        allWords = JSON.parse(stored);
        if (allWords && allWords.length > 0) {
          callback();
          return;
        }
      } catch (e) {
        // Fall through to fetch
      }
    }

    // Fetch from JSON file
    var xhr = new XMLHttpRequest();
    xhr.open('GET', DATA_URL, true);
    xhr.onload = function () {
      if (xhr.status === 200) {
        try {
          allWords = JSON.parse(xhr.responseText);
          localStorage.setItem(STORAGE_KEY, JSON.stringify(allWords));
          callback();
        } catch (e) {
          showError('数据解析失败');
        }
      } else {
        showError('无法加载生词数据（' + xhr.status + '）');
      }
    };
    xhr.onerror = function () {
      showError('网络错误，无法加载生词数据');
    };
    xhr.send();
  }

  function showError(msg) {
    vocabEmpty.querySelector('.empty-text').textContent = msg;
    vocabEmpty.querySelector('.empty-hint').textContent = '请检查 data/words.json 文件是否存在';
  }

  // ========== Quiz Logic ==========

  /** Shuffle array (Fisher-Yates) */
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  /** Filter words by grade, shuffle, take up to QUIZ_SIZE */
  function prepareQuiz() {
    var grade = gradeFilter.value;
    var pool = grade === 'all' ? allWords : allWords.filter(function (w) {
      return w.grade === grade;
    });

    if (pool.length === 0) {
      alert('该年级没有生词数据，请选择其他年级');
      return false;
    }

    quizWords = shuffle(pool).slice(0, QUIZ_SIZE);
    currentIndex = 0;
    correctCount = 0;
    wrongCount = 0;
    hintLevel = 0;
    answered = false;
    wrongList = [];
    return true;
  }

  /** Show a question */
  function showQuestion() {
    var word = quizWords[currentIndex];

    // Update progress
    progressText.textContent = '第 ' + (currentIndex + 1) + ' 题 / 共 ' + quizWords.length + ' 题';
    var pct = Math.round(((currentIndex) / quizWords.length) * 100);
    progressBarFill.style.width = pct + '%';
    updateAccuracy();

    // Update card content
    vocabDifficulty.querySelector('.difficulty-text').textContent = '难度 ' + word.difficulty;
    vocabGrade.textContent = word.grade;
    meaningText.textContent = word.meaning;
    sentenceText.textContent = word.sentence;

    // Reset state
    vocabInput.value = '';
    vocabInput.disabled = false;
    vocabInput.classList.remove('input-correct', 'input-wrong');
    vocabFeedback.textContent = '';
    vocabFeedback.className = 'vocab-feedback';
    hintText.textContent = '';
    hintLevel = 0;
    answered = false;
    nextBtn.style.display = 'none';
    submitBtn.style.display = '';

    // Focus input
    setTimeout(function () { vocabInput.focus(); }, 100);
  }

  /** Check answer */
  function checkAnswer() {
    if (answered) return;

    var input = vocabInput.value.trim().toLowerCase();
    if (!input) {
      vocabInput.classList.add('input-shake');
      setTimeout(function () { vocabInput.classList.remove('input-shake'); }, 400);
      return;
    }

    var word = quizWords[currentIndex];
    // Accept original word and all variants
    var acceptedAnswers = [word.word.toLowerCase()];
    if (word.variants && word.variants.length) {
      word.variants.forEach(function (v) {
        acceptedAnswers.push(v.toLowerCase());
      });
    }

    answered = true;
    var isCorrect = acceptedAnswers.indexOf(input) !== -1;

    if (isCorrect) {
      correctCount++;
      vocabInput.classList.add('input-correct');
      vocabFeedback.textContent = '✓ 回答正确！';
      vocabFeedback.className = 'vocab-feedback feedback-correct feedback-show';
      // Replace blank with the answer in sentence
      sentenceText.innerHTML = word.sentence.replace(/_____/g, '<span class="answer-highlight correct">' + word.word + '</span>');
    } else {
      wrongCount++;
      wrongList.push(word);
      vocabInput.classList.add('input-wrong');
      vocabFeedback.textContent = '✗ 正确答案是：' + word.word;
      vocabFeedback.className = 'vocab-feedback feedback-wrong feedback-show';
      sentenceText.innerHTML = word.sentence.replace(/_____/g, '<span class="answer-highlight wrong">' + word.word + '</span>');
    }

    vocabInput.disabled = true;
    submitBtn.style.display = 'none';
    nextBtn.style.display = '';
    updateAccuracy();
  }

  /** Update accuracy display */
  function updateAccuracy() {
    var total = correctCount + wrongCount;
    var pct = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    progressAccuracy.textContent = '正确率：' + pct + '%';
  }

  /** Go to next question or show summary */
  function nextQuestion() {
    currentIndex++;
    if (currentIndex >= quizWords.length) {
      showSummary();
    } else {
      // Animate card transition
      vocabCard.classList.add('card-exit');
      setTimeout(function () {
        showQuestion();
        vocabCard.classList.remove('card-exit');
        vocabCard.classList.add('card-enter');
        setTimeout(function () { vocabCard.classList.remove('card-enter'); }, 300);
      }, 200);
    }
  }

  /** Show hint based on hint level */
  function showHint() {
    if (answered) return;

    var word = quizWords[currentIndex];
    hintLevel++;

    if (hintLevel === 1) {
      // First hint: first letter + letter count
      hintText.textContent = '提示：首字母 "' + word.word[0] + '"，共 ' + word.word.length + ' 个字母';
    } else if (hintLevel === 2) {
      // Second hint: first two letters + last letter
      var w = word.word;
      var hint = w[0] + w[1];
      if (w.length > 2) {
        hint += ' ... ' + w[w.length - 1];
      }
      hintText.textContent = '提示：' + hint + '（共 ' + w.length + ' 个字母）';
    } else if (hintLevel >= 3) {
      // Third hint: show answer directly
      hintText.textContent = '答案：' + word.word;
      hintBtn.disabled = true;
    }

    hintText.classList.add('hint-show');
  }

  /** Show final summary */
  function showSummary() {
    vocabCard.style.display = 'none';
    vocabProgress.style.display = 'none';
    vocabSummary.style.display = '';
    vocabSummary.classList.add('summary-enter');

    var total = correctCount + wrongCount;
    var pct = total > 0 ? Math.round((correctCount / total) * 100) : 0;

    summaryTotal.textContent = total;
    summaryCorrect.textContent = correctCount;
    summaryWrong.textContent = wrongCount;
    summaryAccuracy.textContent = pct + '%';

    // Show wrong words
    if (wrongList.length > 0) {
      summaryWrongList.style.display = '';
      wrongWords.innerHTML = '';
      wrongList.forEach(function (w) {
        var li = document.createElement('li');
        li.className = 'wrong-word-item';
        li.innerHTML = '<strong>' + w.word + '</strong> <span class="wrong-word-meaning">' + w.meaning + '</span>';
        wrongWords.appendChild(li);
      });
    } else {
      summaryWrongList.style.display = 'none';
    }

    // Update progress bar to 100%
    progressBarFill.style.width = '100%';
  }

  /** Reset quiz to initial state */
  function resetQuiz() {
    vocabCard.style.display = 'none';
    vocabProgress.style.display = 'none';
    vocabSummary.style.display = 'none';
    vocabEmpty.style.display = '';
    restartBtn.style.display = 'none';
    startBtn.style.display = '';
    hintBtn.disabled = false;
    vocabSummary.classList.remove('summary-enter');
  }

  // ========== Event Handlers ==========

  startBtn.addEventListener('click', function () {
    loadWords(function () {
      if (!prepareQuiz()) return;

      // Show quiz UI
      vocabEmpty.style.display = 'none';
      vocabSummary.style.display = 'none';
      vocabCard.style.display = '';
      vocabProgress.style.display = '';
      startBtn.style.display = 'none';
      restartBtn.style.display = '';
      hintBtn.disabled = false;

      showQuestion();
    });
  });

  restartBtn.addEventListener('click', function () {
    resetQuiz();
  });

  retryBtn.addEventListener('click', function () {
    resetQuiz();
    // Auto-start again
    startBtn.click();
  });

  submitBtn.addEventListener('click', checkAnswer);

  vocabInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      if (answered) {
        nextQuestion();
      } else {
        checkAnswer();
      }
    }
  });

  nextBtn.addEventListener('click', nextQuestion);

  hintBtn.addEventListener('click', showHint);

  // ========== Keyboard Shortcut ==========
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeSidebar();
    }
  });

  // ========== Handle Resize ==========
  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (window.innerWidth > 768) {
        closeSidebar();
      }
    }, 100);
  });

})();
