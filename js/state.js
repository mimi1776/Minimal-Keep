/**
 * Storage & Item Management System - Global State Controller
 * Manages database, localStorage sync, event subscriptions, and import/export algorithms.
 */

(function() {
  // Initialize Global App Namespace
  window.App = window.App || {};
  window.App.Views = window.App.Views || {};

  const LOCAL_STORAGE_KEY = 'storage_manager_state';

  // Default Categories Configuration
  const defaultCategories = [
    { id: 'cat-home', name: '居家用品', parentId: null, icon: 'home', color: '#3b82f6' },
    { id: 'cat-clean', name: '清潔用品', parentId: null, icon: 'sparkles', color: '#10b981' },
    { id: 'cat-daily', name: '日用品', parentId: null, icon: 'box', color: '#6b7280' },
    { id: 'cat-food', name: '食糧點心', parentId: null, icon: 'coffee', color: '#f59e0b' },
    { id: 'cat-tools', name: '工具零件', parentId: null, icon: 'wrench', color: '#8b5cf6' },
    { id: 'cat-pets', name: '寵物用品', parentId: null, icon: 'heart', color: '#ec4899' },
    { id: 'cat-collect', name: '喜好收藏', parentId: null, icon: 'heart', color: '#ef4444' },
    // Multi-level Categories
    { id: 'cat-collect-figures', name: '公仔', parentId: 'cat-collect', icon: 'heart', color: '#ef4444' },
    { id: 'cat-collect-figures-brand', name: 'POP MART', parentId: 'cat-collect-figures', icon: 'heart', color: '#ef4444' },
    { id: 'cat-collect-figures-brand-series', name: 'SKULLPANDA', parentId: 'cat-collect-figures-brand', icon: 'heart', color: '#ef4444' }
  ];

  // Helper helper date generators relative to today: 2026-06-24
  const dateStr = (offsetDays) => {
    const d = new Date('2026-06-24T12:00:00');
    d.setDate(d.getDate() + offsetDays);
    return d.toISOString().split('T')[0];
  };

  // Default Bootstrap Items
  const defaultItems = [
    {
      id: 'item-1',
      title: '高鈣全脂鮮乳',
      description: '需冷藏，開啟後請儘速飲用完畢。',
      categoryId: 'cat-food',
      tags: ['乳製品', '早餐', '冷藏'],
      imageUrl: '',
      price: 95,
      createdAt: Date.now() - 50000000,
      productionDate: dateStr(-10),
      expiryDate: dateStr(-3), // Expired 3 days ago (Red Alert)
      stock: 1,
      expiryAlert: true,
      stockAlert: false,
      stockAlertThreshold: 1,
      customOrder: 0
    },
    {
      id: 'item-2',
      title: '法式蘇打餅乾',
      description: '原味起司鹹餅乾，下午茶點心。',
      categoryId: 'cat-food',
      tags: ['餅乾', '點心', '常溫'],
      imageUrl: '',
      price: 120,
      createdAt: Date.now() - 40000000,
      productionDate: dateStr(-30),
      expiryDate: dateStr(3), // Expiring in 3 days (Orange Alert)
      stock: 3,
      expiryAlert: true,
      stockAlert: false,
      stockAlertThreshold: 1,
      customOrder: 1
    },
    {
      id: 'item-3',
      title: '超柔三層抽取式衛生紙',
      description: '輕柔親膚，可溶於水。一箱60包。',
      categoryId: 'cat-daily',
      tags: ['紙品', '衛浴', '囤貨'],
      imageUrl: '',
      price: 880,
      createdAt: Date.now() - 30000000,
      productionDate: dateStr(-120),
      expiryDate: '',
      stock: 1, // Low stock (Orange Alert since alert threshold is 5)
      expiryAlert: false,
      stockAlert: true,
      stockAlertThreshold: 5,
      customOrder: 2
    },
    {
      id: 'item-4',
      title: '特厚防漏垃圾袋 (中)',
      description: '50張裝，加厚抗撕裂。',
      categoryId: 'cat-daily',
      tags: ['清潔', '消耗品'],
      imageUrl: '',
      price: 79,
      createdAt: Date.now() - 20000000,
      productionDate: dateStr(-90),
      expiryDate: '',
      stock: 0, // Out of stock (Red Alert)
      expiryAlert: false,
      stockAlert: true,
      stockAlertThreshold: 1,
      customOrder: 3
    },
    {
      id: 'item-5',
      title: '無痕貼強力掛鉤 (四入)',
      description: '免釘免鑽，適用磁磚及玻璃面。',
      categoryId: 'cat-home',
      tags: ['掛勾', '五金', '收納'],
      imageUrl: '',
      price: 150,
      createdAt: Date.now() - 10000000,
      productionDate: '',
      expiryDate: '',
      stock: 12,
      expiryAlert: false,
      stockAlert: false,
      stockAlertThreshold: 1,
      customOrder: 4
    },
    {
      id: 'item-6',
      title: 'SKULLPANDA 溫度系列公仔',
      description: '幸運抽中的隱藏款「暖意」，超級精緻。',
      categoryId: 'cat-collect-figures-brand-series',
      tags: ['潮流玩具', '盲盒', 'SKULLPANDA'],
      imageUrl: '',
      price: 350,
      createdAt: Date.now() - 5000000,
      productionDate: '',
      expiryDate: '',
      stock: 1,
      expiryAlert: false,
      stockAlert: false,
      stockAlertThreshold: 1,
      customOrder: 5
    }
  ];

  // Default Collection/Trophy Settings
  const defaultCollection = [
    { itemId: 'item-6', rating: 5, notes: '這是我人生中抽到的第一個盲盒隱藏款！非常有紀念意義。', order: 0 }
  ];

  // Default System Settings
  const defaultSettings = {
    theme: 'dark',
    stockAlertEnabled: true,
    expiryAlertEnabled: true,
    expiryAlertThresholdDays: 7
  };

  // State structure
  let state = {
    categories: [...defaultCategories],
    items: [...defaultItems],
    collection: [...defaultCollection],
    settings: { ...defaultSettings },
    history: [
      { id: 'h-1', itemId: 'item-1', action: 'add', qty: 1, date: dateStr(-10) },
      { id: 'h-2', itemId: 'item-2', action: 'add', qty: 3, date: dateStr(-30) },
      { id: 'h-3', itemId: 'item-3', action: 'add', qty: 1, date: dateStr(-120) },
      { id: 'h-4', itemId: 'item-4', action: 'add', qty: 2, date: dateStr(-90) },
      { id: 'h-5', itemId: 'item-4', action: 'consume', qty: 2, date: dateStr(-2) }, // Confirms trash bags consumed
      { id: 'h-6', itemId: 'item-5', action: 'add', qty: 12, date: dateStr(-5) },
      { id: 'h-7', itemId: 'item-6', action: 'add', qty: 1, date: dateStr(-1) }
    ]
  };

  // Subscribers pool
  const subscribers = [];

  // Barcode Presets Mapping for mocking scanner
  const barcodePresets = {
    '4710085121305': {
      title: '波爾茶 葡萄柚口味 580ml',
      description: '經典果茶飲料，開封後請冷藏。',
      categoryId: 'cat-food',
      tags: ['飲料', '茶', '常溫'],
      price: 25,
      stock: 6,
      expiryDate: dateStr(180), // 6 months shelf life
      expiryAlert: true
    },
    '4710123002917': {
      title: '黑人雙重薄荷牙膏 160g',
      description: '含天然薄荷精華，保持口氣清新。',
      categoryId: 'cat-clean',
      tags: ['盥洗', '牙膏', '日用品'],
      price: 99,
      stock: 2,
      expiryDate: dateStr(720), // 2 years shelf life
      expiryAlert: false
    },
    '6922572124567': {
      title: '晨光雙頭黑色馬克筆',
      description: '極細/粗雙頭，防水不褪色。',
      categoryId: 'cat-tools',
      tags: ['文具', '辦公', '馬克筆'],
      price: 15,
      stock: 5,
      expiryDate: '',
      expiryAlert: false
    },
    'MOCK_DUMMY_101': {
      title: '隨機備用 LED 節能燈泡 (12W)',
      description: 'E27接頭，白光，節能省電。',
      categoryId: 'cat-home',
      tags: ['五金', '燈具', '修繕'],
      price: 120,
      stock: 4,
      expiryDate: '',
      expiryAlert: false
    }
  };

  // Sync to/from LocalStorage
  function loadFromStorage() {
    try {
      const data = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (data) {
        const parsed = JSON.parse(data);
        state.categories = parsed.categories || [...defaultCategories];
        state.items = parsed.items || [...defaultItems];
        state.collection = parsed.collection || [...defaultCollection];
        state.settings = { ...defaultSettings, ...parsed.settings };
        state.history = parsed.history || [];
      } else {
        saveToStorage();
      }
    } catch (e) {
      console.error('Failed to load state from localStorage:', e);
    }
  }

  function saveToStorage() {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
      // Notify all subscribers
      subscribers.forEach(callback => callback());
    } catch (e) {
      console.error('Failed to save state to localStorage:', e);
    }
  }

  // Define AppState Object
  const AppState = {
    // Subscriber management
    subscribe(callback) {
      if (typeof callback === 'function') {
        subscribers.push(callback);
      }
    },

    // Initialize State
    init() {
      loadFromStorage();
    },

    // Categories
    getCategories() {
      return state.categories;
    },

    getCategoryById(id) {
      return state.categories.find(c => c.id === id);
    },

    addCategory(name, parentId, icon, color) {
      const newCat = {
        id: 'cat-' + Date.now(),
        name,
        parentId: parentId || null,
        icon: icon || 'box',
        color: color || '#6b7280'
      };
      state.categories.push(newCat);
      saveToStorage();
      return newCat;
    },

    updateCategory(id, name, parentId, icon, color) {
      const cat = state.categories.find(c => c.id === id);
      if (cat) {
        cat.name = name;
        cat.parentId = parentId || null;
        cat.icon = icon || 'box';
        cat.color = color || '#6b7280';
        saveToStorage();
      }
    },

    deleteCategory(id) {
      // Find subcategories recursively and delete them
      const getChildIds = (catId) => {
        let ids = [catId];
        state.categories.forEach(c => {
          if (c.parentId === catId) {
            ids = ids.concat(getChildIds(c.id));
          }
        });
        return ids;
      };

      const idsToDelete = getChildIds(id);

      // Reassign items in deleted categories to daily needs or keep them
      state.items.forEach(item => {
        if (idsToDelete.includes(item.categoryId)) {
          item.categoryId = 'cat-daily'; // Fallback to basic Category
        }
      });

      // Filter out deleted categories
      state.categories = state.categories.filter(c => !idsToDelete.includes(c.id));
      saveToStorage();
    },

    // Items (CRUD)
    getItems() {
      return state.items;
    },

    getItemById(id) {
      return state.items.find(i => i.id === id);
    },

    addItem(itemData) {
      const newItem = {
        id: 'item-' + Date.now(),
        title: itemData.title,
        description: itemData.description || '',
        categoryId: itemData.categoryId,
        tags: itemData.tags || [],
        imageUrl: itemData.imageUrl || '',
        price: itemData.price !== undefined ? Number(itemData.price) : 0,
        createdAt: Date.now(),
        productionDate: itemData.productionDate || '',
        expiryDate: itemData.expiryDate || '',
        stock: itemData.stock !== undefined ? Number(itemData.stock) : 1,
        expiryAlert: !!itemData.expiryAlert,
        stockAlert: !!itemData.stockAlert,
        stockAlertThreshold: itemData.stockAlertThreshold !== undefined ? Number(itemData.stockAlertThreshold) : 1,
        customOrder: state.items.length,
        barcode: itemData.barcode || ''
      };

      state.items.push(newItem);
      
      // Log history
      state.history.push({
        id: 'h-' + Date.now(),
        itemId: newItem.id,
        action: 'add',
        qty: newItem.stock,
        date: new Date().toISOString().split('T')[0]
      });

      saveToStorage();
      return newItem;
    },

    updateItem(id, itemData) {
      const item = state.items.find(i => i.id === id);
      if (item) {
        const oldStock = item.stock;
        
        item.title = itemData.title;
        item.description = itemData.description || '';
        item.categoryId = itemData.categoryId;
        item.tags = itemData.tags || [];
        if (itemData.imageUrl !== undefined) item.imageUrl = itemData.imageUrl;
        item.price = itemData.price !== undefined ? Number(itemData.price) : 0;
        item.productionDate = itemData.productionDate || '';
        item.expiryDate = itemData.expiryDate || '';
        item.stock = itemData.stock !== undefined ? Number(itemData.stock) : 0;
        item.expiryAlert = !!itemData.expiryAlert;
        item.stockAlert = !!itemData.stockAlert;
        item.stockAlertThreshold = itemData.stockAlertThreshold !== undefined ? Number(itemData.stockAlertThreshold) : 1;
        item.barcode = itemData.barcode || '';
        
        // Log changes in quantity
        const diff = item.stock - oldStock;
        if (diff !== 0) {
          state.history.push({
            id: 'h-' + Date.now(),
            itemId: item.id,
            action: diff > 0 ? 'add' : 'consume',
            qty: Math.abs(diff),
            date: new Date().toISOString().split('T')[0]
          });
        }

        saveToStorage();
        return item;
      }
      return null;
    },

    deleteItem(id) {
      state.items = state.items.filter(i => i.id !== id);
      // Clean up collection references
      state.collection = state.collection.filter(c => c.itemId !== id);
      saveToStorage();
    },

    updateStock(id, newQty) {
      const item = state.items.find(i => i.id === id);
      if (item) {
        const oldQty = item.stock;
        item.stock = Math.max(0, Number(newQty));
        
        const diff = item.stock - oldQty;
        if (diff !== 0) {
          state.history.push({
            id: 'h-' + Date.now(),
            itemId: item.id,
            action: diff > 0 ? 'add' : 'consume',
            qty: Math.abs(diff),
            date: new Date().toISOString().split('T')[0]
          });
          saveToStorage();
        }
      }
    },

    updateItemsOrder(idOrderArray) {
      // Re-assign customOrder based on Drag & Drop array list of IDs
      idOrderArray.forEach((id, idx) => {
        const item = state.items.find(i => i.id === id);
        if (item) {
          item.customOrder = idx;
        }
      });
      // Sort state.items internally
      state.items.sort((a, b) => a.customOrder - b.customOrder);
      saveToStorage();
    },

    // Batch Operations
    batchDelete(ids) {
      if (!Array.isArray(ids) || ids.length === 0) return;
      state.items = state.items.filter(item => !ids.includes(item.id));
      state.collection = state.collection.filter(col => !ids.includes(col.itemId));
      saveToStorage();
    },

    batchMoveCategory(ids, targetCategoryId) {
      if (!Array.isArray(ids) || ids.length === 0) return;
      state.items.forEach(item => {
        if (ids.includes(item.id)) {
          item.categoryId = targetCategoryId;
        }
      });
      saveToStorage();
    },

    batchAddTags(ids, tagsToAdd) {
      if (!Array.isArray(ids) || ids.length === 0 || !Array.isArray(tagsToAdd) || tagsToAdd.length === 0) return;
      state.items.forEach(item => {
        if (ids.includes(item.id)) {
          // Merge tags and unique them
          const merged = [...item.tags, ...tagsToAdd];
          item.tags = [...new Set(merged)];
        }
      });
      saveToStorage();
    },

    batchRemoveTags(ids, tagsToRemove) {
      if (!Array.isArray(ids) || ids.length === 0 || !Array.isArray(tagsToRemove) || tagsToRemove.length === 0) return;
      state.items.forEach(item => {
        if (ids.includes(item.id)) {
          item.tags = item.tags.filter(tag => !tagsToRemove.includes(tag));
        }
      });
      saveToStorage();
    },

    // Collection Customizer
    getCollection() {
      return state.collection;
    },

    toggleCollectionItem(itemId, isSelected, score = 5, notes = '') {
      const idx = state.collection.findIndex(c => c.itemId === itemId);
      if (isSelected && idx === -1) {
        state.collection.push({
          itemId,
          rating: Number(score),
          notes: notes,
          order: state.collection.length
        });
      } else if (!isSelected && idx !== -1) {
        state.collection.splice(idx, 1);
      }
      saveToStorage();
    },

    updateCollectionItem(itemId, score, notes) {
      const item = state.collection.find(c => c.itemId === itemId);
      if (item) {
        item.rating = Number(score);
        item.notes = notes;
        saveToStorage();
      }
    },

    updateCollectionOrder(itemIdOrderArray) {
      itemIdOrderArray.forEach((id, idx) => {
        const item = state.collection.find(c => c.itemId === id);
        if (item) {
          item.order = idx;
        }
      });
      state.collection.sort((a, b) => a.order - b.order);
      saveToStorage();
    },

    // Settings
    getSettings() {
      return state.settings;
    },

    updateSettings(newSettings) {
      state.settings = { ...state.settings, ...newSettings };
      saveToStorage();
    },

    // History & Consumption Logs
    getHistory() {
      return state.history;
    },

    // Database Reset
    resetDatabase() {
      state.categories = [...defaultCategories];
      state.items = [...defaultItems];
      state.collection = [...defaultCollection];
      state.settings = { ...defaultSettings };
      state.history = [
        { id: 'h-1', itemId: 'item-1', action: 'add', qty: 1, date: dateStr(-10) },
        { id: 'h-2', itemId: 'item-2', action: 'add', qty: 3, date: dateStr(-30) },
        { id: 'h-3', itemId: 'item-3', action: 'add', qty: 1, date: dateStr(-120) },
        { id: 'h-4', itemId: 'item-4', action: 'add', qty: 2, date: dateStr(-90) }
      ];
      saveToStorage();
    },

    clearDatabase() {
      state.categories = defaultCategories.filter(c => c.parentId === null); // Clear subcategories, keep primary
      state.items = [];
      state.collection = [];
      state.history = [];
      saveToStorage();
    },

    // Barcode mock scan values lookup
    queryBarcode(code) {
      return barcodePresets[code] || null;
    },

    // CSV Parse Utility (Supports quotation marks, escape commas)
    parseCSV(text) {
      let lines = [];
      let row = [""];
      let inQuotes = false;

      for (let i = 0; i < text.length; i++) {
        let c = text[i];
        let next = text[i+1];
        
        if (c === '"') {
          if (inQuotes && next === '"') {
            row[row.length - 1] += '"'; // Escaped quote
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (c === ',') {
          if (inQuotes) {
            row[row.length - 1] += c;
          } else {
            row.push("");
          }
        } else if (c === '\r' || c === '\n') {
          if (inQuotes) {
            row[row.length - 1] += c;
          } else {
            if (c === '\r' && next === '\n') {
              i++;
            }
            lines.push(row);
            row = [""];
          }
        } else {
          row[row.length - 1] += c;
        }
      }
      
      if (row.length > 1 || row[0] !== "") {
        lines.push(row);
      }

      return lines;
    },

    // Generate CSV string safe for spreadsheet imports (UTF-8 with BOM for Excel compliance)
    exportToCSV() {
      // Header matching key columns
      const headers = ['名稱', '物品簡介', '分類名稱', '標籤', '金額', '庫存數量', '生產日期', '有效日期', '到期提醒', '庫存提醒', '低庫存警戒值', '條碼'];
      
      let rows = [headers];

      state.items.forEach(item => {
        const cat = AppState.getCategoryById(item.categoryId);
        const catName = cat ? cat.name : '';
        const tagsStr = item.tags.join(',');
        
        const row = [
          item.title,
          item.description,
          catName,
          tagsStr,
          item.price,
          item.stock,
          item.productionDate || '',
          item.expiryDate || '',
          item.expiryAlert ? '是' : '否',
          item.stockAlert ? '是' : '否',
          item.stockAlertThreshold,
          item.barcode || ''
        ];
        rows.push(row);
      });

      // Escape quotes and commas in cells
      const csvContent = rows.map(r => r.map(cell => {
        const cellStr = String(cell);
        if (cellStr.includes(',') || cellStr.includes('"') || cellStr.includes('\n') || cellStr.includes('\r')) {
          return `"${cellStr.replace(/"/g, '""')}"`;
        }
        return cellStr;
      }).join(',')).join('\n');

      return "\ufeff" + csvContent; // Prepends UTF-8 BOM so Excel opens with traditional Chinese characters perfectly
    },

    // Export to pure JSON
    exportToJSON() {
      return JSON.stringify(state, null, 2);
    },

    // Import from uploaded CSV content
    importFromCSV(csvText) {
      try {
        const parsedRows = this.parseCSV(csvText);
        if (parsedRows.length <= 1) {
          throw new Error('CSV 檔案沒有足夠的資料列');
        }

        // Detect column positions from header row
        const headers = parsedRows[0].map(h => h.trim());
        const colMap = {
          title: headers.indexOf('名稱'),
          desc: headers.indexOf('物品簡介'),
          cat: headers.indexOf('分類名稱'),
          tags: headers.indexOf('標籤'),
          price: headers.indexOf('金額'),
          stock: headers.indexOf('庫存數量'),
          prodDate: headers.indexOf('生產日期'),
          expDate: headers.indexOf('有效日期'),
          expAlert: headers.indexOf('到期提醒'),
          stockAlert: headers.indexOf('庫存提醒'),
          threshold: headers.indexOf('低庫存警戒值'),
          barcode: headers.indexOf('條碼')
        };

        if (colMap.title === -1) {
          throw new Error('CSV 檔案缺少必填的「名稱」欄位');
        }

        let importCount = 0;
        
        // Loop through data rows (skip headers)
        for (let i = 1; i < parsedRows.length; i++) {
          const row = parsedRows[i];
          if (row.length === 0 || (row.length === 1 && row[0] === "")) continue; // skip blank rows

          const getValue = (key, defaultVal = '') => {
            const idx = colMap[key];
            return (idx !== undefined && idx !== -1 && row[idx]) ? row[idx].trim() : defaultVal;
          };

          const title = getValue('title');
          if (!title) continue; // Skip items without a name

          const description = getValue('desc');
          
          // Match category by name, or use default category "日用品"
          const catName = getValue('cat');
          let categoryId = 'cat-daily';
          if (catName) {
            const existingCat = state.categories.find(c => c.name.toLowerCase() === catName.toLowerCase());
            if (existingCat) {
              categoryId = existingCat.id;
            } else {
              // Automatically create the category if it doesn't exist
              const newCat = this.addCategory(catName, null, 'box', '#6b7280');
              categoryId = newCat.id;
            }
          }

          // Tags splitter
          const tagsVal = getValue('tags');
          const tags = tagsVal ? tagsVal.split(',').map(t => t.trim()).filter(t => t !== "") : [];

          // Numbers
          const price = Number(getValue('price', '0')) || 0;
          const stock = Number(getValue('stock', '1')) || 0;
          
          // Dates
          const productionDate = getValue('prodDate');
          const expiryDate = getValue('expDate');

          // Alerts toggles
          const expAlertVal = getValue('expAlert');
          const expiryAlert = (expAlertVal === '是' || expAlertVal === '1' || expAlertVal.toLowerCase() === 'true' || expAlertVal === 'y');
          
          const stockAlertVal = getValue('stockAlert');
          const stockAlert = (stockAlertVal === '是' || stockAlertVal === '1' || stockAlertVal.toLowerCase() === 'true' || stockAlertVal === 'y');

          const threshold = Number(getValue('threshold', '1')) || 1;
          const barcode = getValue('barcode');

          // Build item record
          const newItem = {
            id: 'item-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
            title,
            description,
            categoryId,
            tags,
            imageUrl: '',
            price,
            createdAt: Date.now(),
            productionDate,
            expiryDate,
            stock,
            expiryAlert,
            stockAlert,
            stockAlertThreshold: threshold,
            customOrder: state.items.length + importCount,
            barcode
          };

          state.items.push(newItem);

          // Log in history
          state.history.push({
            id: 'h-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
            itemId: newItem.id,
            action: 'add',
            qty: newItem.stock,
            date: new Date().toISOString().split('T')[0]
          });

          importCount++;
        }

        saveToStorage();
        return importCount;
      } catch (err) {
        console.error('Import CSV error:', err);
        throw err;
      }
    },

    // Import from raw JSON structure
    importFromJSON(jsonText) {
      try {
        const parsed = JSON.parse(jsonText);
        if (parsed.categories && parsed.items) {
          state.categories = parsed.categories;
          state.items = parsed.items;
          state.collection = parsed.collection || [];
          state.settings = { ...defaultSettings, ...parsed.settings };
          state.history = parsed.history || [];
          saveToStorage();
          return true;
        }
        return false;
      } catch (err) {
        console.error('Import JSON error:', err);
        throw err;
      }
    }
  };

  // Expose AppState globally
  window.AppState = AppState;
})();
