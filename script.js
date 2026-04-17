/**
 * Nordic Cafe — 极简主义学习空间
 * Interactive behaviors
 */
(function () {
  'use strict';

  // ========== DOM Elements ==========
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');
  const hamburger = document.getElementById('hamburgerBtn');
  const vocabToggle = document.getElementById('vocabToggle');
  const vocabDropdown = document.getElementById('vocabDropdown');
  const navItems = document.querySelectorAll('.nav-item[data-page]');
  const navSubItems = document.querySelectorAll('.nav-sub-item[data-page]');

  // ========== Sidebar Toggle ==========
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
      if (sidebar.classList.contains('open')) {
        closeSidebar();
      } else {
        openSidebar();
      }
    } else {
      if (sidebar.classList.contains('collapsed')) {
        openSidebar();
      } else {
        closeSidebar();
      }
    }
  });

  overlay.addEventListener('click', closeSidebar);

  // ========== Vocab Dropdown Toggle ==========
  vocabToggle.addEventListener('click', function (e) {
    e.preventDefault();
    this.classList.toggle('open');
    vocabDropdown.classList.toggle('open');
  });

  // ========== Nav Item Active State ==========
  function setActiveNav(clickedEl) {
    // Remove active from all
    navItems.forEach(function (item) {
      item.classList.remove('active');
    });
    navSubItems.forEach(function (item) {
      item.classList.remove('active');
    });

    // Add active to clicked
    clickedEl.classList.add('active');
  }

  navItems.forEach(function (item) {
    item.addEventListener('click', function (e) {
      e.preventDefault();
      // Don't activate the dropdown toggle itself
      if (this.id === 'vocabToggle') return;
      setActiveNav(this);

      // Close mobile sidebar
      if (window.innerWidth <= 768) {
        closeSidebar();
      }
    });
  });

  navSubItems.forEach(function (item) {
    item.addEventListener('click', function (e) {
      e.preventDefault();
      setActiveNav(this);

      // Close mobile sidebar
      if (window.innerWidth <= 768) {
        closeSidebar();
      }
    });
  });

  // ========== Card Click Feedback ==========
  const cards = document.querySelectorAll('.card');
  cards.forEach(function (card, index) {
    card.addEventListener('click', function () {
      // Brief scale pulse
      this.style.transform = 'translateY(-4px) scale(0.97)';
      var self = this;
      setTimeout(function () {
        self.style.transform = '';
      }, 150);
    });
  });

  // ========== Search Box ==========
  var searchInput = document.querySelector('.search-input');
  searchInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') {
      var query = this.value.trim();
      if (query) {
        // Visual feedback
        this.style.background = 'rgba(107,143,113,0.05)';
        var self = this;
        setTimeout(function () {
          self.style.background = '';
        }, 300);
      }
    }
  });

  // ========== Handle Escape Key ==========
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeSidebar();
      searchInput.blur();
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
