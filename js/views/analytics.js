/**
 * Storage & Item Management System - Analytics & Accounting View Component
 * Renders statistical figures and generates high-performance HTML5 Canvas graphs offline.
 */

(function() {
  window.App = window.App || {};
  window.App.Views = window.App.Views || {};

  let currentChartRange = 'week'; // 'week', 'month', 'halfyear', 'year'

  const Analytics = {
    render() {
      const container = document.getElementById('view-analytics');
      if (!container) return;

      const items = window.AppState.getItems();
      const history = window.AppState.getHistory();

      // 1. Calculate assets & accounting figures
      const stats = this.calculateStats(items);

      // 2. Generate HTML layout
      container.innerHTML = `
        <!-- Stats Widgets row -->
        <div class="analytics-stats-grid">
          <div class="card">
            <span class="form-label" style="margin-bottom:0;">總庫存估值</span>
            <div class="stat-num">$${stats.totalValue.toLocaleString()}</div>
            <span class="stat-trend">目前所有在庫品折合金額</span>
          </div>
          
          <div class="card">
            <span class="form-label" style="margin-bottom:0;">平均物品單價</span>
            <div class="stat-num">$${stats.avgPrice.toLocaleString()}</div>
            <span class="stat-trend">有填寫單價項目的平均值</span>
          </div>

          <div class="card" style="border-color: ${stats.expiredLoss > 0 ? 'var(--danger-red)' : 'var(--border-color)'};">
            <span class="form-label" style="margin-bottom:0; color: ${stats.expiredLoss > 0 ? 'var(--danger-red)' : 'var(--text-secondary)'};">已過期品損耗</span>
            <div class="stat-num" style="color: ${stats.expiredLoss > 0 ? 'var(--danger-red)' : 'inherit'};">$${stats.expiredLoss.toLocaleString()}</div>
            <span class="stat-trend" style="color: ${stats.expiredLoss > 0 ? 'var(--danger-red)' : 'inherit'};">在庫過期食品/物品估值</span>
          </div>

          <div class="card">
            <span class="form-label" style="margin-bottom:0;">收納物品總數</span>
            <div class="stat-num">${stats.totalStock.toLocaleString()}</div>
            <span class="stat-trend">全站在庫物品庫存加總</span>
          </div>
        </div>

        <!-- Section 2: Consumption Visual Line Chart -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">
              <i data-lucide="line-chart"></i>
              <span>物品增加與消耗統計</span>
            </h3>
            <div class="btn-group">
              <button class="btn-group-item ${currentChartRange === 'week' ? 'active' : ''}" data-range="week">近一週</button>
              <button class="btn-group-item ${currentChartRange === 'month' ? 'active' : ''}" data-range="month">近一個月</button>
              <button class="btn-group-item ${currentChartRange === 'halfyear' ? 'active' : ''}" data-range="halfyear">近半年</button>
              <button class="btn-group-item ${currentChartRange === 'year' ? 'active' : ''}" data-range="year">近一年</button>
            </div>
          </div>
          <div class="chart-canvas-container">
            <canvas id="analytics-canvas" height="260"></canvas>
          </div>
        </div>

        <!-- Section 3: Ledger stream -->
        <div class="card">
          <div class="card-header">
            <h3 class="card-title">
              <i data-lucide="receipt"></i>
              <span>收納收支流水帳</span>
            </h3>
          </div>
          <div class="ledger-table-container table-responsive-wrapper">
            <table class="ledger-table">
              <thead>
                <tr>
                  <th>日期</th>
                  <th>異動品項</th>
                  <th>類型</th>
                  <th>異動數量</th>
                  <th>單價</th>
                  <th>折合小計</th>
                </tr>
              </thead>
              <tbody>
                ${this.renderLedgerHTML(history, items)}
              </tbody>
            </table>
          </div>
        </div>
      `;

      // Draw chart on canvas
      this.drawChart(history);

      // Bind timeframe clicks
      this.bindEvents(history);
      lucide.createIcons();
    },

    // Compute basic math
    calculateStats(items) {
      let totalValue = 0;
      let totalStock = 0;
      
      let priceCount = 0;
      let priceSum = 0;

      let expiredLoss = 0;

      const today = new Date();
      today.setHours(0,0,0,0);

      items.forEach(item => {
        totalStock += item.stock;
        totalValue += (item.price * item.stock);

        if (item.price > 0) {
          priceCount++;
          priceSum += item.price;
        }

        // Calculate expired items loss
        if (item.expiryDate && item.expiryAlert) {
          const exp = new Date(item.expiryDate);
          exp.setHours(0,0,0,0);
          if (exp.getTime() < today.getTime()) {
            expiredLoss += (item.price * item.stock);
          }
        }
      });

      const avgPrice = priceCount > 0 ? Math.round(priceSum / priceCount) : 0;

      return {
        totalValue,
        totalStock,
        avgPrice,
        expiredLoss
      };
    },

    // Render bookkeeping table rows
    renderLedgerHTML(history, items) {
      if (history.length === 0) {
        return `
          <tr>
            <td colspan="6" style="text-align: center; color: var(--text-muted); padding: 30px;">
              目前尚無進出庫異動帳目紀錄。
            </td>
          </tr>
        `;
      }

      // Sort history logs by date desc
      const sortedHistory = [...history].sort((a, b) => b.id.localeCompare(a.id));

      return sortedHistory.map(act => {
        const item = items.find(i => i.id === act.itemId) || { title: '已刪除物品', price: 0 };
        const isAdd = act.action === 'add';
        const typeBadge = isAdd ? 
          '<span class="activity-badge add">入庫</span>' : 
          '<span class="activity-badge consume" style="background-color:rgba(239,68,68,0.1); color:var(--danger-red);">消耗</span>';

        const subtotal = item.price * act.qty;

        return `
          <tr>
            <td style="font-family: monospace;">${act.date}</td>
            <td style="font-weight: 500;">${item.title}</td>
            <td>${typeBadge}</td>
            <td>${act.qty} 件</td>
            <td>$${item.price.toLocaleString()}</td>
            <td style="font-weight: 600; color: ${isAdd ? 'var(--text-primary)' : 'var(--text-secondary)'}">
              ${isAdd ? '+' : '-'}$${subtotal.toLocaleString()}
            </td>
          </tr>
        `;
      }).join('');
    },

    // Parse timeframe and draw Canvas Line Chart
    drawChart(history) {
      const canvas = document.getElementById('analytics-canvas');
      if (!canvas) return;

      const ctx = canvas.getContext('2d');
      const dpr = window.devicePixelRatio || 1;
      
      // Handle responsive width scaling
      let width = canvas.parentElement.clientWidth;
      if (width < 520) {
        width = 520;
      }
      const height = 260;
      
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      ctx.scale(dpr, dpr);

      // Group dates based on range selection
      const dataPoints = this.prepareChartData(history);
      
      if (dataPoints.labels.length === 0) {
        ctx.fillStyle = '#9ca3af';
        ctx.font = '14px Outfit';
        ctx.textAlign = 'center';
        ctx.fillText('無足夠歷史異動數據繪製圖表', width / 2, height / 2);
        return;
      }

      // Chart Padding Layout definitions
      const padding = { top: 40, right: 30, bottom: 40, left: 50 };
      const graphWidth = width - padding.left - padding.right;
      const graphHeight = height - padding.top - padding.bottom;

      // Find max Y values for automatic scale sizing
      const maxVal = Math.max(
        ...dataPoints.addQty,
        ...dataPoints.consumeQty,
        4 // Minimum ceiling
      );
      const roundedMaxVal = Math.ceil(maxVal / 5) * 5;

      // Detect dark / light mode colors
      const isDark = document.body.classList.contains('dark-mode');
      const gridColor = isDark ? '#27272a' : '#e2e8f0';
      const labelColor = isDark ? '#9ca3af' : '#475569';
      const addLineColor = isDark ? '#ffffff' : '#0f172a';
      const consumeLineColor = '#ef4444'; // Muted red for warning/spend

      // 1. Draw Grid lines and Y ticks
      ctx.strokeStyle = gridColor;
      ctx.lineWidth = 1;
      ctx.fillStyle = labelColor;
      ctx.font = '11px monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';

      const yTicks = 5;
      for (let i = 0; i <= yTicks; i++) {
        const val = Math.round((roundedMaxVal / yTicks) * i);
        const y = padding.top + graphHeight - (i * (graphHeight / yTicks));
        
        // Grid Line
        ctx.beginPath();
        ctx.moveTo(padding.left, y);
        ctx.lineTo(width - padding.right, y);
        ctx.stroke();

        // Label
        ctx.fillText(val + ' 件', padding.left - 12, y);
      }

      // 2. Draw X-axis labels
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const xLen = dataPoints.labels.length;
      const stepX = graphWidth / Math.max(xLen - 1, 1);

      dataPoints.labels.forEach((label, idx) => {
        const x = padding.left + (idx * stepX);
        ctx.fillText(label, x, padding.top + graphHeight + 12);
        
        // Tick mark
        ctx.beginPath();
        ctx.moveTo(x, padding.top + graphHeight);
        ctx.lineTo(x, padding.top + graphHeight + 4);
        ctx.strokeStyle = gridColor;
        ctx.stroke();
      });

      // 3. Draw Lines & Points Helper
      const drawLine = (yData, color, isDashed = false) => {
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.5;
        if (isDashed) {
          ctx.setLineDash([4, 4]);
        } else {
          ctx.setLineDash([]);
        }

        yData.forEach((val, idx) => {
          const x = padding.left + (idx * stepX);
          const y = padding.top + graphHeight - ((val / roundedMaxVal) * graphHeight);
          
          if (idx === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        });
        ctx.stroke();

        // Draw Dot points on line
        ctx.setLineDash([]);
        yData.forEach((val, idx) => {
          const x = padding.left + (idx * stepX);
          const y = padding.top + graphHeight - ((val / roundedMaxVal) * graphHeight);
          
          ctx.beginPath();
          ctx.arc(x, y, 4, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
          
          // Outer shell ring
          ctx.beginPath();
          ctx.arc(x, y, 6, 0, Math.PI * 2);
          ctx.strokeStyle = isDark ? '#141416' : '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        });
      };

      // Draw Additions line (White/Black)
      drawLine(dataPoints.addQty, addLineColor, false);
      
      // Draw Consumption line (Red, dotted)
      drawLine(dataPoints.consumeQty, consumeLineColor, true);

      // Reset Line Dash for other draw calls
      ctx.setLineDash([]);

      // 4. Draw legend badges
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      
      // Legend 1: Added
      ctx.fillStyle = addLineColor;
      ctx.beginPath();
      ctx.arc(padding.left + 5, 20, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = labelColor;
      ctx.fillText('入庫物品數量', padding.left + 15, 20);

      // Legend 2: Consumed
      ctx.fillStyle = consumeLineColor;
      ctx.beginPath();
      ctx.arc(padding.left + 125, 20, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = labelColor;
      ctx.fillText('消耗物品數量 (即期/正常)', padding.left + 135, 20);
    },

    // Groups values from transaction logs based on selected interval
    prepareChartData(history) {
      const today = new Date('2026-06-24T12:00:00'); // Lock base reference
      
      const labels = [];
      const addQty = [];
      const consumeQty = [];

      if (currentChartRange === 'week') {
        // Last 7 Days (e.g. 6-18 to 6-24)
        for (let i = 6; i >= 0; i--) {
          const d = new Date(today);
          d.setDate(d.getDate() - i);
          const dateStr = d.toISOString().split('T')[0];
          
          // Formats simple "6/24" representation
          labels.push(`${d.getMonth() + 1}/${d.getDate()}`);

          // Filter quantities matching date
          const dayLogs = history.filter(h => h.date === dateStr);
          const addSum = dayLogs.filter(h => h.action === 'add').reduce((sum, h) => sum + h.qty, 0);
          const consumeSum = dayLogs.filter(h => h.action === 'consume').reduce((sum, h) => sum + h.qty, 0);

          addQty.push(addSum);
          consumeQty.push(consumeSum);
        }
      } else if (currentChartRange === 'month') {
        // Last 30 Days: grouped into 6 nodes of 5-day intervals
        for (let i = 5; i >= 0; i--) {
          const dStart = new Date(today);
          dStart.setDate(dStart.getDate() - (i * 5) - 4);
          const dEnd = new Date(today);
          dEnd.setDate(dEnd.getDate() - (i * 5));

          labels.push(`${dStart.getMonth() + 1}/${dStart.getDate()}-${dEnd.getDate()}`);

          let addSum = 0;
          let consumeSum = 0;

          // Loop interval
          for (let j = 0; j < 5; j++) {
            const currentDay = new Date(dStart);
            currentDay.setDate(currentDay.getDate() + j);
            const dateStr = currentDay.toISOString().split('T')[0];

            const dayLogs = history.filter(h => h.date === dateStr);
            addSum += dayLogs.filter(h => h.action === 'add').reduce((sum, h) => sum + h.qty, 0);
            consumeSum += dayLogs.filter(h => h.action === 'consume').reduce((sum, h) => sum + h.qty, 0);
          }

          addQty.push(addSum);
          consumeQty.push(consumeSum);
        }
      } else if (currentChartRange === 'halfyear') {
        // Last 6 months
        for (let i = 5; i >= 0; i--) {
          const d = new Date(today);
          d.setMonth(d.getMonth() - i);
          const y = d.getFullYear();
          const m = d.getMonth(); // 0-11

          labels.push(`${m + 1}月`);

          // Match logs inside this year/month
          const monthLogs = history.filter(h => {
            const logParts = h.date.split('-');
            return Number(logParts[0]) === y && Number(logParts[1]) === (m + 1);
          });

          const addSum = monthLogs.filter(h => h.action === 'add').reduce((sum, h) => sum + h.qty, 0);
          const consumeSum = monthLogs.filter(h => h.action === 'consume').reduce((sum, h) => sum + h.qty, 0);

          addQty.push(addSum);
          consumeQty.push(consumeSum);
        }
      } else if (currentChartRange === 'year') {
        // Last 12 months (Grouped by two months or single months)
        // For simplicity: group by single months
        for (let i = 11; i >= 0; i--) {
          const d = new Date(today);
          d.setMonth(d.getMonth() - i);
          const y = d.getFullYear();
          const m = d.getMonth();

          labels.push(`${m + 1}月`);

          const monthLogs = history.filter(h => {
            const logParts = h.date.split('-');
            return Number(logParts[0]) === y && Number(logParts[1]) === (m + 1);
          });

          const addSum = monthLogs.filter(h => h.action === 'add').reduce((sum, h) => sum + h.qty, 0);
          const consumeSum = monthLogs.filter(h => h.action === 'consume').reduce((sum, h) => sum + h.qty, 0);

          addQty.push(addSum);
          consumeQty.push(consumeSum);
        }
      }

      return { labels, addQty, consumeQty };
    },

    // Bind event listeners
    bindEvents(history) {
      document.querySelectorAll('.btn-group-item').forEach(btn => {
        btn.addEventListener('click', () => {
          currentChartRange = btn.getAttribute('data-range');
          
          // Re-toggle buttons and redraw
          document.querySelectorAll('.btn-group-item').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          
          this.drawChart(history);
        });
      });

      // Redraw canvas on window resize to ensure fluid responsive layouts
      const handleResize = () => {
        if (window.location.hash === '#analytics') {
          this.drawChart(history);
        }
      };
      window.removeEventListener('resize', handleResize);
      window.addEventListener('resize', handleResize);
    }
  };

  window.App.Views.Analytics = Analytics;
})();
