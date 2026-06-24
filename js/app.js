/**
 * Storage & Item Management System - Core Controller & Router
 */

(function() {
  // Initialize Global App Namespace
  window.App = window.App || {};
  window.App.Views = window.App.Views || {};

  // Global Toast System
  window.showToast = function(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    // Choose icon based on type
    let iconName = 'check-circle';
    if (type === 'warning') iconName = 'alert-circle';
    if (type === 'danger') iconName = 'alert-triangle';

    toast.innerHTML = `
      <i data-lucide="${iconName}"></i>
      <span class="toast-message">${message}</span>
    `;

    container.appendChild(toast);
    lucide.createIcons({ attrs: { class: 'toast-icon' } });

    // Auto remove after animation finishes (3 seconds)
    setTimeout(() => {
      toast.style.animation = 'toastFadeOut 0.3s forwards';
      setTimeout(() => {
        toast.remove();
      }, 300);
    }, 2700);
  };

  // Generic Modal Handlers
  window.openModal = function(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.remove('hidden');
      document.body.style.overflow = 'hidden'; // Lock background scroll
    }
  };

  window.closeModal = function(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('hidden');
      document.body.style.overflow = ''; // Release scroll
    }
  };

  // Router Logic
  const routes = {
    'dashboard': { title: '首頁總覽', render: () => window.App.Views.Dashboard.render() },
    'inventory': { title: '庫存管理', render: () => window.App.Views.Inventory.render() },
    'analytics': { title: '統計記帳', render: () => window.App.Views.Analytics.render() },
    'collection': { title: '心愛圖鑑', render: () => window.App.Views.Collection.render() },
    'settings': { title: '系統設定', render: () => window.App.Views.Settings.render() }
  };

  function handleRoute() {
    let hash = window.location.hash.substring(1) || 'dashboard';
    
    // Fallback if view not implemented yet
    if (!routes[hash]) {
      hash = 'dashboard';
    }

    const routeInfo = routes[hash];

    // Toggle active classes on Sidebar Menu
    document.querySelectorAll('.menu-item').forEach(item => {
      if (item.getAttribute('data-tab') === hash) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    // Toggle active classes on Mobile Navigation
    document.querySelectorAll('.mobile-nav-item').forEach(item => {
      if (item.getAttribute('data-tab') === hash) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    // Toggle View Sections
    document.querySelectorAll('.view-section').forEach(section => {
      if (section.id === `view-${hash}`) {
        section.classList.add('active');
      } else {
        section.classList.remove('active');
      }
    });

    // Update Header Title
    const titleEl = document.getElementById('page-title');
    if (titleEl) titleEl.textContent = routeInfo.title;

    // Run view render logic
    if (typeof routeInfo.render === 'function') {
      routeInfo.render();
    }

    // Refresh icons
    lucide.createIcons();
  }

  // Theme Controller
  function applyTheme(theme) {
    const body = document.body;
    if (theme === 'light') {
      body.classList.remove('dark-mode');
      body.classList.add('light-mode');
    } else {
      body.classList.remove('light-mode');
      body.classList.add('dark-mode');
    }
  }

  function toggleTheme() {
    const currentSettings = window.AppState.getSettings();
    const newTheme = currentSettings.theme === 'light' ? 'dark' : 'light';
    window.AppState.updateSettings({ theme: newTheme });
    applyTheme(newTheme);
    window.showToast(`已切換至 ${newTheme === 'light' ? '極簡亮白' : '極簡暗黑'} 模式`, 'success');
  }

  // Barcode Scanner Simulation Handler
  let activeBarcodeTargetInput = null;

  function initBarcodeScannerMock() {
    const scanBtn = document.getElementById('mock-scan-btn');
    const scanModal = document.getElementById('barcode-modal');
    const confirmScanBtn = document.getElementById('confirm-scan-btn');
    const scanInput = document.getElementById('scan-input-value');

    if (scanBtn) {
      scanBtn.addEventListener('click', () => {
        activeBarcodeTargetInput = document.getElementById('item-barcode');
        scanInput.value = '';
        window.openModal('barcode-modal');
      });
    }

    // Click presets to fill scanning input
    document.querySelectorAll('.preset-badge').forEach(badge => {
      badge.addEventListener('click', () => {
        scanInput.value = badge.getAttribute('data-code');
      });
    });

    // Confirm Mock Scanner trigger
    if (confirmScanBtn) {
      confirmScanBtn.addEventListener('click', () => {
        const code = scanInput.value.trim();
        if (!code) {
          window.showToast('請輸入或選擇一個條碼值', 'warning');
          return;
        }

        // Show mock laser sweep animation
        const laser = document.querySelector('.scanner-laser');
        const hint = document.querySelector('.scanner-hint');
        if (laser) {
          hint.textContent = '掃描中，請稍候...';
          laser.style.animationDuration = '0.3s';
        }

        // Delay to mock scanning process (1.2s)
        setTimeout(() => {
          if (laser) {
            hint.textContent = '相機對焦中...';
            laser.style.animationDuration = '1.5s';
          }
          
          window.closeModal('barcode-modal');

          // Fill input
          if (activeBarcodeTargetInput) {
            activeBarcodeTargetInput.value = code;
          }

          // Check if barcode matches preset items
          const presetData = window.AppState.queryBarcode(code);
          if (presetData) {
            window.showToast('條碼對比成功！已自動填入物品欄位。', 'success');
            // Auto fill Item Modal fields
            document.getElementById('item-title').value = presetData.title;
            document.getElementById('item-category').value = presetData.categoryId;
            document.getElementById('item-price').value = presetData.price;
            document.getElementById('item-description').value = presetData.description;
            document.getElementById('item-stock').value = presetData.stock;
            document.getElementById('item-exp-date').value = presetData.expiryDate;
            document.getElementById('item-exp-alert').checked = presetData.expiryAlert;
            
            // Trigger Change events for tags input to redraw
            const tagsInput = document.getElementById('item-tags-input');
            if (tagsInput) {
              tagsInput.value = presetData.tags.join(', ');
              tagsInput.dispatchEvent(new Event('blur')); // Triggers tags packaging
            }
          } else {
            window.showToast('條碼無預設配對，已填入條碼欄，可手動登錄新物品。', 'warning');
          }
        }, 1200);
      });
    }
  }

  // DOM Loaded Init Lifecycle
  document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize State Manager
    window.AppState.init();

    // 2. Apply theme from settings
    const settings = window.AppState.getSettings();
    applyTheme(settings.theme);

    // 3. Router configuration
    window.addEventListener('hashchange', handleRoute);
    handleRoute();

    // 4. Global navigation and top header wires
    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', toggleTheme);
    }

    // Modal Close handlers (using Event Delegation to support dynamically re-created views)
    document.addEventListener('click', (e) => {
      // 1. Close button click (matches [data-close] or its children)
      const closeBtn = e.target.closest('[data-close]');
      if (closeBtn) {
        e.preventDefault();
        const modalId = closeBtn.getAttribute('data-close');
        window.closeModal(modalId);
        return;
      }

      // 2. Click backdrop/overlay to close
      if (e.target.classList.contains('modal-overlay')) {
        window.closeModal(e.target.id);
      }
    });

    // Quick Add Button wire
    const quickAddBtn = document.getElementById('quick-add-btn');
    if (quickAddBtn) {
      quickAddBtn.addEventListener('click', () => {
        // Switch to inventory view and open the item creator
        window.location.hash = '#inventory';
        setTimeout(() => {
          if (typeof window.App.openItemModal === 'function') {
            window.App.openItemModal();
          }
        }, 50);
      });
    }

    // Global Search events wiring
    const globalSearchInput = document.getElementById('global-search');
    const clearSearchBtn = document.getElementById('clear-search-btn');

    if (globalSearchInput) {
      globalSearchInput.addEventListener('input', (e) => {
        const query = e.target.value;
        if (query.length > 0) {
          clearSearchBtn.classList.remove('hidden');
        } else {
          clearSearchBtn.classList.add('hidden');
        }

        // If not in inventory tab, force redirect
        if (window.location.hash !== '#inventory') {
          window.location.hash = '#inventory';
        }

        // Fire global custom event for inventory view to consume
        window.dispatchEvent(new CustomEvent('globalSearchInput', { detail: query }));
      });
    }

    if (clearSearchBtn) {
      clearSearchBtn.addEventListener('click', () => {
        globalSearchInput.value = '';
        clearSearchBtn.classList.add('hidden');
        window.dispatchEvent(new CustomEvent('globalSearchInput', { detail: '' }));
        globalSearchInput.focus();
      });
    }

    // 5. Setup Mock Scanner
    initBarcodeScannerMock();

    // 6. Subscribe to AppState changes to trigger view re-renders
    window.AppState.subscribe(() => {
      const hash = window.location.hash.substring(1) || 'dashboard';
      if (routes[hash] && typeof routes[hash].render === 'function') {
        routes[hash].render();
      }
    });
  });

})();
