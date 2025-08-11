const app = getApp()

Page({
  data: {
    currentState: 'initial', // initial, presence, menu, inner-world
    showPresence: false,
    menuAnimated: false,
    ripples: [],
    isDemoMode: false,
    isTransitioning: false,
    // 手势相关
    touchStartY: 0,
    touchStartTime: 0,
    isLongPressed: false
  },

  onLoad: function (options) {
    // 检查是否为演示模式
    if (options.mode === 'demo') {
      this.setData({ isDemoMode: true });
    }
    
    // 埋点：进入镜面
    app.trackEvent('mirror_enter', { 
      mode: options.mode || 'normal',
      isFirstTime: app.globalData.isFirstLaunch
    });

    // 开始状态序列
    this.startStateSequence();
  },

  onShow: function () {
    // 页面显示时重置状态
    if (this.data.currentState === 'inner-world') {
      this.resetToMenu();
    }
  },

  // 开始状态转换序列
  startStateSequence: function () {
    // S0: 初始状态，等待点击
    this.setData({ currentState: 'initial' });
  },

  // 镜面点击处理
  onMirrorTap: function (e) {
    if (this.data.isLongPressed) {
      this.data.isLongPressed = false;
      return;
    }

    const { clientX, clientY } = e.detail;
    
    // 埋点：镜面点击
    app.trackEvent('mirror_tap', { x: clientX, y: clientY });

    if (this.data.currentState === 'initial') {
      // S0→S1：创建水波纹 + 镜面回弹
      this.createRipple(clientX, clientY);
      this.triggerMirrorBounce();
      
      // S1→S2：显示"我在"
      setTimeout(() => {
        this.showPresenceState();
      }, 120);
      
    } else if (this.data.currentState === 'menu') {
      // 菜单状态下点击空白区域，重播水波纹
      this.createRipple(clientX, clientY);
    }
  },

  // 镜面长按处理
  onMirrorLongPress: function (e) {
    this.data.isLongPressed = true;
    
    // 埋点：镜面长按
    app.trackEvent('mirror_longpress');
    
    // 直接进入语音录制
    wx.navigateTo({
      url: '/pages/record/record?mode=voice'
    });
  },

  // 创建水波纹效果
  createRipple: function (x, y) {
    const rippleId = Date.now();
    const ripple = {
      id: rippleId,
      x: x - 50, // 调整以居中
      y: y - 50,
      size: 100
    };

    const newRipples = [...this.data.ripples, ripple];
    this.setData({ ripples: newRipples });

    // 450ms后移除水波纹
    setTimeout(() => {
      const filteredRipples = this.data.ripples.filter(r => r.id !== rippleId);
      this.setData({ ripples: filteredRipples });
    }, 450);
  },

  // 触发镜面回弹
  triggerMirrorBounce: function () {
    // 添加回弹class
    const query = wx.createSelectorQuery();
    query.select('.mirror-surface').node();
    query.exec((res) => {
      if (res[0] && res[0].node) {
        res[0].node.classList.add('bouncing');
        setTimeout(() => {
          res[0].node.classList.remove('bouncing');
        }, 300);
      }
    });
  },

  // 显示"我在"状态
  showPresenceState: function () {
    this.setData({ 
      currentState: 'presence',
      showPresence: true 
    });

    // 220ms后开始淡出
    setTimeout(() => {
      this.setData({ showPresence: false });
    }, 300);

    // 500ms后进入菜单状态
    setTimeout(() => {
      this.showMenuState();
    }, 520);
  },

  // 显示主菜单状态
  showMenuState: function () {
    this.setData({ 
      currentState: 'menu',
      menuAnimated: true 
    });

    // 埋点：菜单显示
    app.trackEvent('mirror_menu_show');
  },

  // 重置到菜单状态
  resetToMenu: function () {
    this.setData({
      currentState: 'menu',
      menuAnimated: true,
      showPresence: false,
      ripples: []
    });
  },

  // 手势处理 - 开始
  onTouchStart: function (e) {
    if (this.data.currentState !== 'menu' || this.data.isDemoMode) return;
    
    console.log('Touch start:', e.touches[0].clientY);
    this.setData({
      touchStartY: e.touches[0].clientY,
      touchStartTime: Date.now()
    });
  },

  // 手势处理 - 移动
  onTouchMove: function (e) {
    if (this.data.currentState !== 'menu' || this.data.isDemoMode) return;
    
    const moveY = e.touches[0].clientY;
    const deltaY = moveY - this.data.touchStartY;
    
    console.log('Touch move deltaY:', deltaY);
    
    // 下滑超过80px触发转场
    if (deltaY > 80) {
      console.log('Triggering transition to inner world');
      this.startTransitionToInnerWorld();
    }
  },

  // 手势处理 - 结束
  onTouchEnd: function (e) {
    // 重置手势状态
    this.setData({
      touchStartY: 0,
      touchStartTime: 0
    });
    console.log('Touch end');
  },

  // 开始转场到里世界
  startTransitionToInnerWorld: function () {
    // 防止重复触发
    if (this.data.isTransitioning) return;
    
    this.setData({ isTransitioning: true });
    
    // 埋点：进入里世界转场
    app.trackEvent('enter_inner_world');
    
    // 跳转到里世界首页
    wx.navigateTo({
      url: '/pages/inner-world/inner-world',
      success: () => {
        // 重置状态
        setTimeout(() => {
          this.setData({ isTransitioning: false });
        }, 1000);
      }
    });
  },

  // 导航到随手记录
  goToRecord: function () {
    // 埋点：点击随手记录
    app.trackEvent('cta_record_click');
    
    wx.navigateTo({
      url: '/pages/record/record'
    });
  },

  // 导航到理清头绪
  goToExplore: function () {
    // 埋点：点击理清头绪
    app.trackEvent('cta_clarity_click');
    
    wx.navigateTo({
      url: '/pages/explore/explore'
    });
  },

  // 导航到给个办法
  goToAction: function () {
    // 埋点：点击给个办法
    app.trackEvent('cta_action_click');
    
    wx.navigateTo({
      url: '/pages/action/action'
    });
  },

  onUnload: function () {
    // 清理定时器和状态
    this.setData({
      ripples: [],
      currentState: 'initial',
      showPresence: false,
      menuAnimated: false
    });
  }
})