App({
  globalData: {
    userInfo: null,
    settings: {
      localOnly: true,
      weeklyReport: false,
      sosReminder: true
    },
    userGoal: null,
    isFirstLaunch: true,
    recentChips: ['害怕做不好', '不知从哪开始', '其实不想做'],
    microModes: [],
    toolboxItems: [],
    weeklyData: {
      triggers: [],
      effectiveMethods: [],
      trends: {}
    }
  },

  onLaunch: function () {
    // 检查是否首次启动
    const launchStatus = wx.getStorageSync('hasLaunched');
    if (launchStatus) {
      this.globalData.isFirstLaunch = false;
    }

    // 加载用户设置
    this.loadUserSettings();
    
    // 初始化埋点系统
    this.initAnalytics();

    // 敏感词检测初始化
    this.initSafetyCheck();
  },

  onShow: function (options) {
    // 应用进入前台
    this.trackEvent('app_foreground');
  },

  onHide: function () {
    // 应用进入后台
    this.trackEvent('app_background');
  },

  // 加载用户设置
  loadUserSettings: function() {
    try {
      const settings = wx.getStorageSync('userSettings');
      const userGoal = wx.getStorageSync('userGoal');
      const recentChips = wx.getStorageSync('recentChips');
      const microModes = wx.getStorageSync('microModes');
      const toolboxItems = wx.getStorageSync('toolboxItems');

      if (settings) this.globalData.settings = settings;
      if (userGoal) this.globalData.userGoal = userGoal;
      if (recentChips) this.globalData.recentChips = recentChips;
      if (microModes) this.globalData.microModes = microModes;
      if (toolboxItems) this.globalData.toolboxItems = toolboxItems;
    } catch (e) {
      console.error('加载用户设置失败:', e);
    }
  },

  // 保存用户设置
  saveUserSettings: function() {
    try {
      wx.setStorageSync('userSettings', this.globalData.settings);
      wx.setStorageSync('userGoal', this.globalData.userGoal);
      wx.setStorageSync('recentChips', this.globalData.recentChips);
      wx.setStorageSync('microModes', this.globalData.microModes);
      wx.setStorageSync('toolboxItems', this.globalData.toolboxItems);
    } catch (e) {
      console.error('保存用户设置失败:', e);
    }
  },

  // 埋点系统
  initAnalytics: function() {
    this.analytics = {
      events: [],
      sessionStart: Date.now()
    };
  },

  trackEvent: function(eventName, params = {}) {
    const event = {
      name: eventName,
      params: params,
      timestamp: Date.now(),
      sessionId: this.analytics.sessionStart
    };
    
    this.analytics.events.push(event);
    
    // 只保存统计数据，不保存敏感原文
    if (this.globalData.settings.localOnly) {
      try {
        const existingEvents = wx.getStorageSync('analyticsEvents') || [];
        existingEvents.push(event);
        wx.setStorageSync('analyticsEvents', existingEvents);
      } catch (e) {
        console.error('保存埋点数据失败:', e);
      }
    }
  },

  // 敏感词检测初始化
  initSafetyCheck: function() {
    this.sensitiveWords = [
      '自杀', '轻生', '想死', '不想活', '结束生命',
      '伤害自己', '割腕', '跳楼', '吃药', '安眠药'
    ];
  },

  // 敏感词检测
  checkSafetyWords: function(text) {
    if (!text || typeof text !== 'string') return false;
    
    const lowerText = text.toLowerCase();
    return this.sensitiveWords.some(word => lowerText.includes(word));
  },

  // 生成微模式卡
  createMicroMode: function(type, trigger, thought) {
    const microMode = {
      id: Date.now(),
      title: `拖延｜${type}`,
      trigger: trigger,
      thought: thought,
      createdAt: new Date().toISOString(),
      usageCount: 0
    };

    this.globalData.microModes.unshift(microMode);
    if (this.globalData.microModes.length > 10) {
      this.globalData.microModes = this.globalData.microModes.slice(0, 10);
    }

    this.saveUserSettings();
    this.trackEvent('micromode_create', { type, trigger });
    
    return microMode;
  },

  // 添加工具卡到工具箱
  addToToolbox: function(tool) {
    const existingIndex = this.globalData.toolboxItems.findIndex(item => item.id === tool.id);
    
    if (existingIndex >= 0) {
      this.globalData.toolboxItems[existingIndex] = tool;
    } else {
      this.globalData.toolboxItems.unshift(tool);
    }

    this.saveUserSettings();
    this.trackEvent('tool_add_toolbox', { toolId: tool.id });
  }
})
