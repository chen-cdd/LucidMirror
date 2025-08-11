const app = getApp()

Page({
  data: {
    recentChips: [],
    microModes: [],
    settings: {},
    weeklyStats: {
      triggers: 0,
      effectiveRate: 0
    }
  },

  onLoad: function (options) {
    // 加载数据
    this.loadData();
    
    // 埋点：进入里世界
    app.trackEvent('inner_world_enter');
  },

  onShow: function () {
    // 页面显示时重新加载数据
    this.loadData();
  },

  // 加载页面数据
  loadData: function () {
    this.setData({
      recentChips: app.globalData.recentChips || ['害怕做不好', '不知从哪开始', '其实不想做'],
      microModes: (app.globalData.microModes || []).slice(0, 3), // 只显示最近3个
      settings: app.globalData.settings || {},
      weeklyStats: this.calculateWeeklyStats()
    });
  },

  // 计算周报统计
  calculateWeeklyStats: function () {
    const microModes = app.globalData.microModes || [];
    const toolboxItems = app.globalData.toolboxItems || [];
    
    // 简单统计逻辑
    const triggers = microModes.length;
    const effectiveTools = toolboxItems.filter(item => item.effectiveness > 0.5).length;
    const totalTools = toolboxItems.length;
    const effectiveRate = totalTools > 0 ? Math.round((effectiveTools / totalTools) * 100) : 0;

    return {
      triggers,
      effectiveRate
    };
  },

  // 返回镜面
  goBack: function () {
    wx.navigateBack();
  },

  // 打开工具箱
  openToolbox: function () {
    // 埋点：打开工具箱
    app.trackEvent('toolbox_open', { from: 'inner_world' });
    
    wx.navigateTo({
      url: '/pages/toolbox/toolbox'
    });
  },

  // 快速行动 - 随手记录
  quickRecord: function () {
    // 埋点：快速记录
    app.trackEvent('quick_action_record');
    
    wx.navigateTo({
      url: '/pages/record/record'
    });
  },

  // 快速行动 - 理清头绪
  quickExplore: function () {
    // 埋点：快速理清头绪
    app.trackEvent('quick_action_clarity');
    
    wx.navigateTo({
      url: '/pages/explore/explore'
    });
  },

  // 快速行动 - 给个办法
  quickAction: function () {
    // 埋点：快速给办法
    app.trackEvent('quick_action_action');
    
    wx.navigateTo({
      url: '/pages/action/action'
    });
  },

  // 选择感受标签
  selectChip: function (e) {
    const chip = e.currentTarget.dataset.chip;
    
    // 埋点：点击感受标签
    app.trackEvent('chip_click', { chip: chip });
    
    // 带着标签进入记录页面
    wx.navigateTo({
      url: `/pages/record/record?chip=${encodeURIComponent(chip)}`
    });
  },

  // 编辑感受标签
  editChip: function (e) {
    const index = e.currentTarget.dataset.index;
    const currentChip = e.currentTarget.dataset.chip;
    
    wx.showModal({
      title: '编辑标签',
      content: '输入新的标签名称',
      editable: true,
      placeholderText: currentChip,
      success: (res) => {
        if (res.confirm && res.content && res.content.trim()) {
          this.updateChip(index, res.content.trim());
        } else if (res.confirm && !res.content) {
          // 空内容则删除
          this.deleteChip(index);
        }
      }
    });
  },

  // 更新感受标签
  updateChip: function (index, newChip) {
    const recentChips = [...this.data.recentChips];
    recentChips[index] = newChip;
    
    // 更新本地和全局数据
    this.setData({ recentChips });
    app.globalData.recentChips = recentChips;
    app.saveUserSettings();
    
    // 埋点：编辑标签
    app.trackEvent('chip_edit', { newValue: newChip });
  },

  // 删除感受标签
  deleteChip: function (index) {
    const recentChips = [...this.data.recentChips];
    recentChips.splice(index, 1);
    
    // 更新本地和全局数据
    this.setData({ recentChips });
    app.globalData.recentChips = recentChips;
    app.saveUserSettings();
    
    // 埋点：删除标签
    app.trackEvent('chip_delete');
  },

  // 打开微模式卡
  openMicroMode: function (e) {
    const mode = e.currentTarget.dataset.mode;
    
    // 埋点：打开微模式
    app.trackEvent('micromode_open', { modeId: mode.id });
    
    // 增加使用次数
    mode.usageCount = (mode.usageCount || 0) + 1;
    
    // 找到对应的技能卡并进入行动页面
    wx.navigateTo({
      url: `/pages/action/action?mode=${mode.id}`
    });
  },

  // 打开私密周报
  openWeekly: function () {
    // 埋点：打开周报
    app.trackEvent('weekly_open');
    
    wx.navigateTo({
      url: '/pages/weekly/weekly'
    });
  }
})