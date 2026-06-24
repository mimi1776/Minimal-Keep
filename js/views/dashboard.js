/**
 * Storage & Item Management System - Dashboard View Component
 */

(function() {
  // Initialize Global App Namespace
  window.App = window.App || {};
  window.App.Views = window.App.Views || {};

  const Dashboard = {
    render() {
      const container = document.getElementById('view-dashboard');
      if (!container) return;

      const items = window.AppState.getItems();
      const categories = window.AppState.getCategories();
      const history = window.AppState.getHistory();

      // Clear container
      container.innerHTML = '';

      // Create View Header Title and Meta (if any)
      // Process Alerts
      const alerts = this.getAlerts(items);
      const todos = this.generateTodos(alerts);
      const recentActivities = this.getRecentActivities(history, items, categories);

      // Construct HTML Structure
      container.innerHTML = `
        <!-- Section 1: Expiration & Stock Alerts (Orange & Red warnings) -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">
              <i data-lucide="bell"></i>
              <span>系統提醒</span>
            </h3>
            <span class="activity-badge consume" style="background-color: var(--bg-tertiary); color: var(--text-secondary); font-size: 0.8rem;">
              共 ${alerts.red.length + alerts.orange.length} 個警示項目
            </span>
          </div>
          <div class="dashboard-alerts-section">
            ${this.renderAlertsHTML(alerts)}
          </div>
        </div>

        <!-- Section 2: Split Layout (To-Do list vs Recent Log) -->
        <div class="dashboard-recent-grid">
          <!-- Smart To-Do Reminders -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">
                <i data-lucide="check-square"></i>
                <span>智慧叮嚀 (待辦推薦)</span>
              </h3>
            </div>
            <div class="todo-list">
              ${this.renderTodosHTML(todos)}
            </div>
          </div>

          <!-- Recent Log Feed & Quick Add -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title">
                <i data-lucide="history"></i>
                <span>近期異動</span>
              </h3>
            </div>
            <div class="recent-activity-list">
              ${this.renderRecentActivitiesHTML(recentActivities)}
            </div>
          </div>
        </div>

        <!-- Section 3: Quick Log Category Grid -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">
              <i data-lucide="plus-circle"></i>
              <span>快速登錄入口</span>
            </h3>
          </div>
          <div class="quick-log-category-grid">
            <button class="btn-quick-log-cat" data-cat="cat-food">
              <div class="category-badge-circle" style="background-color: #f59e0b;">
                <i data-lucide="coffee"></i>
              </div>
              <span>食糧點心</span>
            </button>
            <button class="btn-quick-log-cat" data-cat="cat-clean">
              <div class="category-badge-circle" style="background-color: #10b981;">
                <i data-lucide="sparkles"></i>
              </div>
              <span>清潔用品</span>
            </button>
            <button class="btn-quick-log-cat" data-cat="cat-daily">
              <div class="category-badge-circle" style="background-color: #6b7280;">
                <i data-lucide="box"></i>
              </div>
              <span>日用品</span>
            </button>
            <button class="btn-quick-log-cat" data-cat="cat-home">
              <div class="category-badge-circle" style="background-color: #3b82f6;">
                <i data-lucide="home"></i>
              </div>
              <span>居家用品</span>
            </button>
          </div>
        </div>
      `;

      // Wire up interactive events
      this.bindEvents();
    },

    // Calculate Alerts based on Expiry and Stock limits
    getAlerts(items) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const redAlerts = [];
      const orangeAlerts = [];

      items.forEach(item => {
        // 1. Stock Checks (Red: 0, Orange: <= Threshold)
        if (item.stockAlert) {
          if (item.stock === 0) {
            redAlerts.push({
              item,
              type: 'stock-out',
              message: '庫存已耗盡 (0件)',
              severity: 'red'
            });
          } else if (item.stock <= item.stockAlertThreshold) {
            orangeAlerts.push({
              item,
              type: 'stock-low',
              message: `庫存偏低 (剩餘 ${item.stock} 件 / 警戒值 ${item.stockAlertThreshold} 件)`,
              severity: 'orange'
            });
          }
        }

        // 2. Expiry Checks (Red: Overdue, Orange: Within 7 days or custom threshold)
        if (item.expiryAlert && item.expiryDate) {
          const exp = new Date(item.expiryDate);
          exp.setHours(0, 0, 0, 0);

          const timeDiff = exp.getTime() - today.getTime();
          const diffDays = Math.ceil(timeDiff / (1000 * 3600 * 24));

          if (diffDays < 0) {
            const overdueDays = Math.abs(diffDays);
            redAlerts.push({
              item,
              type: 'expired',
              message: `已過期 ${overdueDays} 天 (到期日: ${item.expiryDate})`,
              severity: 'red',
              overdueDays
            });
          } else if (diffDays <= 7) {
            orangeAlerts.push({
              item,
              type: 'expiring',
              message: `即將過期 (剩餘 ${diffDays} 天 / 到期日: ${item.expiryDate})`,
              severity: 'orange',
              remainingDays: diffDays
            });
          }
        }
      });

      return {
        red: redAlerts,
        orange: orangeAlerts
      };
    },

    // Generate To-Do Tasks recommendation from warnings
    generateTodos(alerts) {
      const todos = [];

      // Add Red Alerts tasks first
      alerts.red.forEach(alert => {
        if (alert.type === 'expired') {
          todos.push({
            id: `todo-exp-${alert.item.id}`,
            itemId: alert.item.id,
            type: 'clean-expired',
            title: `提醒清理過期品：「${alert.item.title}」`,
            subtitle: `此物品已過期 ${alert.overdueDays} 天，請儘速清倉處理。`,
            actionLabel: '一鍵清空',
            actionType: 'clear-stock'
          });
        } else if (alert.type === 'stock-out') {
          todos.push({
            id: `todo-stock-${alert.item.id}`,
            itemId: alert.item.id,
            type: 'restock',
            title: `提醒採購補貨：「${alert.item.title}」`,
            subtitle: '目前庫存量為零，請加入採購清單。',
            actionLabel: '開啟編輯',
            actionType: 'edit-item'
          });
        }
      });

      // Add Orange Alerts tasks next
      alerts.orange.forEach(alert => {
        if (alert.type === 'stock-low') {
          todos.push({
            id: `todo-low-${alert.item.id}`,
            itemId: alert.item.id,
            type: 'restock-warning',
            title: `注意庫存偏低：「${alert.item.title}」`,
            subtitle: `目前剩餘 ${alert.item.stock} 件，已低於警戒值。`,
            actionLabel: '補貨 1 件',
            actionType: 'quick-restock'
          });
        } else if (alert.type === 'expiring') {
          todos.push({
            id: `todo-warn-${alert.item.id}`,
            itemId: alert.item.id,
            type: 'consume-fast',
            title: `注意即將過期：「${alert.item.title}」`,
            subtitle: `剩餘 ${alert.remainingDays} 天到期，請優先消耗使用。`,
            actionLabel: '消耗 1 件',
            actionType: 'quick-consume'
          });
        }
      });

      return todos;
    },

    // Process recent logs
    getRecentActivities(history, items, categories) {
      // Sort history by date desc or id desc, pick last 4
      const recent = [...history]
        .sort((a, b) => b.id.localeCompare(a.id))
        .slice(0, 4);

      return recent.map(act => {
        const item = items.find(i => i.id === act.itemId) || { title: '未命名物品', categoryId: 'cat-daily' };
        const cat = categories.find(c => c.id === item.categoryId) || { name: '日用品', color: '#6b7280' };

        return {
          id: act.id,
          itemId: act.itemId,
          title: item.title,
          action: act.action, // 'add' or 'consume'
          qty: act.qty,
          date: act.date,
          categoryName: cat.name,
          categoryColor: cat.color
        };
      });
    },

    // Render Alerts Area HTML
    renderAlertsHTML(alerts) {
      const allAlerts = [...alerts.red, ...alerts.orange];
      if (allAlerts.length === 0) {
        return `
          <div class="empty-state" style="padding: 30px; border: none; background: none;">
            <i data-lucide="check-circle" style="color: var(--success-green); width: 32px; height: 32px;"></i>
            <h3 style="font-size: 0.95rem; margin-top: 4px;">收納空間一切正常</h3>
            <p style="font-size: 0.8rem;">沒有發現已過期或庫存短缺的品項。</p>
          </div>
        `;
      }

      return allAlerts.map(alert => {
        const labelClass = alert.severity === 'red' ? 'red' : 'orange';
        const badgeText = alert.type === 'expired' ? '已過期' : 
                          alert.type === 'expiring' ? '即將到期' :
                          alert.type === 'stock-out' ? '無庫存' : '低庫存';

        return `
          <div class="alert-item-row">
            <div class="alert-item-left">
              <span class="alert-item-label ${labelClass}">${badgeText}</span>
              <div>
                <span class="alert-item-name clickable-item" data-id="${alert.item.id}">${alert.item.title}</span>
                <span class="alert-item-desc" style="display: block; margin-top: 2px;">${alert.message}</span>
              </div>
            </div>
            <div class="alert-item-right">
              ${alert.item.stock > 0 ? `
                <button class="btn-quick-consume quick-consume-one" data-id="${alert.item.id}" title="消耗 1 件">
                  <i data-lucide="minus"></i>
                </button>
              ` : `
                <button class="btn-quick-consume quick-restock-one" data-id="${alert.item.id}" title="補貨 1 件">
                  <i data-lucide="plus"></i>
                </button>
              `}
            </div>
          </div>
        `;
      }).join('');
    },

    // Render To-Do List HTML
    renderTodosHTML(todos) {
      if (todos.length === 0) {
        return `
          <div class="empty-state" style="padding: 30px; border: none; background: none;">
            <p style="font-size: 0.85rem; color: var(--text-secondary);">目前空間井然有序，無推薦待辦事項。</p>
          </div>
        `;
      }

      return todos.map(todo => {
        return `
          <div class="todo-item" id="${todo.id}">
            <div class="todo-item-info">
              <input type="checkbox" class="todo-checkbox" data-todo-id="${todo.id}" data-item-id="${todo.itemId}" data-action="${todo.actionType}">
              <div class="todo-item-text">
                <span class="todo-title">${todo.title}</span>
                <span class="todo-subtitle">${todo.subtitle}</span>
              </div>
            </div>
            <div class="todo-actions">
              <button class="btn btn-secondary btn-sm todo-action-trigger" data-todo-id="${todo.id}" data-item-id="${todo.itemId}" data-action="${todo.actionType}">
                ${todo.actionLabel}
              </button>
            </div>
          </div>
        `;
      }).join('');
    },

    // Render Activity Log HTML
    renderRecentActivitiesHTML(activities) {
      if (activities.length === 0) {
        return `
          <div class="empty-state" style="padding: 30px; border: none; background: none;">
            <p style="font-size: 0.85rem; color: var(--text-secondary);">尚無物品進出庫異動紀錄。</p>
          </div>
        `;
      }

      return activities.map(act => {
        const isAdd = act.action === 'add';
        const actionBadge = isAdd ? '<span class="activity-badge add">入庫</span>' : '<span class="activity-badge consume">消耗</span>';
        
        return `
          <div class="activity-item">
            <div class="activity-item-info">
              <span class="category-badge-circle" style="background-color: ${act.categoryColor}; width: 10px; height: 10px;" title="${act.categoryName}"></span>
              <div>
                <span class="activity-title clickable-item" data-id="${act.itemId}">${act.title}</span>
                <span class="activity-meta" style="display: block; margin-top: 2px;">數量: ${act.qty} 件 · 日期: ${act.date}</span>
              </div>
            </div>
            <div>
              ${actionBadge}
            </div>
          </div>
        `;
      }).join('');
    },

    // Wire up events
    bindEvents() {
      // 1. Click items name to open item modal
      document.querySelectorAll('.clickable-item').forEach(el => {
        el.addEventListener('click', (e) => {
          const itemId = el.getAttribute('data-id');
          if (itemId && typeof window.App.openItemModal === 'function') {
            window.App.openItemModal(itemId);
          }
        });
      });

      // 2. Alert consume minus button
      document.querySelectorAll('.quick-consume-one').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const itemId = btn.getAttribute('data-id');
          const item = window.AppState.getItemById(itemId);
          if (item) {
            const newQty = Math.max(0, item.stock - 1);
            window.AppState.updateStock(itemId, newQty);
            window.showToast(`已成功消耗 1 件：「${item.title}」`, 'success');
          }
        });
      });

      // 3. Alert restock plus button
      document.querySelectorAll('.quick-restock-one').forEach(btn => {
        btn.addEventListener('click', (e) => {
          const itemId = btn.getAttribute('data-id');
          const item = window.AppState.getItemById(itemId);
          if (item) {
            const newQty = item.stock + 1;
            window.AppState.updateStock(itemId, newQty);
            window.showToast(`已補貨 1 件：「${item.title}」`, 'success');
          }
        });
      });

      // 4. Quick Log Category click
      document.querySelectorAll('.btn-quick-log-cat').forEach(btn => {
        btn.addEventListener('click', () => {
          const catId = btn.getAttribute('data-cat');
          // Redirect to Inventory and open creation Modal pre-selecting category
          window.location.hash = '#inventory';
          setTimeout(() => {
            if (typeof window.App.openItemModal === 'function') {
              window.App.openItemModal(null, catId);
            }
          }, 50);
        });
      });

      // 5. To-Do Action button triggers
      const handleTodoAction = (itemId, actionType, todoId) => {
        const item = window.AppState.getItemById(itemId);
        if (!item && actionType !== 'edit-item') return;

        if (actionType === 'clear-stock') {
          // Clear stock to 0
          window.AppState.updateStock(itemId, 0);
          window.showToast(`已清理過期品：「${item.title}」`, 'success');
        } else if (actionType === 'quick-restock') {
          // Increment stock
          window.AppState.updateStock(itemId, item.stock + 1);
          window.showToast(`已快速補貨 1 件：「${item.title}」`, 'success');
        } else if (actionType === 'quick-consume') {
          // Decrement stock
          window.AppState.updateStock(itemId, Math.max(0, item.stock - 1));
          window.showToast(`已消耗 1 件即期品：「${item.title}」`, 'success');
        } else if (actionType === 'edit-item') {
          // Open edit item modal
          if (typeof window.App.openItemModal === 'function') {
            window.App.openItemModal(itemId);
          }
        }
      };

      document.querySelectorAll('.todo-action-trigger').forEach(btn => {
        btn.addEventListener('click', () => {
          const itemId = btn.getAttribute('data-item-id');
          const action = btn.getAttribute('data-action');
          const todoId = btn.getAttribute('data-todo-id');
          handleTodoAction(itemId, action, todoId);
        });
      });

      // 6. To-Do Checkbox click
      document.querySelectorAll('.todo-checkbox').forEach(chk => {
        chk.addEventListener('change', () => {
          if (chk.checked) {
            const itemId = chk.getAttribute('data-item-id');
            const action = chk.getAttribute('data-action');
            const todoId = chk.getAttribute('data-todo-id');
            
            // Add a visual slash/fade out
            const parentTodo = document.getElementById(todoId);
            if (parentTodo) {
              parentTodo.style.opacity = '0.4';
              parentTodo.style.textDecoration = 'line-through';
              
              setTimeout(() => {
                handleTodoAction(itemId, action, todoId);
              }, 400);
            }
          }
        });
      });
    }
  };

  // Expose View
  window.App.Views.Dashboard = Dashboard;
})();
