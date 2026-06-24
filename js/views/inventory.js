/**
 * Storage & Item Management System - Inventory View & CRUD Modal Controller
 */

(function() {
  window.App = window.App || {};
  window.App.Views = window.App.Views || {};

  // Internal component state
  let currentCategoryId = null; // null means 'All'
  let currentSort = 'created-desc'; // 'created-desc', 'created-asc', 'name', 'stock-desc', 'manual'
  let currentLayout = 'grid'; // 'grid' or 'list'
  let searchText = '';
  let selectedItemIds = []; // For batch actions
  let currentItemTags = []; // Tags array in active modal

  const Inventory = {
    render() {
      const container = document.getElementById('view-inventory');
      if (!container) return;

      const items = window.AppState.getItems();
      const categories = window.AppState.getCategories();

      // Clear selection list if items no longer exist
      selectedItemIds = selectedItemIds.filter(id => items.some(i => i.id === id));

      // Construct View layout skeleton
      container.innerHTML = `
        <div class="inventory-layout">
          <!-- Sidebar: Category Tree -->
          <aside class="card category-tree-card">
            <div class="category-tree-title">分類目錄</div>
            <div class="category-tree-list">
              <!-- All categories root -->
              <div class="category-node ${currentCategoryId === null ? 'active' : ''}" id="cat-node-all">
                <div class="category-node-header">
                  <div class="category-node-left">
                    <i data-lucide="folders" style="width: 14px; height: 14px;"></i>
                    <span>所有分類</span>
                  </div>
                  <span class="category-item-count">${items.length}</span>
                </div>
              </div>
              
              <!-- Populated Tree nodes -->
              <div id="category-tree-nodes-container">
                ${this.renderCategoryTreeHTML(categories, items)}
              </div>
            </div>
          </aside>

          <!-- Main Inventory Board -->
          <div class="inventory-main">
            <!-- Breadcrumbs + Layout Toolbar -->
            <div class="toolbar-panel">
              <div class="toolbar-left">
                <div class="breadcrumbs-container">
                  ${this.renderBreadcrumbsHTML(categories)}
                </div>
              </div>
              <div class="toolbar-right">
                <div class="toolbar-select-group">
                  <label for="sort-select">排序</label>
                  <select id="sort-select">
                    <option value="created-desc" ${currentSort === 'created-desc' ? 'selected' : ''}>建立時間 (新->舊)</option>
                    <option value="created-asc" ${currentSort === 'created-asc' ? 'selected' : ''}>建立時間 (舊->新)</option>
                    <option value="name" ${currentSort === 'name' ? 'selected' : ''}>物品名稱</option>
                    <option value="stock-desc" ${currentSort === 'stock-desc' ? 'selected' : ''}>庫存量 (多->少)</option>
                    <option value="manual" ${currentSort === 'manual' ? 'selected' : ''}>手動排序 (拖曳)</option>
                  </select>
                </div>
                
                <div class="layout-switcher-group">
                  <button class="btn-layout-toggle ${currentLayout === 'grid' ? 'active' : ''}" data-layout="grid" title="宮格模式">
                    <i data-lucide="layout-grid"></i>
                  </button>
                  <button class="btn-layout-toggle ${currentLayout === 'list' ? 'active' : ''}" data-layout="list" title="條列模式">
                    <i data-lucide="list"></i>
                  </button>
                </div>
              </div>
            </div>

            <!-- Batch Action Overlay Banner -->
            <div class="batch-toolbar-panel ${selectedItemIds.length > 0 ? '' : 'hidden'}">
              <div class="batch-left">
                <i data-lucide="check-square"></i>
                <span>已選取 <strong id="batch-count">${selectedItemIds.length}</strong> 個品項</span>
              </div>
              <div class="batch-right">
                <button id="batch-cancel-btn" class="btn btn-secondary btn-sm" style="color: black;">取消選取</button>
                <button id="batch-edit-btn" class="btn btn-primary btn-sm">批次管理</button>
              </div>
            </div>

            <!-- Items Container -->
            <div id="items-grid-list-container">
              ${this.renderItemsHTML(items, categories)}
            </div>
          </div>
        </div>
      `;

      // Setup drop-down categories selector inside the modals
      this.populateCategoryDropdowns(categories);

      // Bind events
      this.bindEvents();
      lucide.createIcons();
    },

    // Category tree builder (recursively calculates items inside)
    renderCategoryTreeHTML(categories, items, parentId = null, depth = 0) {
      // Find children of this category parent
      const children = categories.filter(c => c.parentId === parentId);
      if (children.length === 0) return '';

      // Count items recursively in a category node
      const getRecursiveItemCount = (catId) => {
        let count = items.filter(item => item.categoryId === catId).length;
        categories.forEach(c => {
          if (c.parentId === catId) {
            count += getRecursiveItemCount(c.id);
          }
        });
        return count;
      };

      return children.map(cat => {
        const itemQty = getRecursiveItemCount(cat.id);
        const hasChildren = categories.some(c => c.parentId === cat.id);
        const isExpanded = false; // Expanded dynamic state can be set in DOM

        return `
          <div class="category-node" data-cat-id="${cat.id}" style="margin-left: ${depth * 8}px;">
            <div class="category-node-header ${currentCategoryId === cat.id ? 'active' : ''}">
              <div class="category-node-left">
                ${hasChildren ? `
                  <i data-lucide="chevron-right" class="category-toggle-arrow"></i>
                ` : `
                  <span class="category-toggle-arrow-placeholder" style="width: 14px; display: inline-block;"></span>
                `}
                <span class="category-badge-circle" style="background-color: ${cat.color}; width: 8px; height: 8px; border-radius: 50%;"></span>
                <span>${cat.name}</span>
              </div>
              <span class="category-item-count">${itemQty}</span>
            </div>
            ${hasChildren ? `
              <div class="category-children">
                ${this.renderCategoryTreeHTML(categories, items, cat.id, depth + 1)}
              </div>
            ` : ''}
          </div>
        `;
      }).join('');
    },

    // Breadcrumbs navigator HTML
    renderBreadcrumbsHTML(categories) {
      let html = `<span class="breadcrumb-item breadcrumb-root">所有分類</span>`;
      
      if (currentCategoryId === null) {
        html += ` <span class="breadcrumb-separator">></span> <span class="breadcrumb-current">所有物品</span>`;
        return html;
      }

      // Trace parents path
      const path = [];
      let current = categories.find(c => c.id === currentCategoryId);
      while (current) {
        path.unshift(current);
        current = categories.find(c => c.id === current.parentId);
      }

      path.forEach(node => {
        html += ` <span class="breadcrumb-separator">></span> <span class="breadcrumb-item clickable-crumb" data-cat-id="${node.id}">${node.name}</span>`;
      });

      // Mark the last node as current active
      const activeCrumb = path[path.length - 1];
      html = html.replace(`class="breadcrumb-item clickable-crumb" data-cat-id="${activeCrumb.id}"`, 'class="breadcrumb-current"');

      return html;
    },

    // Filter, sort and build items Grid/List DOM
    renderItemsHTML(items, categories) {
      // 1. Filtering Category (recursively include child categories)
      let filtered = items;
      if (currentCategoryId !== null) {
        const getDescendantCategoryIds = (catId) => {
          let ids = [catId];
          categories.forEach(c => {
            if (c.parentId === catId) {
              ids = ids.concat(getDescendantCategoryIds(c.id));
            }
          });
          return ids;
        };

        const allowedCategoryIds = getDescendantCategoryIds(currentCategoryId);
        filtered = items.filter(item => allowedCategoryIds.includes(item.categoryId));
      }

      // 2. Global search text filter (name, description, tags, barcode)
      if (searchText.trim() !== '') {
        const query = searchText.toLowerCase().trim();
        filtered = filtered.filter(item => {
          return item.title.toLowerCase().includes(query) ||
                 item.description.toLowerCase().includes(query) ||
                 item.barcode.toLowerCase().includes(query) ||
                 item.tags.some(tag => tag.toLowerCase().includes(query));
        });
      }

      if (filtered.length === 0) {
        return `
          <div class="empty-state">
            <i data-lucide="package-search"></i>
            <h3>未找到任何收納物品</h3>
            <p>請嘗試調整您的篩選分類或搜尋字詞，或者新增全新物品至本收納庫。</p>
            <button id="empty-state-add-btn" class="btn btn-primary btn-sm">新增首個物品</button>
          </div>
        `;
      }

      // 3. Sorting
      if (currentSort === 'created-desc') {
        filtered.sort((a, b) => b.createdAt - a.createdAt);
      } else if (currentSort === 'created-asc') {
        filtered.sort((a, b) => a.createdAt - b.createdAt);
      } else if (currentSort === 'name') {
        filtered.sort((a, b) => a.title.localeCompare(b.title, 'zh-Hant'));
      } else if (currentSort === 'stock-desc') {
        filtered.sort((a, b) => b.stock - a.stock);
      } else if (currentSort === 'manual') {
        filtered.sort((a, b) => a.customOrder - b.customOrder);
      }

      // 4. Formatting output
      if (currentLayout === 'grid') {
        return `
          <div class="inventory-grid">
            ${filtered.map(item => this.buildGridItemCard(item, categories)).join('')}
          </div>
        `;
      } else {
        return `
          <div class="inventory-list-container">
            <div class="list-header">
              <div class="list-col-check">
                <input type="checkbox" id="list-select-all" ${filtered.every(item => selectedItemIds.includes(item.id)) ? 'checked' : ''}>
              </div>
              <div>圖片</div>
              <div>物品名稱 & 標籤</div>
              <div>金額</div>
              <div>庫存量</div>
              <div>有效期限</div>
              <div style="text-align: right; padding-right: 10px;">操作</div>
            </div>
            <div class="list-body">
              ${filtered.map(item => this.buildListItemRow(item, categories)).join('')}
            </div>
          </div>
        `;
      }
    },

    // Build single Card HTML for Grid Layout
    buildGridItemCard(item, categories) {
      const cat = categories.find(c => c.id === item.categoryId) || { name: '日用品', color: '#6b7280' };
      const isSelected = selectedItemIds.includes(item.id);
      
      // Compute expiry and stock alarms styles
      const alerts = window.App.Views.Dashboard.getAlerts([item]);
      const isRed = alerts.red.length > 0;
      const isOrange = alerts.orange.length > 0;
      
      let borderClass = '';
      let alarmBadge = '';
      
      if (isRed) {
        borderClass = 'card-alert-danger';
        const alertType = alerts.red[0].type;
        alarmBadge = `<span class="alert-badge-corner red">${alertType === 'expired' ? '已過期' : '缺貨'}</span>`;
      } else if (isOrange) {
        borderClass = 'card-alert-warning';
        const alertType = alerts.orange[0].type;
        alarmBadge = `<span class="alert-badge-corner orange">${alertType === 'expiring' ? '即期' : '偏低'}</span>`;
      }

      return `
        <div class="card grid-item-card ${borderClass}" data-item-id="${item.id}" draggable="${currentSort === 'manual' ? 'true' : 'false'}">
          ${alarmBadge}
          <div class="grid-card-media edit-item-trigger" data-id="${item.id}">
            ${item.imageUrl ? `
              <img src="${item.imageUrl}" alt="${item.title}" onerror="this.remove(); this.nextElementSibling?.classList.remove('hidden');">
            ` : ''}
            <div class="grid-card-media-empty placeholder-avatar ${item.imageUrl ? 'hidden' : ''}">
              <span class="placeholder-char">${item.title.charAt(0)}</span>
            </div>
            <span class="grid-card-category category-badge-circle" style="background-color: ${cat.color};" title="分類: ${cat.name}">
              <i data-lucide="${cat.icon || 'box'}"></i>
            </span>
          </div>

          <div class="grid-card-info">
            <div class="grid-card-top">
              <span class="grid-card-title edit-item-trigger" data-id="${item.id}">${item.title}</span>
              ${item.price > 0 ? `<span class="grid-card-price">$${item.price}</span>` : ''}
            </div>
            
            <p class="grid-card-desc edit-item-trigger" data-id="${item.id}">${item.description || '無描述備註。'}</p>
            
            <div class="grid-card-tags">
              ${item.tags.map(t => `<span class="tag-badge" style="padding: 2px 6px; font-size: 0.7rem; border-radius: 4px;">${t}</span>`).join('')}
            </div>

            <div class="grid-card-stock-row">
              <span class="grid-card-stock-label">庫存</span>
              <div class="stock-adjust-group">
                <span class="btn-stock-adjust minus-stock-trigger" data-id="${item.id}">-</span>
                <span class="stock-number">${item.stock}</span>
                <span class="btn-stock-adjust plus-stock-trigger" data-id="${item.id}">+</span>
              </div>
            </div>
          </div>
        </div>
      `;
    },

    // Build Row HTML for List Layout
    buildListItemRow(item, categories) {
      const cat = categories.find(c => c.id === item.categoryId) || { name: '日用品', color: '#6b7280' };
      const isSelected = selectedItemIds.includes(item.id);
      
      const alerts = window.App.Views.Dashboard.getAlerts([item]);
      const isRed = alerts.red.length > 0;
      const isOrange = alerts.orange.length > 0;
      
      let alertLabel = '';
      if (isRed) {
        const typeText = alerts.red[0].type === 'expired' ? '已過期' : '缺貨';
        alertLabel = `<span class="tag-badge" style="background-color: var(--danger-red); color: white; margin-left: 6px;">${typeText}</span>`;
      } else if (isOrange) {
        const typeText = alerts.orange[0].type === 'expiring' ? '即期' : '低庫存';
        alertLabel = `<span class="tag-badge" style="background-color: var(--warning-orange); color: black; margin-left: 6px;">${typeText}</span>`;
      }

      return `
        <div class="list-item-row" data-item-id="${item.id}" draggable="${currentSort === 'manual' ? 'true' : 'false'}">
          <div class="list-col-check">
            <input type="checkbox" class="item-select-checkbox" data-id="${item.id}" ${isSelected ? 'checked' : ''}>
          </div>
          
          <div class="list-col-image edit-item-trigger" data-id="${item.id}">
            ${item.imageUrl ? `
              <img src="${item.imageUrl}" alt="${item.title}" onerror="this.remove(); this.nextElementSibling?.classList.remove('hidden');" style="width:36px; height:36px; border-radius: var(--border-radius-sm); object-fit: cover; border: 1px solid var(--border-color);">
            ` : ''}
            <div class="list-col-image-placeholder ${item.imageUrl ? 'hidden' : ''}">
              <span class="placeholder-char">${item.title.charAt(0)}</span>
            </div>
          </div>

          <div class="list-col-info">
            <div style="display: flex; align-items: center;">
              <span class="list-item-title-text edit-item-trigger clickable" data-id="${item.id}">${item.title}</span>
              ${alertLabel}
            </div>
            <div class="list-item-tags">
              <span class="list-item-tag" style="background-color: ${cat.color}; color: white; font-weight: 500;">${cat.name}</span>
              ${item.tags.map(t => `<span class="list-item-tag">${t}</span>`).join('')}
            </div>
          </div>

          <div class="list-col-price">
            ${item.price > 0 ? `$${item.price}` : '—'}
          </div>

          <div class="list-col-stock">
            <div class="stock-adjust-group">
              <span class="btn-stock-adjust minus-stock-trigger" data-id="${item.id}">-</span>
              <span class="stock-number">${item.stock}</span>
              <span class="btn-stock-adjust plus-stock-trigger" data-id="${item.id}">+</span>
            </div>
          </div>

          <div class="list-col-expiry" style="font-size: 0.85rem; font-family: monospace;">
            ${item.expiryDate || '—'}
          </div>

          <div class="list-col-actions">
            <span class="btn-action-icon edit-item-trigger" data-id="${item.id}" title="編輯"><i data-lucide="edit-3"></i></span>
            <span class="btn-action-icon clone-item-trigger" data-id="${item.id}" title="複製"><i data-lucide="copy"></i></span>
            <span class="btn-action-icon delete delete-item-trigger" data-id="${item.id}" title="刪除"><i data-lucide="trash-2"></i></span>
          </div>
        </div>
      `;
    },

    // Populate Category selectors dynamically (handles parent indentation hierarchy)
    populateCategoryDropdowns(categories) {
      const selectors = [
        document.getElementById('item-category'),
        document.getElementById('batch-category-select')
      ];

      selectors.forEach(sel => {
        if (!sel) return;
        sel.innerHTML = '';

        // Simple recursive option appender
        const appendOptions = (parentId, depth) => {
          categories.forEach(cat => {
            if (cat.parentId === parentId) {
              const opt = document.createElement('option');
              opt.value = cat.id;
              
              // Pad name for indentation
              const indent = '  '.repeat(depth);
              opt.textContent = `${indent}${depth > 0 ? '↳ ' : ''}${cat.name}`;
              opt.className = `indent-${depth}`;
              sel.appendChild(opt);
              
              appendOptions(cat.id, depth + 1);
            }
          });
        };

        appendOptions(null, 0);
      });
    },

    // Shared CRUD Item Modal controller: loads fields, copies structure
    openItemModal(id = null, preSelectCategoryId = null) {
      const modal = document.getElementById('item-modal');
      const form = document.getElementById('item-form');
      const titleEl = document.getElementById('item-modal-title');
      const cloneBtn = document.getElementById('item-clone-btn');
      
      // Clean uploader UI
      const oldImg = document.getElementById('item-image-preview');
      if (oldImg) oldImg.remove();
      document.getElementById('uploader-placeholder').classList.remove('hidden');
      document.getElementById('remove-image-btn').classList.add('hidden');

      // Clear Tags
      currentItemTags = [];
      this.renderModalTags();

      if (id) {
        // Edit Mode
        const item = window.AppState.getItemById(id);
        if (!item) return;

        titleEl.textContent = '編輯物品資料';
        document.getElementById('item-id').value = item.id;
        document.getElementById('item-title').value = item.title;
        document.getElementById('item-category').value = item.categoryId;
        document.getElementById('item-price').value = item.price;
        document.getElementById('item-description').value = item.description;
        document.getElementById('item-stock').value = item.stock;
        document.getElementById('item-stock-alert').checked = item.stockAlert;
        document.getElementById('item-stock-threshold').value = item.stockAlertThreshold;
        document.getElementById('item-prod-date').value = item.productionDate;
        document.getElementById('item-exp-date').value = item.expiryDate;
        document.getElementById('item-exp-alert').checked = item.expiryAlert;
        document.getElementById('item-barcode').value = item.barcode || '';
        
        // Expiry toggler visual hide/show threshold if needed
        this.toggleStockThresholdGroup(item.stockAlert);

        // Load tag list
        currentItemTags = [...item.tags];
        this.renderModalTags();

        // Image preview
        if (item.imageUrl) {
          const imgPreview = document.createElement('img');
          imgPreview.id = 'item-image-preview';
          imgPreview.src = item.imageUrl;
          imgPreview.alt = item.title || '圖片預覽';
          imgPreview.onerror = function() {
            this.remove();
            document.getElementById('uploader-placeholder').classList.remove('hidden');
            document.getElementById('remove-image-btn').classList.add('hidden');
          };
          const uploader = document.getElementById('image-uploader');
          uploader.insertBefore(imgPreview, document.getElementById('remove-image-btn'));
          document.getElementById('uploader-placeholder').classList.add('hidden');
          document.getElementById('remove-image-btn').classList.remove('hidden');
        }

        cloneBtn.classList.remove('hidden');
      } else {
        // Create Mode
        titleEl.textContent = '登記新收納物品';
        form.reset();
        document.getElementById('item-id').value = '';
        
        // Force pre-select active view category if applicable
        const activeCategory = preSelectCategoryId || currentCategoryId;
        if (activeCategory) {
          document.getElementById('item-category').value = activeCategory;
        }

        // Toggles default stock thresholds
        document.getElementById('item-stock-alert').checked = false;
        document.getElementById('item-exp-alert').checked = false;
        this.toggleStockThresholdGroup(false);

        cloneBtn.classList.add('hidden');
      }

      window.openModal('item-modal');
      lucide.createIcons();
    },

    toggleStockThresholdGroup(visible) {
      const thresholdGroup = document.getElementById('stock-threshold-group');
      if (thresholdGroup) {
        if (visible) {
          thresholdGroup.style.display = 'block';
        } else {
          thresholdGroup.style.display = 'none';
        }
      }
    },

    renderModalTags() {
      const container = document.getElementById('tags-input-container');
      if (!container) return;

      // Remove existing badge elements
      container.querySelectorAll('.tag-badge').forEach(b => b.remove());

      const input = document.getElementById('item-tags-input');

      // Prep elements before the text field
      currentItemTags.forEach(tag => {
        const badge = document.createElement('span');
        badge.className = 'tag-badge';
        badge.innerHTML = `
          <span>${tag}</span>
          <span class="remove-tag" data-tag-val="${tag}">
            <i data-lucide="x"></i>
          </span>
        `;
        container.insertBefore(badge, input);
      });

      // Bind tags removal
      container.querySelectorAll('.remove-tag').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const tagVal = btn.getAttribute('data-tag-val');
          currentItemTags = currentItemTags.filter(t => t !== tagVal);
          this.renderModalTags();
        });
      });

      lucide.createIcons();
    },

    // Save item details
    saveItemForm(e) {
      e.preventDefault();
      
      const id = document.getElementById('item-id').value;
      const title = document.getElementById('item-title').value.trim();
      const categoryId = document.getElementById('item-category').value;
      const price = Number(document.getElementById('item-price').value) || 0;
      const description = document.getElementById('item-description').value.trim();
      const stock = Number(document.getElementById('item-stock').value) || 0;
      const stockAlert = document.getElementById('item-stock-alert').checked;
      const stockAlertThreshold = Number(document.getElementById('item-stock-threshold').value) || 1;
      const productionDate = document.getElementById('item-prod-date').value;
      const expiryDate = document.getElementById('item-exp-date').value;
      const expiryAlert = document.getElementById('item-exp-alert').checked;
      const barcode = document.getElementById('item-barcode').value.trim();
      
      // Extract base64 image if uploaded
      const imgPreview = document.getElementById('item-image-preview');
      const imageUrl = imgPreview ? (imgPreview.src.startsWith('data:') ? imgPreview.src : imgPreview.src) : '';

      if (!title || !categoryId) {
        window.showToast('請填寫物品名稱與分類', 'warning');
        return;
      }

      const itemData = {
        title,
        categoryId,
        price,
        description,
        tags: currentItemTags,
        stock,
        stockAlert,
        stockAlertThreshold,
        productionDate,
        expiryDate,
        expiryAlert,
        barcode,
        imageUrl
      };

      if (id) {
        // If image removal was clicked, or standard update
        if (!imageUrl && !imgPreview) {
          itemData.imageUrl = '';
        } else if (imgPreview && imgPreview.src && !imgPreview.src.startsWith('data:')) {
          // Keep existing photo URL
          delete itemData.imageUrl;
        }

        window.AppState.updateItem(id, itemData);
        window.showToast(`成功更新物品：「${title}」`, 'success');
      } else {
        window.AppState.addItem(itemData);
        window.showToast(`成功登錄物品：「${title}」`, 'success');
      }

      window.closeModal('item-modal');
    },

    // Bind layout events (Drag and drop, checkboxes, clone, delete, batching)
    bindEvents() {
      // 1. Sidebar Category Tree clicks
      document.querySelectorAll('.category-node-header').forEach(header => {
        header.addEventListener('click', (e) => {
          e.stopPropagation();
          const node = header.closest('.category-node');
          const catId = node ? node.getAttribute('data-cat-id') : null;
          
          currentCategoryId = catId;
          selectedItemIds = []; // Clear batch selection on category switch
          Inventory.render();
        });
      });

      // Sidebar root click
      const rootCatNode = document.getElementById('cat-node-all');
      if (rootCatNode) {
        rootCatNode.addEventListener('click', () => {
          currentCategoryId = null;
          selectedItemIds = [];
          Inventory.render();
        });
      }

      // Category expand collapse toggle
      document.querySelectorAll('.category-toggle-arrow').forEach(arrow => {
        arrow.addEventListener('click', (e) => {
          e.stopPropagation();
          const node = arrow.closest('.category-node');
          if (node) {
            node.classList.toggle('expanded');
          }
        });
      });

      // 2. Toolbar layout controls
      const sortSel = document.getElementById('sort-select');
      if (sortSel) {
        sortSel.addEventListener('change', (e) => {
          currentSort = e.target.value;
          Inventory.render();
        });
      }

      document.querySelectorAll('.btn-layout-toggle').forEach(btn => {
        btn.addEventListener('click', () => {
          currentLayout = btn.getAttribute('data-layout');
          Inventory.render();
        });
      });

      // Breadcrumb clicks
      document.querySelectorAll('.clickable-crumb').forEach(crumb => {
        crumb.addEventListener('click', () => {
          currentCategoryId = crumb.getAttribute('data-cat-id');
          selectedItemIds = [];
          Inventory.render();
        });
      });
      const rootCrumb = document.querySelector('.breadcrumb-root');
      if (rootCrumb) {
        rootCrumb.addEventListener('click', () => {
          currentCategoryId = null;
          selectedItemIds = [];
          Inventory.render();
        });
      }

      // Empty State button handler
      const emptyAddBtn = document.getElementById('empty-state-add-btn');
      if (emptyAddBtn) {
        emptyAddBtn.addEventListener('click', () => this.openItemModal());
      }

      // 3. Edit item triggers
      document.querySelectorAll('.edit-item-trigger').forEach(el => {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          const itemId = el.getAttribute('data-id');
          this.openItemModal(itemId);
        });
      });

      // Quick Stock Plus Adjustment
      document.querySelectorAll('.plus-stock-trigger').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const id = btn.getAttribute('data-id');
          const item = window.AppState.getItemById(id);
          if (item) {
            window.AppState.updateStock(id, item.stock + 1);
            window.showToast(`已增加 1 件：「${item.title}」`, 'success');
          }
        });
      });

      // Quick Stock Minus Adjustment
      document.querySelectorAll('.minus-stock-trigger').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const id = btn.getAttribute('data-id');
          const item = window.AppState.getItemById(id);
          if (item) {
            const newStock = Math.max(0, item.stock - 1);
            window.AppState.updateStock(id, newStock);
            window.showToast(`已扣除 1 件：「${item.title}」`, 'success');
          }
        });
      });

      // Quick Clone triggers
      document.querySelectorAll('.clone-item-trigger').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const id = btn.getAttribute('data-id');
          this.openItemModal(id);
          // Wait for modal fields to load, then trigger Copy action
          setTimeout(() => {
            const copyBtn = document.getElementById('item-clone-btn');
            if (copyBtn) copyBtn.click();
          }, 30);
        });
      });

      // Delete item triggers
      document.querySelectorAll('.delete-item-trigger').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const id = btn.getAttribute('data-id');
          const item = window.AppState.getItemById(id);
          if (item && confirm(`確定要永久刪除「${item.title}」嗎？`)) {
            window.AppState.deleteItem(id);
            window.showToast('已成功刪除該物品。', 'success');
          }
        });
      });

      // 4. Form Submit
      const itemForm = document.getElementById('item-form');
      if (itemForm) {
        // Reset submittings to prevent duplicate handlers
        itemForm.onsubmit = this.saveItemForm.bind(this);
      }

      // Expiry Alert checkbox watcher to toggle stock threshold visibility
      const stockAlertChg = document.getElementById('item-stock-alert');
      if (stockAlertChg) {
        stockAlertChg.addEventListener('change', (e) => {
          this.toggleStockThresholdGroup(e.target.checked);
        });
      }

      // Uploader file upload hooks
      const uploaderBox = document.getElementById('image-uploader');
      const fileInput = document.getElementById('item-image-input');
      const removeImgBtn = document.getElementById('remove-image-btn');

      if (uploaderBox && fileInput) {
        uploaderBox.addEventListener('click', (e) => {
          if (e.target !== removeImgBtn && !removeImgBtn.contains(e.target)) {
            fileInput.click();
          }
        });

        fileInput.addEventListener('change', (e) => {
          const file = e.target.files[0];
          if (file) {
            const reader = new FileReader();
            reader.onload = (uploadEvent) => {
              const base64 = uploadEvent.target.result;
              let imgPreview = document.getElementById('item-image-preview');
              if (!imgPreview) {
                imgPreview = document.createElement('img');
                imgPreview.id = 'item-image-preview';
                imgPreview.alt = '圖片預覽';
                imgPreview.onerror = function() {
                  this.remove();
                  document.getElementById('uploader-placeholder').classList.remove('hidden');
                  document.getElementById('remove-image-btn').classList.add('hidden');
                };
                uploaderBox.insertBefore(imgPreview, removeImgBtn);
              }
              imgPreview.src = base64;
              document.getElementById('uploader-placeholder').classList.add('hidden');
              removeImgBtn.classList.remove('hidden');
            };
            reader.readAsDataURL(file);
          }
        });
      }

      if (removeImgBtn) {
        removeImgBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const imgPreview = document.getElementById('item-image-preview');
          if (imgPreview) imgPreview.remove();
          document.getElementById('uploader-placeholder').classList.remove('hidden');
          removeImgBtn.classList.add('hidden');
          fileInput.value = ''; // Reset file input selection
        });
      }

      // Tags creation input wire-ups
      const tagsInput = document.getElementById('item-tags-input');
      const tagsContainer = document.getElementById('tags-input-container');

      if (tagsContainer && tagsInput) {
        tagsContainer.addEventListener('click', () => {
          tagsInput.focus();
        });

        const packageTag = () => {
          const val = tagsInput.value.trim().replace(/,/g, '');
          if (val && !currentItemTags.includes(val)) {
            currentItemTags.push(val);
            this.renderModalTags();
          }
          tagsInput.value = '';
        };

        tagsInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            packageTag();
          } else if (e.key === 'Backspace' && tagsInput.value === '' && currentItemTags.length > 0) {
            // Delete last tag on double backspace
            currentItemTags.pop();
            this.renderModalTags();
          }
        });

        tagsInput.addEventListener('blur', () => {
          packageTag();
        });
      }

      // 5. High-efficiency Copy button inside the modal
      const cloneBtn = document.getElementById('item-clone-btn');
      if (cloneBtn) {
        cloneBtn.addEventListener('click', () => {
          // Clear ID
          document.getElementById('item-id').value = '';
          
          // Modify Title
          document.getElementById('item-modal-title').textContent = '快速複製物品 (另存新檔)';
          
          // Hide copy button (already copying)
          cloneBtn.classList.add('hidden');
          
          window.showToast('已複製欄位資料，修改後點選儲存即可另存新檔。', 'success');
        });
      }

      // 6. Global Search Input listener (fired from App.js)
      const globalSearchHandler = (e) => {
        searchText = e.detail;
        selectedItemIds = [];
        Inventory.render();
      };
      // Prevent duplicates
      window.removeEventListener('globalSearchInput', globalSearchHandler);
      window.addEventListener('globalSearchInput', globalSearchHandler);

      // 7. Checkbox Select in Lists Layout
      document.querySelectorAll('.item-select-checkbox').forEach(chk => {
        chk.addEventListener('change', () => {
          const id = chk.getAttribute('data-id');
          if (chk.checked) {
            if (!selectedItemIds.includes(id)) selectedItemIds.push(id);
          } else {
            selectedItemIds = selectedItemIds.filter(x => x !== id);
          }
          Inventory.render(); // Refreshes batch header state
        });
      });

      const listSelectAll = document.getElementById('list-select-all');
      if (listSelectAll) {
        listSelectAll.addEventListener('change', (e) => {
          // Find all checkboxes in the current visible list
          const checkboxes = document.querySelectorAll('.item-select-checkbox');
          checkboxes.forEach(chk => {
            const id = chk.getAttribute('data-id');
            chk.checked = e.target.checked;
            
            if (e.target.checked) {
              if (!selectedItemIds.includes(id)) selectedItemIds.push(id);
            } else {
              selectedItemIds = selectedItemIds.filter(x => x !== id);
            }
          });
          Inventory.render();
        });
      }

      // Cancel selections
      const batchCancelBtn = document.getElementById('batch-cancel-btn');
      if (batchCancelBtn) {
        batchCancelBtn.addEventListener('click', () => {
          selectedItemIds = [];
          Inventory.render();
        });
      }

      // Batch editor modal launch
      const batchEditBtn = document.getElementById('batch-edit-btn');
      if (batchEditBtn) {
        batchEditBtn.addEventListener('click', () => {
          document.getElementById('batch-selected-count').textContent = selectedItemIds.length;
          
          // Clear inputs
          document.getElementById('batch-tags-input').value = '';
          
          window.openModal('batch-modal');
        });
      }

      // Toggle action specific elements in batch editor modal
      const batchRadios = document.getElementsByName('batch-action');
      batchRadios.forEach(rad => {
        rad.addEventListener('change', (e) => {
          const val = e.target.value;
          // Hide all blocks first
          document.querySelectorAll('.batch-option-block').forEach(el => el.classList.add('hidden'));

          if (val === 'move-category') {
            document.getElementById('batch-move-category-block').classList.remove('hidden');
          } else if (val === 'add-tags' || val === 'remove-tags') {
            document.getElementById('batch-tags-block').classList.remove('hidden');
          } else if (val === 'delete-items') {
            document.getElementById('batch-delete-block').classList.remove('hidden');
          }
        });
      });

      // Confirm executing bulk changes
      const confirmBatchBtn = document.getElementById('confirm-batch-btn');
      if (confirmBatchBtn) {
        // Clean event triggers
        confirmBatchBtn.onclick = null;
        confirmBatchBtn.onclick = () => {
          const actionType = document.querySelector('input[name="batch-action"]:checked').value;

          if (actionType === 'move-category') {
            const targetCat = document.getElementById('batch-category-select').value;
            window.AppState.batchMoveCategory(selectedItemIds, targetCat);
            window.showToast(`已成功批次移動 ${selectedItemIds.length} 個物品分類`, 'success');
          } else if (actionType === 'add-tags') {
            const rawTags = document.getElementById('batch-tags-input').value.trim();
            if (!rawTags) return;
            const tags = rawTags.split(',').map(t => t.trim()).filter(t => t !== '');
            window.AppState.batchAddTags(selectedItemIds, tags);
            window.showToast(`已成功為 ${selectedItemIds.length} 個物品追加標籤`, 'success');
          } else if (actionType === 'remove-tags') {
            const rawTags = document.getElementById('batch-tags-input').value.trim();
            if (!rawTags) return;
            const tags = rawTags.split(',').map(t => t.trim()).filter(t => t !== '');
            window.AppState.batchRemoveTags(selectedItemIds, tags);
            window.showToast(`已成功為 ${selectedItemIds.length} 個物品移除標籤`, 'success');
          } else if (actionType === 'delete-items') {
            if (confirm(`注意！確定要永久刪除已勾選的 ${selectedItemIds.length} 個物品嗎？`)) {
              window.AppState.batchDelete(selectedItemIds);
              window.showToast(`已成功批次刪除 ${selectedItemIds.length} 個物品`, 'danger');
            } else {
              return;
            }
          }

          selectedItemIds = [];
          window.closeModal('batch-modal');
        };
      }

      // 8. HTML5 Drag & Drop Sorting (Only triggers when sorting is 'manual')
      if (currentSort === 'manual') {
        const draggables = document.querySelectorAll(currentLayout === 'grid' ? '.grid-item-card' : '.list-item-row');
        const container = document.getElementById('items-grid-list-container');

        draggables.forEach(drv => {
          drv.addEventListener('dragstart', (e) => {
            drv.classList.add('dragging');
            e.dataTransfer.setData('text/plain', drv.getAttribute('data-item-id'));
          });

          drv.addEventListener('dragend', () => {
            drv.classList.remove('dragging');
            
            // Collect order of IDs inside the DOM and update AppState
            const cardSelector = currentLayout === 'grid' ? '.grid-item-card' : '.list-item-row';
            const sortedIds = Array.from(document.querySelectorAll(cardSelector))
              .map(card => card.getAttribute('data-item-id'));
            
            window.AppState.updateItemsOrder(sortedIds);
          });

          // Standard Drag Over positioning
          drv.addEventListener('dragover', (e) => {
            e.preventDefault();
            const dragging = document.querySelector('.dragging');
            if (dragging && dragging !== drv) {
              const rect = drv.getBoundingClientRect();
              const mid = rect.top + rect.height / 2;
              
              if (currentLayout === 'grid') {
                const midX = rect.left + rect.width / 2;
                if (e.clientX < midX) {
                  drv.parentNode.insertBefore(dragging, drv);
                } else {
                  drv.parentNode.insertBefore(dragging, drv.nextSibling);
                }
              } else {
                if (e.clientY < mid) {
                  drv.parentNode.insertBefore(dragging, drv);
                } else {
                  drv.parentNode.insertBefore(dragging, drv.nextSibling);
                }
              }
            }
          });
        });
      }
    }
  };

  // Expose inventory controller and expose item modal opener
  window.App.Views.Inventory = Inventory;
  window.App.openItemModal = Inventory.openItemModal.bind(Inventory);
})();
