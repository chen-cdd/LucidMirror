const app = getApp()

Page({
  data: {
    settings: {
      localOnly: true,
      weeklyReport: false,
      sosReminder: true
    },
    selectedGoal: null
  },

  onLoad: function (options) {
    // 埋点：进入引导页
    app.trackEvent('ob_start');
    
    // 检查是否从设置页进入
    if (options.from === 'settings') {
      // 从设置页进入，加载当前设置
      this.setData({
        settings: app.globalData.settings
      });
    }
  },

  onShow: function () {
    // 页面显示时的逻辑
  },

  // 切换仅本地保存
  onToggleLocal: function (e) {
    this.setData({
      'settings.localOnly': e.detail.value
    });
  },

  // 切换每周总结
  onToggleWeekly: function (e) {
    this.setData({
      'settings.weeklyReport': e.detail.value
    });
  },

  // 切换危机提醒
  onToggleSOS: function (e) {
    this.setData({
      'settings.sosReminder': e.detail.value
    });
  },

  // 选择目标
  selectGoal: function (e) {
    const goal = e.currentTarget.dataset.goal;
    this.setData({
      selectedGoal: goal
    });
    
    // 埋点：目标选择
    app.trackEvent('ob_goal_select', { goal: goal });
  },

  // 开始使用
  onStart: function () {
    if (!this.data.selectedGoal) {
      wx.showToast({
        title: '请选择一个目标',
        icon: 'none'
      });
      return;
    }

    // 保存设置和目标到全局状态
    app.globalData.settings = this.data.settings;
    app.globalData.userGoal = this.data.selectedGoal;
    
    // 保存到本地存储
    app.saveUserSettings();
    
    // 标记已完成引导
    wx.setStorageSync('hasLaunched', true);
    app.globalData.isFirstLaunch = false;
    
    // 埋点：完成引导
    app.trackEvent('ob_finish', { 
      goal: this.data.selectedGoal,
      settings: this.data.settings
    });

    // 跳转到镜面首页
    wx.redirectTo({
      url: '/pages/mirror/mirror'
    });
  },

  // 先看看（演示模式）
  onPreview: function () {
    // 埋点：预览模式
    app.trackEvent('ob_preview');
    
    // 进入演示模式的镜面首页
    wx.navigateTo({
      url: '/pages/mirror/mirror?mode=demo'
    });
  }
})