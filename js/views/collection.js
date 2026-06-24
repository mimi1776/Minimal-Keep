/**
 * Storage & Item Management System - Collection View Component
 * Manages customized display walls, stars rating controllers, and collection customizers.
 */

(function() {
  window.App = window.App || {};
  window.App.Views = window.App.Views || {};

  // Local helper state
  let modalSearchQuery = '';
  let currentCollectionCategoryId = 'all';

  const Collection = {
    render() {
      const container = document.getElementById('view-collection');
      if (!container) return;

      const items = window.AppState.getItems();
      const categories = window.AppState.getCategories();
      const collection = window.AppState.getCollection();

      // Clean invalid references in collection (if items were deleted)
      const validCollection = collection.filter(col => items.some(i => i.id === col.itemId));
      const mainCategories = categories.filter(c => c.parentId === null);

      // HTML Layout
      container.innerHTML = `
        <div class="collection-header-row">
          <div class="form-label" style="margin: 0; font-size: 0.95rem;">
            已登錄 ${validCollection.length} 款珍藏展示
          </div>
          <button id="customize-wall-btn" class="btn btn-primary btn-icon-text">
            <i data-lucide="sliders"></i>
            <span>自訂展示牆</span>
          </button>
        </div>

        <!-- Directory-Style Category Navigation Tabs -->
        <div class="collection-category-tabs">
          <button class="collection-tab-btn ${currentCollectionCategoryId === 'all' ? 'active' : ''}" data-cat-id="all">
            全部
          </button>
          ${mainCategories.map(cat => `
            <button class="collection-tab-btn ${currentCollectionCategoryId === cat.id ? 'active' : ''}" data-cat-id="${cat.id}">
              ${cat.name}
            </button>
          `).join('')}
        </div>

        <div id="collection-grid-container">
          ${this.renderCollectionGridHTML(validCollection, items, categories)}
        </div>

        <!-- Custom Selection Modal -->
        <div id="collection-picker-modal" class="modal-overlay hidden">
          <div class="modal-container modal-sm">
            <div class="modal-header">
              <h2>勾選展示物品</h2>
              <button class="modal-close" data-close="collection-picker-modal">
                <i data-lucide="x"></i>
              </button>
            </div>
            <div class="modal-body">
              <p class="modal-desc">從您的所有物品中，勾選您想要放入個人圖鑑牆展示的心愛收藏：</p>
              
              <!-- Search inside selector -->
              <div class="form-group">
                <input type="text" id="collection-picker-search" placeholder="搜尋物品名稱或標籤..." value="${modalSearchQuery}">
              </div>

              <div class="collection-picker-list" id="collection-picker-list-container">
                ${this.renderPickerListHTML(items, validCollection)}
              </div>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-primary" data-close="collection-picker-modal" style="width: 100%;">完成設定</button>
            </div>
          </div>
        </div>

        <!-- Edit Notes Modal -->
        <div id="collection-detail-modal" class="modal-overlay hidden">
          <div class="modal-container modal-sm">
            <div class="modal-header">
              <h2>編輯收藏評分與心得</h2>
              <button class="modal-close" data-close="collection-detail-modal">
                <i data-lucide="x"></i>
              </button>
            </div>
            <form id="collection-detail-form" class="modal-body">
              <input type="hidden" id="col-detail-item-id">
              
              <div class="form-group">
                <label class="form-label">喜愛程度 (星星評分)</label>
                <div class="rating-stars-group" id="detail-stars-group">
                  <i data-lucide="star" class="star-rating" data-score="1"></i>
                  <i data-lucide="star" class="star-rating" data-score="2"></i>
                  <i data-lucide="star" class="star-rating" data-score="3"></i>
                  <i data-lucide="star" class="star-rating" data-score="4"></i>
                  <i data-lucide="star" class="star-rating" data-score="5"></i>
                </div>
                <input type="hidden" id="col-detail-score" value="5">
              </div>

              <div class="form-group">
                <label for="col-detail-notes" class="form-label">珍藏心得 / 故事</label>
                <textarea id="col-detail-notes" rows="4" placeholder="記錄您對這件物品的心得、購買趣事或是它的紀念故事..."></textarea>
              </div>

              <div class="modal-footer" style="padding: 12px 0 0 0; background: none; border: none;">
                <button type="button" class="btn btn-secondary" data-close="collection-detail-modal">取消</button>
                <button type="submit" class="btn btn-primary">更新展示</button>
              </div>
            </form>
          </div>
        </div>
      `;

      // Bind events
      this.bindEvents(validCollection, items, categories);
      lucide.createIcons();
    },

    // Render Wall Card Grid
    renderCollectionGridHTML(collection, items, categories) {
      if (collection.length === 0) {
        return `
          <div class="empty-state" style="padding: 80px 40px;">
            <i data-lucide="trophy"></i>
            <h3>未建立個人心愛圖鑑</h3>
            <p>您的展示牆目前空空如也。點選右上角「自訂展示牆」，勾選您登記的公仔收藏、心愛餐具或值得珍藏的物品，組裝成專屬的物品展示牆！</p>
            <button id="empty-state-custom-btn" class="btn btn-primary btn-sm">自訂展示牆</button>
          </div>
        `;
      }

      // Filter collection items based on selected category (including subcategories)
      let displayedCollection = collection;
      if (currentCollectionCategoryId !== 'all') {
        const getDescendantCategoryIds = (catId) => {
          let ids = [catId];
          categories.forEach(c => {
            if (c.parentId === catId) {
              ids = ids.concat(getDescendantCategoryIds(c.id));
            }
          });
          return ids;
        };

        const allowedCategoryIds = getDescendantCategoryIds(currentCollectionCategoryId);
        displayedCollection = collection.filter(col => {
          const item = items.find(i => i.id === col.itemId);
          return item && allowedCategoryIds.includes(item.categoryId);
        });
      }

      if (displayedCollection.length === 0) {
        return `
          <div class="empty-state" style="padding: 60px 40px; width: 100%;">
            <i data-lucide="info" style="width: 32px; height: 32px; color: var(--text-muted);"></i>
            <h3>此分類尚未收錄任何心愛物品</h3>
            <p>您可以點選右上角的「自訂展示牆」勾選登記該分類的物品，以呈現在此牆上。</p>
          </div>
        `;
      }

      // Sort collection by order ascending
      const sortedCollection = [...displayedCollection].sort((a, b) => a.order - b.order);

      return `
        <div class="collection-grid">
          ${sortedCollection.map(col => {
            const item = items.find(i => i.id === col.itemId);
            if (!item) return '';
            const cat = categories.find(c => c.id === item.categoryId) || { name: '收藏', color: '#ef4444' };

            // Build stars string
            let starsHTML = '';
            for (let i = 1; i <= 5; i++) {
              starsHTML += `<span style="color: ${i <= col.rating ? '#f59e0b' : 'var(--text-muted)'}; font-size: 1.1rem; line-height: 1;">★</span>`;
            }

            return `
              <div class="collection-card" data-col-item-id="${item.id}" draggable="true">
                <!-- Close cross to remove from wall -->
                <span class="collection-card-remove-btn delete-col-trigger" data-id="${item.id}" title="從圖鑑中移除">
                  <i data-lucide="x" style="width: 14px; height: 14px;"></i>
                </span>
                <div class="collection-card-image edit-col-detail-trigger" data-id="${item.id}">
                  ${item.imageUrl ? `
                    <img src="${item.imageUrl}" alt="${item.title}" onerror="this.remove(); this.nextElementSibling?.classList.remove('hidden');">
                  ` : ''}
                  <div class="collection-card-image-empty placeholder-avatar ${item.imageUrl ? 'hidden' : ''}">
                    <span class="placeholder-char">${item.title.charAt(0)}</span>
                  </div>
                  <div class="collection-card-score">
                    ${starsHTML}
                  </div>
                </div>

                <div class="collection-card-body">
                  <span class="collection-card-title edit-col-detail-trigger" data-id="${item.id}">${item.title}</span>
                  <div style="margin-top: 2px;">
                    <span class="tag-badge" style="background-color: ${cat.color}; color: white; padding: 2px 8px; font-size: 0.75rem; border-radius: 4px;">
                      ${cat.name}
                    </span>
                  </div>
                  
                  ${col.notes ? `
                    <div class="collection-card-notes edit-col-detail-trigger" data-id="${item.id}">
                      ${col.notes.replace(/\n/g, '<br>')}
                    </div>
                  ` : `
                    <div class="collection-card-notes edit-col-detail-trigger" data-id="${item.id}" style="color: var(--text-muted); font-style: normal;">
                      點擊卡片撰寫珍藏心得...
                    </div>
                  `}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    },

    // Render items list inside the checkboxes panel
    renderPickerListHTML(items, collection) {
      let filtered = items;
      if (modalSearchQuery.trim() !== '') {
        const q = modalSearchQuery.toLowerCase().trim();
        filtered = items.filter(item => {
          return item.title.toLowerCase().includes(q) ||
                 item.tags.some(tag => tag.toLowerCase().includes(q));
        });
      }

      if (filtered.length === 0) {
        return `
          <div class="empty-state" style="padding: 30px; border: none; background: none;">
            <p style="font-size: 0.85rem; color: var(--text-secondary);">沒有找到符合條件的物品。</p>
          </div>
        `;
      }

      return filtered.map(item => {
        const isSelected = collection.some(col => col.itemId === item.id);
        return `
          <div class="collection-picker-item">
            <input type="checkbox" class="picker-item-checkbox" data-id="${item.id}" ${isSelected ? 'checked' : ''}>
            <div class="picker-item-image-wrapper">
              ${item.imageUrl ? `
                <img src="${item.imageUrl}" alt="${item.title}" onerror="this.remove(); this.nextElementSibling?.classList.remove('hidden');" style="width:32px; height:32px; object-fit:cover; border-radius:4px;">
              ` : ''}
              <div class="list-col-image-placeholder ${item.imageUrl ? 'hidden' : ''}" style="width:32px; height:32px; border-radius:4px;">
                <span class="placeholder-char" style="font-size:0.8rem;">${item.title.charAt(0)}</span>
              </div>
            </div>
            <div class="collection-picker-name">${item.title}</div>
          </div>
        `;
      }).join('');
    },

    // Bind events
    bindEvents(collection, items, categories) {
      // 0. Category Tabs click handlers
      document.querySelectorAll('.collection-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          currentCollectionCategoryId = btn.getAttribute('data-cat-id');
          Collection.render();
        });
      });

      // 1. Customize button triggers
      const openPickerModal = () => {
        modalSearchQuery = '';
        const searchInput = document.getElementById('collection-picker-search');
        if (searchInput) searchInput.value = '';
        
        // Re-render select options
        const listContainer = document.getElementById('collection-picker-list-container');
        if (listContainer) {
          listContainer.innerHTML = this.renderPickerListHTML(items, collection);
          lucide.createIcons();
          this.bindPickerItemCheckboxEvents(items); // re-bind events
        }
        
        window.openModal('collection-picker-modal');
      };

      const customBtn = document.getElementById('customize-wall-btn');
      if (customBtn) {
        customBtn.addEventListener('click', openPickerModal);
      }

      const emptyCustomBtn = document.getElementById('empty-state-custom-btn');
      if (emptyCustomBtn) {
        emptyCustomBtn.addEventListener('click', openPickerModal);
      }

      // 2. Search inside Selection modal
      const pickerSearch = document.getElementById('collection-picker-search');
      if (pickerSearch) {
        pickerSearch.addEventListener('input', (e) => {
          modalSearchQuery = e.target.value;
          const listContainer = document.getElementById('collection-picker-list-container');
          if (listContainer) {
            listContainer.innerHTML = this.renderPickerListHTML(items, collection);
            lucide.createIcons();
            this.bindPickerItemCheckboxEvents(items);
          }
        });
      }

      // Bind initial picker items checkbox clicks
      this.bindPickerItemCheckboxEvents(items);

      // 3. Remove items from collection
      document.querySelectorAll('.delete-col-trigger').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const id = btn.getAttribute('data-id');
          window.AppState.toggleCollectionItem(id, false);
          window.showToast('已從圖鑑牆上取下。', 'success');
        });
      });

      // 4. Open edit details card modal
      document.querySelectorAll('.edit-col-detail-trigger').forEach(el => {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          const itemId = el.getAttribute('data-id');
          const colItem = collection.find(c => c.itemId === itemId);
          if (!colItem) return;

          document.getElementById('col-detail-item-id').value = itemId;
          document.getElementById('col-detail-notes').value = colItem.notes || '';
          
          // Apply active stars count
          this.setModalStarsVisual(colItem.rating);

          window.openModal('collection-detail-modal');
        });
      });

      // Rating Stars Interactive click inside detail modal
      document.querySelectorAll('.star-rating').forEach(star => {
        star.addEventListener('click', () => {
          const score = Number(star.getAttribute('data-score'));
          this.setModalStarsVisual(score);
        });
      });

      // Detail Form Submission
      const detailForm = document.getElementById('collection-detail-form');
      if (detailForm) {
        detailForm.onsubmit = (e) => {
          e.preventDefault();
          const itemId = document.getElementById('col-detail-item-id').value;
          const score = Number(document.getElementById('col-detail-score').value) || 5;
          const notes = document.getElementById('col-detail-notes').value.trim();

          window.AppState.updateCollectionItem(itemId, score, notes);
          window.showToast('圖鑑展示資訊更新成功！', 'success');
          window.closeModal('collection-detail-modal');
        };
      }

      // 5. Drag & Drop Collection Sorting
      const collectionCards = document.querySelectorAll('.collection-card');
      collectionCards.forEach(card => {
        card.addEventListener('dragstart', (e) => {
          card.classList.add('dragging');
          e.dataTransfer.setData('text/plain', card.getAttribute('data-col-item-id'));
        });

        card.addEventListener('dragend', () => {
          card.classList.remove('dragging');
          
          // Gather array of sorted itemIds in UI, write back
          const sortedIds = Array.from(document.querySelectorAll('.collection-card'))
            .map(c => c.getAttribute('data-col-item-id'));
          
          window.AppState.updateCollectionOrder(sortedIds);
        });

        card.addEventListener('dragover', (e) => {
          e.preventDefault();
          const dragging = document.querySelector('.dragging');
          if (dragging && dragging !== card) {
            const rect = card.getBoundingClientRect();
            const midX = rect.left + rect.width / 2;
            
            if (e.clientX < midX) {
              card.parentNode.insertBefore(dragging, card);
            } else {
              card.parentNode.insertBefore(dragging, card.nextSibling);
            }
          }
        });
      });
    },

    // Bind checkboxes click events inside picker list
    bindPickerItemCheckboxEvents(items) {
      document.querySelectorAll('.picker-item-checkbox').forEach(chk => {
        chk.addEventListener('change', () => {
          const itemId = chk.getAttribute('data-id');
          const isChecked = chk.checked;
          
          window.AppState.toggleCollectionItem(itemId, isChecked);
          
          if (isChecked) {
            window.showToast('已加入圖鑑展示牆！', 'success');
          } else {
            window.showToast('已從圖鑑展示牆取下！', 'success');
          }
        });
      });

      // Clicking parent item row toggles checkbox too
      document.querySelectorAll('.collection-picker-item').forEach(itemRow => {
        itemRow.addEventListener('click', (e) => {
          const chk = itemRow.querySelector('.picker-item-checkbox');
          if (e.target !== chk) {
            chk.checked = !chk.checked;
            chk.dispatchEvent(new Event('change'));
          }
        });
      });
    },

    setModalStarsVisual(score) {
      document.getElementById('col-detail-score').value = score;
      document.querySelectorAll('.star-rating').forEach(star => {
        const starScore = Number(star.getAttribute('data-score'));
        if (starScore <= score) {
          star.style.fill = '#f59e0b';
          star.style.stroke = '#f59e0b';
        } else {
          star.style.fill = 'none';
          star.style.stroke = 'var(--text-muted)';
        }
      });
    }
  };

  // Add rating star styles dynamically
  const style = document.createElement('style');
  style.innerHTML = `
    .rating-stars-group {
      display: flex;
      gap: 6px;
      padding: 6px 0;
    }
    .star-rating {
      cursor: pointer;
      width: 28px;
      height: 28px;
      stroke: var(--text-muted);
      stroke-width: 2px;
      fill: none;
      transition: all 0.15s ease;
    }
    .star-rating:hover {
      transform: scale(1.15);
    }
  `;
  document.head.appendChild(style);

  window.App.Views.Collection = Collection;
})();
