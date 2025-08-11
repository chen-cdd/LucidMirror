const app = getApp()

Page({
  data: {
    isActive: false,
    showFeedback: false,
    selectedFeedback: null,
    timeLeft: '2:00',
    timer: null,
    totalTime: 120,
    currentTime: 0,
    
    skillCard: {
      title: '两分钟启动法',
      subtitle: '克服开始的阻力',
      description: '通过设定极短的时间目标，降低心理负担，让开始变得容易。',
      duration: '2分钟',
      steps: [
        '选择一个具体的小任务',
        '设置2分钟计时器',
        '专注完成这个任务',
        '时间到就停止，不强求完成'
      ]
    }
  },

  onLoad: function (options) {
    // 如果从微模式卡进入，加载对应的技能卡
    if (options.mode) {
      this.loadSkillForMode(options.mode);
    }
    
    // 埋点：进入行动页面
    app.trackEvent('action_enter', { 
      mode: options.mode || 'direct'
    });
  },

  onUnload: function () {
    this.clearTimer();
  },

  // 为微模式卡加载对应技能
  loadSkillForMode: function (modeId) {
    // 根据微模式卡生成对应的技能卡
    const skillCards = {
      'fear': {
        title: '完美主义破解法',
        subtitle: '接受"足够好"',
        description: '通过设定最低标准，降低完美主义带来的压力。',
        duration: '2分钟',
        steps: [
          '写下当前任务',
          '设定一个"足够好"的标准',
          '只追求达到这个标准',
          '完成后给自己肯定'
        ]
      },
      'confused': {
        title: '下一步拆解法',
        subtitle: '找到最小可行步骤',
        description: '将复杂任务拆解为简单的下一步行动。',
        duration: '2分钟',
        steps: [
          '写下完整任务',
          '问：下一步最小的行动是什么？',
          '只关注这一个步骤',
          '完成后再考虑下一步'
        ]
      },
      'unwilling': {
        title: '五分钟协议',
        subtitle: '与内心的阻力谈判',
        description: '通过时间限制降低内心阻力，重新建立行动意愿。',
        duration: '2分钟',
        steps: [
          '承认自己不想做',
          '和自己约定只做5分钟',
          '设置计时器开始',
          '5分钟后可以选择停止或继续'
        ]
      }
    };

    // 根据modeId查找对应技能卡
    const microMode = app.globalData.microModes.find(mode => mode.id == modeId);
    if (microMode) {
      const skillType = this.getSkillTypeFromMode(microMode);
      if (skillCards[skillType]) {
        this.setData({ skillCard: skillCards[skillType] });
      }
    }
  },

  // 从微模式卡获取技能类型
  getSkillTypeFromMode: function (microMode) {
    if (microMode.title.includes('害怕做不好')) return 'fear';
    if (microMode.title.includes('不知道从哪下手')) return 'confused';
    if (microMode.title.includes('不想做')) return 'unwilling';
    return 'fear'; // 默认
  },

  // 开始技能练习
  startSkill: function () {
    if (this.data.isActive) return;

    this.setData({
      isActive: true,
      currentTime: 0,
      timeLeft: '2:00'
    });

    // 启动计时器
    this.startTimer();

    // 埋点：开始技能练习
    app.trackEvent('skill_start', { 
      skillTitle: this.data.skillCard.title 
    });
  },

  // 启动计时器
  startTimer: function () {
    this.data.timer = setInterval(() => {
      const newTime = this.data.currentTime + 1;
      const remainingTime = this.data.totalTime - newTime;
      
      if (remainingTime <= 0) {
        this.completeSkill();
        return;
      }

      const minutes = Math.floor(remainingTime / 60);
      const seconds = remainingTime % 60;
      const timeLeft = `${minutes}:${seconds.toString().padStart(2, '0')}`;

      this.setData({
        currentTime: newTime,
        timeLeft: timeLeft
      });
    }, 1000);
  },

  // 暂停技能练习
  pauseSkill: function () {
    this.clearTimer();
    this.setData({ isActive: false });
  },

  // 完成技能练习
  completeSkill: function () {
    this.clearTimer();
    this.setData({
      isActive: false,
      showFeedback: true
    });

    // 埋点：完成技能练习
    app.trackEvent('skill_finish', { 
      skillTitle: this.data.skillCard.title,
      completedTime: this.data.currentTime
    });
  },

  // 选择反馈
  selectFeedback: function (e) {
    const value = e.currentTarget.dataset.value;
    this.setData({ selectedFeedback: value });

    // 埋点：技能反馈
    app.trackEvent(`skill_feedback_${value}`, { 
      skillTitle: this.data.skillCard.title 
    });
  },

  // 再试一次
  tryAgain: function () {
    this.setData({
      isActive: false,
      showFeedback: false,
      selectedFeedback: null,
      currentTime: 0,
      timeLeft: '2:00'
    });
  },

  // 添加到工具箱
  addToToolbox: function () {
    const tool = {
      id: Date.now(),
      title: this.data.skillCard.title,
      type: 'skill',
      description: this.data.skillCard.description,
      steps: this.data.skillCard.steps,
      duration: this.data.skillCard.duration,
      effectiveness: this.data.selectedFeedback === 'better' ? 0.8 : 0.3,
      createdAt: new Date().toISOString()
    };

    app.addToToolbox(tool);

    wx.showModal({
      title: '添加成功',
      content: '你已经迈出一步。要把这张卡加入"工具箱"，以后记录或需要时一键调用吗？',
      confirmText: '前往工具箱',
      cancelText: '稍后再说',
      success: (res) => {
        if (res.confirm) {
          wx.navigateTo({
            url: '/pages/toolbox/toolbox'
          });
        } else {
          wx.navigateBack();
        }
      }
    });
  },

  // 设置定时提醒
  setTimeReminder: function () {
    wx.showToast({
      title: '提醒功能开发中',
      icon: 'none'
    });
  },

  // 设置情境提醒
  setContextReminder: function () {
    wx.showToast({
      title: '提醒功能开发中',
      icon: 'none'
    });
  },

  // 清理计时器
  clearTimer: function () {
    if (this.data.timer) {
      clearInterval(this.data.timer);
      this.setData({ timer: null });
    }
  },

  // 返回
  goBack: function () {
    wx.navigateBack();
  }
})