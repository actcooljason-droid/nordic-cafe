/**
 * Nordic Cafe — 生词管理
 * CRUD, import/export for vocabulary words
 */
(function () {
  'use strict';

  // ========== Constants ==========
  var STORAGE_KEY = 'nordic_cafe_words';
  var DATA_URL = 'data/words.json';

  // ========== DOM Elements ==========
  var sidebar = document.getElementById('sidebar');
  var overlay = document.getElementById('sidebarOverlay');
  var hamburger = document.getElementById('hamburgerBtn');
  var vocabToggle = document.getElementById('vocabToggle');
  var vocabDropdown = document.getElementById('vocabDropdown');
  var searchInput = document.getElementById('searchInput');
  var gradeFilter = document.getElementById('manageGradeFilter');
  var wordCount = document.getElementById('wordCount');
  var wordTableBody = document.getElementById('wordTableBody');
  var wordTableWrapper = document.getElementById('wordTableWrapper');
  var manageEmpty = document.getElementById('manageEmpty');

  // Toolbar buttons
  var addWordBtn = document.getElementById('addWordBtn');
  var importBtn = document.getElementById('importBtn');
  var exportBtn = document.getElementById('exportBtn');

  // Word Modal
  var wordModal = document.getElementById('wordModal');
  var modalTitle = document.getElementById('modalTitle');
  var modalClose = document.getElementById('modalClose');
  var wordForm = document.getElementById('wordForm');
  var formCancel = document.getElementById('formCancel');
  var formWord = document.getElementById('formWord');
  var formMeaning = document.getElementById('formMeaning');
  var formSentence = document.getElementById('formSentence');
  var formHint = document.getElementById('formHint');
  var formVariants = document.getElementById('formVariants');
  var formGrade = document.getElementById('formGrade');
  var formDifficulty = document.getElementById('formDifficulty');

  // Import Modal
  var importModal = document.getElementById('importModal');
  var importModalClose = document.getElementById('importModalClose');
  var dropZone = document.getElementById('dropZone');
  var importFile = document.getElementById('importFile');
  var importPreview = document.getElementById('importPreview');
  var previewCount = document.getElementById('previewCount');
  var previewBody = document.getElementById('previewBody');
  var previewCancel = document.getElementById('previewCancel');
  var previewConfirm = document.getElementById('previewConfirm');

  // Delete Modal
  var deleteModal = document.getElementById('deleteModal');
  var deleteModalClose = document.getElementById('deleteModalClose');
  var deleteWordName = document.getElementById('deleteWordName');
  var deleteCancel = document.getElementById('deleteCancel');
  var deleteConfirm = document.getElementById('deleteConfirm');

  // ========== State ==========
  var allWords = [];
  var editingId = null; // null = add mode, number = edit mode
  var deletingId = null;
  var pendingImport = []; // data waiting to be confirmed for import

  // ========== Sidebar Logic ==========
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

  vocabToggle.addEventListener('click', function (e) {
    e.preventDefault();
    this.classList.toggle('open');
    vocabDropdown.classList.toggle('open');
  });

  // ========== Data Loading ==========
  function loadWords(callback) {
    var stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        allWords = JSON.parse(stored);
        if (allWords && allWords.length > 0) {
          callback();
          return;
        }
      } catch (e) { /* fall through */ }
    }

    // Fetch from JSON
    var xhr = new XMLHttpRequest();
    xhr.open('GET', DATA_URL, true);
    xhr.onload = function () {
      if (xhr.status === 200) {
        try {
          allWords = JSON.parse(xhr.responseText);
          saveWords();
          callback();
        } catch (e) {
          allWords = [];
          callback();
        }
      } else {
        allWords = [];
        callback();
      }
    };
    xhr.onerror = function () {
      allWords = [];
      callback();
    };
    xhr.send();
  }

  function saveWords() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(allWords));
  }

  function getNextId() {
    if (allWords.length === 0) return 1;
    var maxId = 0;
    allWords.forEach(function (w) {
      if (w.id > maxId) maxId = w.id;
    });
    return maxId + 1;
  }

  // ========== Table Rendering ==========
  function getFilteredWords() {
    var grade = gradeFilter.value;
    var search = (searchInput.value || '').trim().toLowerCase();

    return allWords.filter(function (w) {
      var gradeMatch = grade === 'all' || w.grade === grade;
      var searchMatch = !search ||
        w.word.toLowerCase().indexOf(search) !== -1 ||
        w.meaning.toLowerCase().indexOf(search) !== -1;
      return gradeMatch && searchMatch;
    });
  }

  function renderTable() {
    var filtered = getFilteredWords();
    wordCount.textContent = '共 ' + filtered.length + ' 个生词';

    if (filtered.length === 0) {
      wordTableWrapper.style.display = 'none';
      manageEmpty.style.display = '';
      return;
    }

    wordTableWrapper.style.display = '';
    manageEmpty.style.display = 'none';

    wordTableBody.innerHTML = '';
    filtered.forEach(function (w) {
      var tr = document.createElement('tr');
      // Truncate sentence for display
      var shortSentence = w.sentence.length > 40 ? w.sentence.substring(0, 40) + '...' : w.sentence;

      tr.innerHTML =
        '<td class="td-id">' + w.id + '</td>' +
        '<td class="td-word"><strong>' + escapeHtml(w.word) + '</strong></td>' +
        '<td class="td-meaning">' + escapeHtml(w.meaning) + '</td>' +
        '<td class="td-sentence">' + escapeHtml(shortSentence) + '</td>' +
        '<td class="td-grade"><span class="grade-badge">' + escapeHtml(w.grade) + '</span></td>' +
        '<td class="td-difficulty"><span class="difficulty-badge difficulty-' + w.difficulty + '">' + w.difficulty + '</span></td>' +
        '<td class="td-actions">' +
          '<button class="btn-action btn-edit" data-id="' + w.id + '" title="编辑">' +
            '<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M10 1.5l2.5 2.5M1.5 12.5l.83-3.33L9.67 1.83a1 1 0 011.41 0l1.09 1.09a1 1 0 010 1.41L4.83 11.67 1.5 12.5z" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          '</button>' +
          '<button class="btn-action btn-del" data-id="' + w.id + '" title="删除">' +
            '<svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M2 4h10M5 4V2.5a.5.5 0 01.5-.5h3a.5.5 0 01.5.5V4M3.5 4v7.5a1 1 0 001 1h5a1 1 0 001-1V4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          '</button>' +
        '</td>';

      wordTableBody.appendChild(tr);
    });

    // Attach edit/delete handlers
    wordTableBody.querySelectorAll('.btn-edit').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = parseInt(this.getAttribute('data-id'), 10);
        openEditModal(id);
      });
    });

    wordTableBody.querySelectorAll('.btn-del').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = parseInt(this.getAttribute('data-id'), 10);
        openDeleteModal(id);
      });
    });
  }

  function escapeHtml(str) {
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ========== Modal Helpers ==========
  function openModal(modal) {
    modal.style.display = '';
    setTimeout(function () { modal.classList.add('modal-visible'); }, 10);
  }

  function closeModal(modal) {
    modal.classList.remove('modal-visible');
    setTimeout(function () { modal.style.display = 'none'; }, 250);
  }

  // ========== Add / Edit Word ==========
  function openAddModal() {
    editingId = null;
    modalTitle.textContent = '添加生词';
    wordForm.reset();
    openModal(wordModal);
    setTimeout(function () { formWord.focus(); }, 200);
  }

  function openEditModal(id) {
    var word = allWords.find(function (w) { return w.id === id; });
    if (!word) return;

    editingId = id;
    modalTitle.textContent = '编辑生词';
    formWord.value = word.word;
    formMeaning.value = word.meaning;
    formSentence.value = word.sentence;
    formHint.value = word.hint || '';
    formVariants.value = (word.variants || []).join(', ');
    formGrade.value = word.grade;
    formDifficulty.value = word.difficulty;
    openModal(wordModal);
  }

  function handleWordFormSubmit(e) {
    e.preventDefault();

    var variants = formVariants.value.trim();
    var variantsArr = variants ? variants.split(',').map(function (v) { return v.trim(); }).filter(Boolean) : [];

    var data = {
      word: formWord.value.trim(),
      meaning: formMeaning.value.trim(),
      sentence: formSentence.value.trim(),
      hint: formHint.value.trim(),
      variants: variantsArr,
      grade: formGrade.value,
      difficulty: parseInt(formDifficulty.value, 10)
    };

    if (editingId !== null) {
      // Update existing
      var idx = allWords.findIndex(function (w) { return w.id === editingId; });
      if (idx !== -1) {
        data.id = editingId;
        allWords[idx] = data;
      }
    } else {
      // Add new
      data.id = getNextId();
      allWords.push(data);
    }

    saveWords();
    renderTable();
    closeModal(wordModal);
  }

  // ========== Delete Word ==========
  function openDeleteModal(id) {
    var word = allWords.find(function (w) { return w.id === id; });
    if (!word) return;

    deletingId = id;
    deleteWordName.textContent = word.word;
    openModal(deleteModal);
  }

  function confirmDelete() {
    if (deletingId === null) return;
    allWords = allWords.filter(function (w) { return w.id !== deletingId; });
    saveWords();
    renderTable();
    closeModal(deleteModal);
    deletingId = null;
  }

  // ========== Import ==========
  function openImportModal() {
    pendingImport = [];
    importPreview.style.display = 'none';
    dropZone.style.display = '';
    openModal(importModal);
  }

  function handleFile(file) {
    if (!file) return;

    var reader = new FileReader();
    reader.onload = function (e) {
      var text = e.target.result;
      var data = [];

      if (file.name.endsWith('.json')) {
        try {
          data = JSON.parse(text);
          if (!Array.isArray(data)) data = [data];
        } catch (err) {
          alert('JSON 文件解析失败：' + err.message);
          return;
        }
      } else if (file.name.endsWith('.csv')) {
        data = parseCSV(text);
      } else {
        alert('不支持的文件格式，请上传 .json 或 .csv 文件');
        return;
      }

      if (data.length === 0) {
        alert('文件中没有有效数据');
        return;
      }

      pendingImport = data;
      showImportPreview(data);
    };
    reader.readAsText(file);
  }

  /** Parse CSV text to word objects */
  function parseCSV(text) {
    var lines = text.split('\n').map(function (l) { return l.trim(); }).filter(Boolean);
    if (lines.length < 2) return [];

    var headers = lines[0].split(',').map(function (h) { return h.trim().toLowerCase(); });
    var result = [];

    for (var i = 1; i < lines.length; i++) {
      var values = parseCSVLine(lines[i]);
      if (values.length < 2) continue;

      var obj = {};
      headers.forEach(function (h, idx) {
        obj[h] = values[idx] || '';
      });

      // Map to our format
      result.push({
        word: obj.word || '',
        meaning: obj.meaning || '',
        sentence: obj.sentence || '',
        hint: obj.hint || '',
        variants: (obj.variants || '').split('|').map(function (v) { return v.trim(); }).filter(Boolean),
        grade: obj.grade || '七年级上册',
        difficulty: parseInt(obj.difficulty, 10) || 1
      });
    }

    return result.filter(function (w) { return w.word && w.meaning; });
  }

  /** Parse a single CSV line handling quoted values */
  function parseCSVLine(line) {
    var result = [];
    var current = '';
    var inQuotes = false;

    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  }

  function showImportPreview(data) {
    dropZone.style.display = 'none';
    importPreview.style.display = '';
    previewCount.textContent = '（' + data.length + ' 条）';

    previewBody.innerHTML = '';
    data.forEach(function (w) {
      var tr = document.createElement('tr');
      tr.innerHTML =
        '<td>' + escapeHtml(w.word || '') + '</td>' +
        '<td>' + escapeHtml(w.meaning || '') + '</td>' +
        '<td>' + escapeHtml(w.grade || '') + '</td>' +
        '<td>' + (w.difficulty || 1) + '</td>';
      previewBody.appendChild(tr);
    });
  }

  function confirmImport() {
    if (pendingImport.length === 0) return;

    var nextId = getNextId();
    pendingImport.forEach(function (w) {
      w.id = nextId++;
      allWords.push(w);
    });

    saveWords();
    renderTable();
    closeModal(importModal);
    pendingImport = [];
  }

  // ========== Export ==========
  function exportJSON() {
    var filtered = getFilteredWords();
    var json = JSON.stringify(filtered, null, 2);
    var blob = new Blob([json], { type: 'application/json' });
    var url = URL.createObjectURL(blob);

    var a = document.createElement('a');
    a.href = url;
    a.download = 'words_export.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  // ========== Event Handlers ==========

  // Toolbar
  addWordBtn.addEventListener('click', openAddModal);
  importBtn.addEventListener('click', openImportModal);
  exportBtn.addEventListener('click', exportJSON);

  // Filter & Search
  gradeFilter.addEventListener('change', renderTable);
  searchInput.addEventListener('input', renderTable);

  // Word form
  wordForm.addEventListener('submit', handleWordFormSubmit);
  modalClose.addEventListener('click', function () { closeModal(wordModal); });
  formCancel.addEventListener('click', function () { closeModal(wordModal); });

  // Import modal
  importModalClose.addEventListener('click', function () { closeModal(importModal); });
  previewCancel.addEventListener('click', function () { closeModal(importModal); });
  previewConfirm.addEventListener('click', confirmImport);

  // Drop zone
  dropZone.addEventListener('click', function () { importFile.click(); });
  importFile.addEventListener('change', function () {
    if (this.files.length > 0) handleFile(this.files[0]);
  });

  dropZone.addEventListener('dragover', function (e) {
    e.preventDefault();
    this.classList.add('drop-zone-active');
  });
  dropZone.addEventListener('dragleave', function () {
    this.classList.remove('drop-zone-active');
  });
  dropZone.addEventListener('drop', function (e) {
    e.preventDefault();
    this.classList.remove('drop-zone-active');
    if (e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
    }
  });

  // Delete modal
  deleteModalClose.addEventListener('click', function () { closeModal(deleteModal); });
  deleteCancel.addEventListener('click', function () { closeModal(deleteModal); });
  deleteConfirm.addEventListener('click', confirmDelete);

  // Keyboard
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeSidebar();
      closeModal(wordModal);
      closeModal(importModal);
      closeModal(deleteModal);
    }
  });

  // Resize
  var resizeTimer;
  window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (window.innerWidth > 768) closeSidebar();
    }, 100);
  });

  // ========== Init ==========
  loadWords(function () {
    renderTable();
  });

})();
