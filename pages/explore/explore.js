const app = getApp()

Page({
  data: {
    currentStep: 1,
    recentChips: [],
    selectedChip: null,
    selectedOption: null,
    selectedScenario: null,
    thoughtInput: '',
    generatedMicroMode: null,

    questionOptions: [
      { value: 'fear', label: '害怕做不好' },
      { value: 'confused', label: '不知道从哪下手' },
      { value: 'unwilling', label: '其实不想做' },
      { value: 'other', label: '其他' }
    ],

    scenarioOptions: [
      { value: 'writing', label: '写报告' },
      { value: 'messaging', label: '回消息' },
      { value: 'housework', label: '收拾家务' },
      { value: 'study', label: '学习' },
      { value: 'work', label: '工作任务' },
      { value: 'other', label: '其他' }
    ]
  },

  onLoad: function (options) {
    // 加载用户的近期感受标签
    this.loadRecentChips();
    
    // 埋点：进入理清头绪
    app.trackEvent('explore_enter');
  },

  // 加载近期感受标签
  loadRecentChips: function () {
    const chips = app.globalData.recentChips || ['害怕做不好', '不知从哪开始', '其实不想做'];
    this.setData({ recentChips: chips });
  },

  // 选择感受标签
  selectChip: function (e) {
    const chip = e.currentTarget.dataset.chip;
    this.setData({ 
      selectedChip: chip,
      selectedOption: null // 重置选项
    });
  },

  // 选择第一个问题的选项
  selectOption: function (e) {
    const value = e.currentTarget.dataset.value;
    this.setData({ selectedOption: value });

    // 埋点：选择问题1
    app.trackEvent('q1_select', { 
      chip: this.data.selectedChip,
      option: value 
    });
  },

  // 下一步
  nextStep: function () {
    this.setData({ currentStep: 2 });
  },

  // 选择触发场景
  selectScenario: function (e) {
    const value = e.currentTarget.dataset.value;
    this.setData({ selectedScenario: value });

    // 埋点：选择问题2
    app.trackEvent('q2_select', { 
      scenario: value 
    });
  },

  // 想法输入
  onThoughtInput: function (e) {
    this.setData({ thoughtInput: e.detail.value });
  },

  // 生成微模式卡
  generateMicroMode: function () {
    const { selectedChip, selectedOption, selectedScenario, thoughtInput } = this.data;
    
    // 创建微模式卡
    const microMode = app.createMicroMode(
      this.getOptionLabel(selectedOption),
      this.getScenarioLabel(selectedScenario),
      thoughtInput || '需要更多关注和支持'
    );

    this.setData({ 
      generatedMicroMode: microMode,
      currentStep: 3 
    });

    // 埋点：生成微模式卡
    app.trackEvent('micromode_create', {
      chip: selectedChip,
      option: selectedOption,
      scenario: selectedScenario,
      hasThought: !!thoughtInput
    });
  },

  // 获取选项标签
  getOptionLabel: function (value) {
    const option = this.data.questionOptions.find(opt => opt.value === value);
    return option ? option.label : value;
  },

  // 获取场景标签
  getScenarioLabel: function (value) {
    const scenario = this.data.scenarioOptions.find(opt => opt.value === value);
    return scenario ? scenario.label : value;
  },

  // 重新探索
  restartExplore: function () {
    this.setData({
      currentStep: 1,
      selectedChip: null,
      selectedOption: null,
      selectedScenario: null,
      thoughtInput: '',
      generatedMicroMode: null
    });
  },

  // 前往行动页面
  goToAction: function () {
    if (this.data.generatedMicroMode) {
      wx.navigateTo({
        url: `/pages/action/action?mode=${this.data.generatedMicroMode.id}`
      });
    }
  },

  // 返回
  goBack: function () {
    wx.navigateBack();
  }
})