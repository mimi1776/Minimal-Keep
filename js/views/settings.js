/**
 * Storage & Item Management System - Settings View Component
 * Manages category nodes hierarchy, global notifications, CSV/JSON backups, and database resets.
 */

(function() {
  window.App = window.App || {};
  window.App.Views = window.App.Views || {};

  const Settings = {
    render() {
      const container = document.getElementById('view-settings');
      if (!container) return;

      const items = window.AppState.getItems();
      const categories = window.AppState.getCategories();
      const settings = window.AppState.getSettings();

      // Clear container
      container.innerHTML = '';

      // Get unique tags list across all items
      const uniqueTags = this.getUniqueTags(items);

      // Construct layout
      container.innerHTML = `
        <div class="grid-2col">
          <!-- Left: Category Tree Manager -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">
                <i data-lucide="folder-tree"></i>
                <span>收納分類層級管理</span>
              </h3>
              <button id="settings-add-cat-btn" class="btn btn-primary btn-sm btn-icon-text">
                <i data-lucide="plus"></i>
                <span>新增分類</span>
              </button>
            </div>
            
            <div class="settings-list" id="settings-category-tree-container">
              ${this.renderCategoryManagerTreeHTML(categories)}
            </div>
          </div>

          <!-- Right: Tags, Alerts & Backups -->
          <div class="settings-right-col" style="display: flex; flex-direction: column; gap: 32px;">
            
            <!-- Tags Manager -->
            <div class="card">
              <div class="card-header">
                <h3 class="card-title">
                  <i data-lucide="tags"></i>
                  <span>全站標籤管理</span>
                </h3>
              </div>
              <div class="form-group" style="margin-bottom: 0;">
                <label class="form-label" style="margin-bottom: 12px;">現有標籤 (${uniqueTags.length} 個)，點選「x」可將該標籤從所有物品中移除：</label>
                <div class="tags-input-container" style="border: none; padding: 0; min-height: auto; gap: 8px;">
                  ${uniqueTags.map(tag => `
                    <span class="tag-badge">
                      <span>${tag}</span>
                      <span class="remove-tag-globally" data-tag="${tag}" style="cursor: pointer; display: flex; align-items: center; opacity: 0.6;">
                        <i data-lucide="x" style="width: 12px; height: 12px;"></i>
                      </span>
                    </span>
                  `).join('') || '<span style="color: var(--text-muted); font-size: 0.85rem;">目前無任何標籤。</span>'}
                </div>
              </div>
            </div>

            <!-- Notifications Config -->
            <div class="card">
              <div class="card-header">
                <h3 class="card-title">
                  <i data-lucide="sliders"></i>
                  <span>系統提醒通知設定</span>
                </h3>
              </div>
              <div class="settings-list" style="border: none; padding: 0;">
                <div class="settings-list-item" style="border: none; padding: 12px 0;">
                  <div class="settings-list-item-left">
                    <div>
                      <span class="settings-list-item-name">庫存警示功能</span>
                      <span class="settings-list-item-meta" style="display: block;">當庫存偏低或為零時，於首頁顯示警示與智慧叮嚀。</span>
                    </div>
                  </div>
                  <label class="switch">
                    <input type="checkbox" id="setting-toggle-stock" ${settings.stockAlertEnabled ? 'checked' : ''}>
                    <span class="switch-slider"></span>
                  </label>
                </div>

                <div class="settings-list-item" style="border: none; padding: 12px 0; border-top: 1px solid var(--border-color);">
                  <div class="settings-list-item-left">
                    <div>
                      <span class="settings-list-item-name">效期警示功能</span>
                      <span class="settings-list-item-meta" style="display: block;">當食品或物品即期（剩餘 7 天內）或已過期時顯示警示。</span>
                    </div>
                  </div>
                  <label class="switch">
                    <input type="checkbox" id="setting-toggle-expiry" ${settings.expiryAlertEnabled ? 'checked' : ''}>
                    <span class="switch-slider"></span>
                  </label>
                </div>
              </div>
            </div>

            <!-- Data Backup Import & Export -->
            <div class="card">
              <div class="card-header">
                <h3 class="card-title">
                  <i data-lucide="database"></i>
                  <span>資料備份與攜帶性</span>
                </h3>
              </div>
              
              <div class="form-group">
                <label class="form-label">資料批次匯入 (支援 CSV 檔案)</label>
                <div class="csv-import-dropzone" id="csv-dropzone">
                  <i data-lucide="upload-cloud"></i>
                  <p>拖曳 CSV 檔案至此，或<strong>點擊瀏覽電腦檔案</strong>進行上傳</p>
                  <input type="file" id="csv-file-input" accept=".csv" class="hidden">
                </div>
                <div class="csv-fields-guide">
                  <strong>CSV 欄位名稱對齊指南：</strong><br>
                  首列欄位名稱必須包含：<code>名稱</code> (必填)。<br>
                  選填欄位：<code>物品簡介</code>, <code>分類名稱</code>, <code>標籤</code> (以半形逗號分隔), <code>金額</code>, <code>庫存數量</code>, <code>生產日期</code>, <code>有效日期</code>, <code>到期提醒</code> (填是/否), <code>庫存提醒</code> (填是/否), <code>低庫存警戒值</code>, <code>條碼</code>。
                </div>
              </div>

              <div class="form-group" style="margin-bottom: 0;">
                <label class="form-label">資料備份與還原備份</label>
                <div class="settings-button-row">
                  <button id="backup-csv-btn" class="btn btn-secondary btn-icon-text">
                    <i data-lucide="download"></i>
                    <span>匯出 CSV 檔案</span>
                  </button>
                  <button id="backup-json-btn" class="btn btn-secondary btn-icon-text">
                    <i data-lucide="file-json"></i>
                    <span>匯出 JSON 備份檔</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- Danger Zone -->
            <div class="card" style="border-color: var(--danger-red-bg);">
              <div class="card-header" style="border-bottom: 1px solid var(--danger-red-bg);">
                <h3 class="card-title" style="color: var(--danger-red);">
                  <i data-lucide="alert-triangle"></i>
                  <span>危險操作區域</span>
                </h3>
              </div>
              <div class="settings-button-row">
                <button id="reset-db-btn" class="btn btn-secondary btn-sm" style="border-color: var(--warning-orange); color: var(--warning-orange);">
                  還原至系統預設資料
                </button>
                <button id="clear-db-btn" class="btn btn-danger btn-sm">
                  永久清空所有收納資料
                </button>
              </div>
            </div>

          </div>
        </div>
      `;

      // Bind actions
      this.bindEvents(categories, uniqueTags);
      lucide.createIcons();
    },

    // Formulate a structured list representing category hierarchy depth
    renderCategoryManagerTreeHTML(categories, parentId = null, depth = 0) {
      const children = categories.filter(c => c.parentId === parentId);
      if (children.length === 0) return '';

      return children.map(cat => {
        return `
          <div class="settings-list-item depth-${depth}">
            <div class="settings-list-item-left">
              <span class="category-badge-circle" style="background-color: ${cat.color}; width: 24px; height: 24px; border-radius: 50%;">
                <i data-lucide="${cat.icon || 'box'}" style="width: 12px; height: 12px;"></i>
              </span>
              <div>
                <span class="settings-list-item-name">${cat.name}</span>
                ${cat.parentId ? `<span class="settings-list-item-meta"> · 子分類</span>` : '<span class="settings-list-item-meta"> · 主分類</span>'}
              </div>
            </div>
            <div class="settings-list-item-actions">
              <button class="btn btn-secondary btn-sm edit-cat-trigger" data-id="${cat.id}" style="padding: 4px 8px;">
                <i data-lucide="edit-2" style="width: 14px; height: 14px;"></i>
              </button>
              <!-- Disable deleting cat-daily basic root category for database stability -->
              ${cat.id !== 'cat-daily' ? `
                <button class="btn btn-secondary btn-sm delete-cat-trigger" data-id="${cat.id}" style="padding: 4px 8px; color: var(--danger-red);">
                  <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
                </button>
              ` : ''}
            </div>
          </div>
          ${this.renderCategoryManagerTreeHTML(categories, cat.id, depth + 1)}
        `;
      }).join('');
    },

    // Collect all unique tags
    getUniqueTags(items) {
      const tags = new Set();
      items.forEach(item => {
        item.tags.forEach(t => tags.add(t));
      });
      return Array.from(tags).sort();
    },

    // Launch Category Form modal
    openCategoryModal(id = null) {
      const categories = window.AppState.getCategories();
      const parentSelect = document.getElementById('category-parent');
      
      // Clear options
      parentSelect.innerHTML = '<option value="">(無 - 建立為主分類)</option>';
      
      // Populate parents selector list excluding current editing category (no loop recursion allowed)
      categories.forEach(cat => {
        if (id && cat.id === id) return; // exclude self
        
        const opt = document.createElement('option');
        opt.value = cat.id;
        opt.textContent = cat.name;
        parentSelect.appendChild(opt);
      });

      const form = document.getElementById('category-form');
      const titleEl = document.getElementById('category-modal-title');

      if (id) {
        // Edit Mode
        const cat = window.AppState.getCategoryById(id);
        if (!cat) return;

        titleEl.textContent = '編輯收納分類';
        document.getElementById('category-id').value = cat.id;
        document.getElementById('category-name').value = cat.name;
        parentSelect.value = cat.parentId || '';
        document.getElementById('category-icon').value = cat.icon || 'box';
        
        // Match color swatch checks
        const checkColor = document.querySelector(`input[name="category-color-swatch"][value="${cat.color}"]`);
        if (checkColor) checkColor.checked = true;

      } else {
        // Create Mode
        titleEl.textContent = '新增收納分類';
        form.reset();
        document.getElementById('category-id').value = '';
        const defaultColorCheck = document.querySelector('input[name="category-color-swatch"]');
        if (defaultColorCheck) defaultColorCheck.checked = true;
      }

      window.openModal('category-modal');
    },

    // Execute category save
    saveCategoryForm(e) {
      e.preventDefault();
      
      const id = document.getElementById('category-id').value;
      const name = document.getElementById('category-name').value.trim();
      const parentId = document.getElementById('category-parent').value;
      const icon = document.getElementById('category-icon').value;
      const color = document.querySelector('input[name="category-color-swatch"]:checked').value;

      if (!name) {
        window.showToast('分類名稱為必填項目', 'warning');
        return;
      }

      if (id) {
        window.AppState.updateCategory(id, name, parentId, icon, color);
        window.showToast(`成功更新分類：「${name}」`, 'success');
      } else {
        window.AppState.addCategory(name, parentId, icon, color);
        window.showToast(`成功新增分類：「${name}」`, 'success');
      }

      window.closeModal('category-modal');
    },

    // Handle CSV uploads
    handleCSVImportFile(file) {
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target.result;
        try {
          const importCount = window.AppState.importFromCSV(text);
          window.showToast(`資料匯入成功！共新增 ${importCount} 筆物品至資料庫。`, 'success');
        } catch (err) {
          window.showToast(`匯入失敗，CSV 格式解析錯誤：${err.message}`, 'danger');
        }
      };
      reader.readAsText(file);
    },

    // File download trigger blobs
    downloadBlob(content, filename, contentType) {
      const blob = new Blob([content], { type: contentType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    },

    // Bind event listeners
    bindEvents(categories, uniqueTags) {
      // 1. Add Category Button
      const addCatBtn = document.getElementById('settings-add-cat-btn');
      if (addCatBtn) {
        addCatBtn.addEventListener('click', () => this.openCategoryModal());
      }

      // Edit Category Button
      document.querySelectorAll('.edit-cat-trigger').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-id');
          this.openCategoryModal(id);
        });
      });

      // Delete Category Button
      document.querySelectorAll('.delete-cat-trigger').forEach(btn => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-id');
          const cat = window.AppState.getCategoryById(id);
          if (cat && confirm(`確定要永久刪除分類「${cat.name}」嗎？\n注意：該分類底下的所有子分類也將被一併刪除！\n(分類內的所有收納物品將會被自動歸類至「日用品」分組，不會被刪除)`)) {
            window.AppState.deleteCategory(id);
            window.showToast(`分類「${cat.name}」已被移除。`, 'success');
          }
        });
      });

      // Modal Category Form submit hooks
      const catForm = document.getElementById('category-form');
      if (catForm) {
        catForm.onsubmit = this.saveCategoryForm.bind(this);
      }

      // 2. Global Tags Removal
      document.querySelectorAll('.remove-tag-globally').forEach(btn => {
        btn.addEventListener('click', () => {
          const tag = btn.getAttribute('data-tag');
          if (confirm(`確定要將標籤「${tag}」從全站所有物品中移除嗎？`)) {
            // Find all items containing tag and remove it
            const items = window.AppState.getItems();
            let count = 0;
            items.forEach(item => {
              if (item.tags.includes(tag)) {
                window.AppState.updateItem(item.id, {
                  ...item,
                  tags: item.tags.filter(t => t !== tag)
                });
                count++;
              }
            });
            window.showToast(`已從 ${count} 筆物品中移除「${tag}」標籤。`, 'success');
          }
        });
      });

      // 3. Settings switches binding
      const toggleStock = document.getElementById('setting-toggle-stock');
      if (toggleStock) {
        toggleStock.addEventListener('change', (e) => {
          window.AppState.updateSettings({ stockAlertEnabled: e.target.checked });
          window.showToast(e.target.checked ? '已開啟庫存偏低警示提醒。' : '已關閉庫存偏低警示。', 'success');
        });
      }

      const toggleExpiry = document.getElementById('setting-toggle-expiry');
      if (toggleExpiry) {
        toggleExpiry.addEventListener('change', (e) => {
          window.AppState.updateSettings({ expiryAlertEnabled: e.target.checked });
          window.showToast(e.target.checked ? '已開啟有效期限警示。' : '已關閉有效期限警示。', 'success');
        });
      }

      // 4. Data Backup Export
      const backupCsvBtn = document.getElementById('backup-csv-btn');
      if (backupCsvBtn) {
        backupCsvBtn.addEventListener('click', () => {
          const csvText = window.AppState.exportToCSV();
          this.downloadBlob(csvText, `收納資料備份_${new Date().toISOString().split('T')[0]}.csv`, 'text/csv;charset=utf-8;');
          window.showToast('成功導出 CSV 物品檔案。', 'success');
        });
      }

      const backupJsonBtn = document.getElementById('backup-json-btn');
      if (backupJsonBtn) {
        backupJsonBtn.addEventListener('click', () => {
          const jsonText = window.AppState.exportToJSON();
          this.downloadBlob(jsonText, `收納系統備份_${new Date().toISOString().split('T')[0]}.json`, 'application/json;charset=utf-8;');
          window.showToast('成功導出 JSON 系統備份檔。', 'success');
        });
      }

      // 5. CSV drag-drop import
      const dropzone = document.getElementById('csv-dropzone');
      const csvFileInput = document.getElementById('csv-file-input');

      if (dropzone && csvFileInput) {
        dropzone.addEventListener('click', () => csvFileInput.click());
        
        dropzone.addEventListener('dragover', (e) => {
          e.preventDefault();
          dropzone.style.borderColor = 'var(--text-primary)';
          dropzone.style.backgroundColor = 'var(--hover-bg)';
        });

        dropzone.addEventListener('dragleave', () => {
          dropzone.style.borderColor = 'var(--border-color)';
          dropzone.style.backgroundColor = 'var(--bg-secondary)';
        });

        dropzone.addEventListener('drop', (e) => {
          e.preventDefault();
          dropzone.style.borderColor = 'var(--border-color)';
          dropzone.style.backgroundColor = 'var(--bg-secondary)';
          
          const file = e.dataTransfer.files[0];
          if (file && file.name.endsWith('.csv')) {
            this.handleCSVImportFile(file);
          } else {
            window.showToast('不支援的檔案格式，請上傳 CSV 檔案。', 'warning');
          }
        });

        csvFileInput.addEventListener('change', (e) => {
          const file = e.target.files[0];
          this.handleCSVImportFile(file);
          csvFileInput.value = ''; // Clean selector
        });
      }

      // 6. DB Reset actions
      const resetDbBtn = document.getElementById('reset-db-btn');
      if (resetDbBtn) {
        resetDbBtn.addEventListener('click', () => {
          if (confirm('確定要還原至系統預設值嗎？\n這將會清除您目前的新增資料，並載入預設的收納物品。')) {
            window.AppState.resetDatabase();
            window.showToast('已還原為系統出廠預設資料。', 'success');
          }
        });
      }

      const clearDbBtn = document.getElementById('clear-db-btn');
      if (clearDbBtn) {
        clearDbBtn.addEventListener('click', () => {
          if (confirm('警告！確定要永久清空資料庫嗎？\n這將會永久刪除您所建立的所有物品、分類、圖鑑與交易流水帳，且無法復原！')) {
            window.AppState.clearDatabase();
            window.showToast('已永久清空資料庫。', 'danger');
          }
        });
      }
    }
  };

  window.App.Views.Settings = Settings;
})();
