const app = getApp()

Page({
  data: {
    quickNote: '',
    allTools: [],
    pinnedTools: [],
    recentTools: [],
    categorizedTools: []
  },

  onLoad: function (options) {
    this.loadTools();
    app.trackEvent('toolbox_open');
  },

  onShow: function () {
    this.loadTools();
  },

  loadTools: function () {
    const tools = app.globalData.toolboxItems || [];
    const pinnedTools = tools.filter(tool => tool.pinned);
    const recentTools = tools.filter(tool => tool.lastUsed).slice(0, 5);
    
    // 按类型分组
    const categorizedTools = this.categorizeTools(tools);

    this.setData({
      allTools: tools,
      pinnedTools,
      recentTools,
      categorizedTools
    });
  },

  categorizeTools: function (tools) {
    const categories = {};
    
    tools.forEach(tool => {
      const category = tool.category || '其他';
      if (!categories[category]) {
        categories[category] = [];
      }
      categories[category].push(tool);
    });

    return Object.keys(categories).map(category => ({
      category,
      tools: categories[category]
    }));
  },

  onQuickNoteInput: function (e) {
    this.setData({ quickNote: e.detail.value });
  },

  sendQuickNote: function () {
    if (!this.data.quickNote.trim()) return;

    // 添加日期标签并保存快速笔记
    const note = {
      content: this.data.quickNote,
      timestamp: Date.now(),
      date: new Date().toLocaleDateString()
    };

    app.trackEvent('quicknote_add', { length: note.content.length });
    
    this.setData({ quickNote: '' });
    
    wx.showToast({
      title: '已保存',
      icon: 'success'
    });
  },

  quickVoiceRecord: function () {
    wx.navigateTo({
      url: '/pages/record/record?mode=voice&from=toolbox'
    });
  },

  useTool: function (e) {
    const tool = e.currentTarget.dataset.tool;
    
    // 更新使用时间
    tool.lastUsed = new Date().toLocaleDateString();
    app.saveUserSettings();
    
    app.trackEvent('tool_start', { toolId: tool.id });

    // 根据工具类型跳转
    if (tool.type === 'skill') {
      wx.navigateTo({
        url: `/pages/action/action?toolId=${tool.id}`
      });
    } else {
      wx.navigateTo({
        url: `/pages/breathing/breathing?from=toolbox`
      });
    }
  },

  goToAction: function () {
    wx.navigateTo({
      url: '/pages/action/action'
    });
  },

  goBack: function () {
    wx.navigateBack();
  }
})