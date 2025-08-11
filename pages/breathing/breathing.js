const app = getApp()

Page({
  data: {
    isBreathing: false,
    isFinished: false,
    showPauseOverlay: false,
    
    // 呼吸控制
    breathingPhase: 'inhale', // inhale, exhale
    phaseText: '吸气',
    guidanceText: '跟随圆圈的节奏，慢慢呼吸',
    breathingCycleDuration: 4000, // 4秒一个周期
    
    // 计时器
    totalDuration: 60, // 60秒
    currentTime: 0,
    timeDisplay: '1:00',
    progress: 0,
    
    // 评估
    tensionScore: 5,
    nextActionText: '完成',
    
    // 内部状态
    timer: null,
    phaseTimer: null,
    fromPage: null
  },

  onLoad: function (options) {
    // 记录来源页面
    if (options.from) {
      this.setData({ fromPage: options.from });
    }
    
    // 埋点：进入呼吸页面
    app.trackEvent('breath_start', { from: options.from || 'direct' });
  },

  onShow: function () {
    // 页面显示时的处理
  },

  onHide: function () {
    // 页面隐藏时暂停
    if (this.data.isBreathing) {
      this.pauseBreathing();
    }
  },

  onUnload: function () {
    // 清理定时器
    this.cleanup();
  },

  // 开始呼吸练习
  startBreathing: function () {
    this.setData({
      isBreathing: true,
      isFinished: false,
      currentTime: 0,
      progress: 0,
      breathingPhase: 'inhale',
      phaseText: '吸气',
      timeDisplay: '1:00'
    });

    // 启动主计时器
    this.startMainTimer();
    
    // 启动呼吸周期
    this.startBreathingCycle();
    
    // 埋点：开始呼吸
    app.trackEvent('breath_start_actual');
  },

  // 启动主计时器
  startMainTimer: function () {
    this.data.timer = setInterval(() => {
      const newTime = this.data.currentTime + 1;
      const progress = (newTime / this.data.totalDuration) * 100;
      const remainingTime = this.data.totalDuration - newTime;
      const minutes = Math.floor(remainingTime / 60);
      const seconds = remainingTime % 60;
      const timeDisplay = `${minutes}:${seconds.toString().padStart(2, '0')}`;

      this.setData({
        currentTime: newTime,
        progress: progress,
        timeDisplay: timeDisplay
      });

      // 检查是否完成
      if (newTime >= this.data.totalDuration) {
        this.finishBreathing();
      }
    }, 1000);
  },

  // 启动呼吸周期
  startBreathingCycle: function () {
    const cycleDuration = this.data.breathingCycleDuration;
    
    // 吸气阶段
    this.setData({
      breathingPhase: 'inhale',
      phaseText: '吸气',
      guidanceText: '慢慢吸气，让腹部扩张'
    });

    this.data.phaseTimer = setTimeout(() => {
      if (!this.data.isBreathing) return;
      
      // 呼气阶段
      this.setData({
        breathingPhase: 'exhale',
        phaseText: '呼气',
        guidanceText: '慢慢呼气，放松身体'
      });

      // 继续下一个周期
      setTimeout(() => {
        if (this.data.isBreathing) {
          this.startBreathingCycle();
        }
      }, cycleDuration / 2);
      
    }, cycleDuration / 2);
  },

  // 暂停呼吸
  pauseBreathing: function () {
    this.setData({
      showPauseOverlay: true
    });
    
    this.clearTimers();
  },

  // 继续呼吸
  resumeBreathing: function () {
    this.setData({
      showPauseOverlay: false
    });
    
    // 重新启动计时器
    this.startMainTimer();
    this.startBreathingCycle();
  },

  // 停止呼吸
  stopBreathing: function () {
    this.setData({
      showPauseOverlay: false,
      isBreathing: false,
      isFinished: false
    });
    
    this.clearTimers();
    
    // 埋点：提前停止
    app.trackEvent('breath_stop_early', { 
      completedTime: this.data.currentTime 
    });
  },

  // 完成呼吸练习
  finishBreathing: function () {
    this.setData({
      isBreathing: false,
      isFinished: true,
      nextActionText: this.data.tensionScore <= 4 ? '去理清' : '完成'
    });
    
    this.clearTimers();
    
    // 埋点：完成呼吸
    app.trackEvent('breath_finish');
  },

  // 重新开始呼吸
  restartBreathing: function () {
    this.setData({
      isBreathing: false,
      isFinished: false,
      currentTime: 0,
      progress: 0,
      timeDisplay: '1:00'
    });
    
    // 清理定时器
    this.clearTimers();
  },

  // 紧张感评分变化
  onTensionChange: function (e) {
    const score = e.detail.value;
    this.setData({
      tensionScore: score,
      nextActionText: score <= 4 ? '去理清' : '完成'
    });
  },

  // 处理完成后的操作
  handleFinished: function () {
    // 记录紧张感评分
    app.trackEvent('breath_relief_score', { 
      score: this.data.tensionScore 
    });

    if (this.data.tensionScore <= 4) {
      // 紧张感较低，建议理清头绪
      wx.navigateTo({
        url: '/pages/explore/explore'
      });
    } else {
      // 紧张感仍较高，返回记录页面
      if (this.data.fromPage === 'record') {
        wx.navigateBack();
      } else {
        wx.navigateTo({
          url: '/pages/record/record'
        });
      }
    }
  },

  // 返回
  goBack: function () {
    wx.navigateBack();
  },

  // 清理定时器
  clearTimers: function () {
    if (this.data.timer) {
      clearInterval(this.data.timer);
      this.setData({ timer: null });
    }
    
    if (this.data.phaseTimer) {
      clearTimeout(this.data.phaseTimer);
      this.setData({ phaseTimer: null });
    }
  },

  // 清理资源
  cleanup: function () {
    this.clearTimers();
  }
})