const app = getApp()

Page({
  data: {
    textMode: false, // false: 语音模式, true: 文本模式
    selectedChip: null,
    
    // 语音相关
    isRecording: false,
    recordedAudio: null,
    waveformData: [],
    showSilenceHint: false,
    silenceTimer: null,
    recordingTimer: null,
    
    // 文本相关
    textContent: '',
    
    // 接收确认
    showReceipt: false,
    receiptData: null,
    currentResponse: '',
    showNextSuggestion: false,
    
    // 录音管理器
    recorderManager: null,
    innerAudioContext: null
  },

  onLoad: function (options) {
    // 获取传入的标签
    if (options.chip) {
      this.setData({
        selectedChip: decodeURIComponent(options.chip)
      });
    }
    
    // 检查是否直接进入语音模式
    if (options.mode === 'voice') {
      this.setData({ textMode: false });
    }
    
    // 初始化录音管理器
    this.initRecorderManager();
    
    // 埋点：进入记录页
    app.trackEvent('record_enter', { 
      mode: this.data.textMode ? 'text' : 'voice',
      hasChip: !!this.data.selectedChip
    });
  },

  onShow: function () {
    // 页面显示时检查录音权限
    if (!this.data.textMode) {
      this.checkRecordAuth();
    }
  },

  onHide: function () {
    // 页面隐藏时停止录音
    if (this.data.isRecording) {
      this.stopRecording();
    }
  },

  onUnload: function () {
    // 页面卸载时清理资源
    this.cleanup();
  },

  // 初始化录音管理器
  initRecorderManager: function () {
    const recorderManager = wx.getRecorderManager();
    const innerAudioContext = wx.createInnerAudioContext();
    
    this.setData({
      recorderManager,
      innerAudioContext
    });

    // 录音开始
    recorderManager.onStart(() => {
      console.log('录音开始');
      this.startWaveformAnimation();
      this.startSilenceDetection();
    });

    // 录音结束
    recorderManager.onStop((res) => {
      console.log('录音结束', res);
      this.setData({
        recordedAudio: res.tempFilePath,
        isRecording: false,
        waveformData: [],
        showSilenceHint: false
      });
      this.clearTimers();
    });

    // 录音错误
    recorderManager.onError((err) => {
      console.error('录音错误', err);
      wx.showToast({
        title: '录音失败',
        icon: 'none'
      });
      this.setData({ isRecording: false });
      this.clearTimers();
    });
  },

  // 检查录音权限
  checkRecordAuth: function () {
    wx.getSetting({
      success: (res) => {
        if (!res.authSetting['scope.record']) {
          wx.authorize({
            scope: 'scope.record',
            fail: () => {
              // 权限被拒绝，降级为文本模式
              this.setData({ textMode: true });
              wx.showToast({
                title: '已切换到文本模式',
                icon: 'none'
              });
              
              // 埋点：权限拒绝
              app.trackEvent('record_permission_denied');
            }
          });
        }
      }
    });
  },

  // 开始录音
  startRecording: function () {
    if (this.data.isRecording) return;

    this.setData({ 
      isRecording: true,
      recordedAudio: null,
      showSilenceHint: false
    });

    // 启动录音
    this.data.recorderManager.start({
      duration: 120000, // 最长2分钟
      sampleRate: 16000,
      numberOfChannels: 1,
      encodeBitRate: 96000,
      format: 'aac'
    });

    // 埋点：开始录音
    app.trackEvent('record_voice_start');
  },

  // 停止录音
  stopRecording: function () {
    if (!this.data.isRecording) return;

    this.data.recorderManager.stop();
    
    // 埋点：停止录音
    app.trackEvent('record_voice_stop');
  },

  // 切换录音模式（点击模式）
  toggleRecording: function () {
    if (this.data.isRecording) {
      this.stopRecording();
    } else {
      this.startRecording();
    }
  },

  // 开始波形动画
  startWaveformAnimation: function () {
    const updateWaveform = () => {
      if (!this.data.isRecording) return;
      
      // 生成随机波形数据
      const waveformData = Array.from({ length: 20 }, () => 
        Math.random() * 80 + 20
      );
      
      this.setData({ waveformData });
      
      setTimeout(updateWaveform, 100);
    };
    
    updateWaveform();
  },

  // 开始静音检测
  startSilenceDetection: function () {
    this.data.silenceTimer = setTimeout(() => {
      if (this.data.isRecording) {
        this.setData({ showSilenceHint: true });
      }
    }, 3000);
  },

  // 清理定时器
  clearTimers: function () {
    if (this.data.silenceTimer) {
      clearTimeout(this.data.silenceTimer);
      this.setData({ silenceTimer: null });
    }
    if (this.data.recordingTimer) {
      clearTimeout(this.data.recordingTimer);
      this.setData({ recordingTimer: null });
    }
  },

  // 播放录音
  playRecording: function () {
    if (!this.data.recordedAudio) return;
    
    this.data.innerAudioContext.src = this.data.recordedAudio;
    this.data.innerAudioContext.play();
  },

  // 重新录音
  reRecord: function () {
    this.setData({
      recordedAudio: null,
      waveformData: [],
      showSilenceHint: false
    });
    this.clearTimers();
  },

  // 发送语音
  sendVoice: function () {
    if (!this.data.recordedAudio) return;

    // 获取音频时长（模拟）
    const duration = '1:12'; // 实际应该从录音结果获取
    
    this.processRecord('voice', duration);
  },

  // 文本输入
  onTextInput: function (e) {
    this.setData({
      textContent: e.detail.value
    });
  },

  // 发送文本
  sendText: function () {
    const content = this.data.textContent.trim();
    if (!content) return;

    this.processRecord('text', `${content.length} 字`);
  },

  // 处理记录内容
  processRecord: function (type, info) {
    const content = type === 'text' ? this.data.textContent : '[语音内容]';
    
    // 敏感词检测
    if (app.checkSafetyWords(content)) {
      // 触发安全卡
      wx.navigateTo({
        url: '/pages/safety/safety?trigger=record'
      });
      return;
    }

    // 生成接收确认信息
    const receiptData = type === 'text' ? 
      `已接收 ${info}` : 
      `语音 ${info}`;

    // 随机选择回应
    const responses = [
      "我收到了。哪怕只是想记一点点，也很好。",
      "我在这。愿意的话我们先一起呼吸 60 秒？",
      "感谢你的分享。无论什么感受，都值得被听见。",
      "我听到了。想要休息一下，还是继续探索？",
      "这些话语很珍贵。我会好好记住的。",
      "你已经迈出很重要的一步。我为你感到骄傲。"
    ];
    
    const currentResponse = responses[Math.floor(Math.random() * responses.length)];

    // 显示接收确认
    this.setData({
      showReceipt: true,
      receiptData,
      currentResponse
    });

    // 埋点：记录发送
    app.trackEvent(type === 'text' ? 'record_text_send' : 'record_voice_send', {
      contentLength: type === 'text' ? content.length : 0,
      hasChip: !!this.data.selectedChip
    });

    // 埋点：接收确认显示
    app.trackEvent('record_receipt_show');

    // 2分钟后显示后续建议
    setTimeout(() => {
      this.setData({ showNextSuggestion: true });
    }, 120000);

    // 清空输入
    if (type === 'text') {
      this.setData({ textContent: '' });
    } else {
      this.setData({ recordedAudio: null });
    }
  },

  // 切换输入模式
  switchMode: function (e) {
    const mode = e.currentTarget.dataset.mode;
    const textMode = mode === 'text';
    
    this.setData({ 
      textMode,
      recordedAudio: null,
      textContent: '',
      isRecording: false
    });

    // 切换到语音模式时检查权限
    if (!textMode) {
      this.checkRecordAuth();
    }

    // 埋点：模式切换
    app.trackEvent('record_mode_switch', { mode });
  },

  // 前往呼吸页面
  goToBreathe: function () {
    // 埋点：进入呼吸
    app.trackEvent('breath_start', { from: 'record' });
    
    wx.navigateTo({
      url: '/pages/breathing/breathing?from=record'
    });
  },

  // 前往理清头绪
  goToExplore: function () {
    this.setData({ showReceipt: false });
    
    wx.navigateTo({
      url: '/pages/explore/explore'
    });
  },

  // 前往给个办法
  goToAction: function () {
    this.setData({ showReceipt: false });
    
    wx.navigateTo({
      url: '/pages/action/action'
    });
  },

  // 留在当前页面
  stayHere: function () {
    this.setData({ 
      showReceipt: false,
      showNextSuggestion: false 
    });
  },

  // 返回
  goBack: function () {
    wx.navigateBack();
  },

  // 清理资源
  cleanup: function () {
    this.clearTimers();
    
    if (this.data.recorderManager) {
      this.data.recorderManager.stop();
    }
    
    if (this.data.innerAudioContext) {
      this.data.innerAudioContext.destroy();
    }
  }
})