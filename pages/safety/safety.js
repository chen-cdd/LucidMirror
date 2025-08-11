const app = getApp()

Page({
  data: {
    trustedContacts: [], // 可信联系人列表
    triggerSource: null  // 触发来源
  },

  onLoad: function (options) {
    // 记录触发来源
    if (options.trigger) {
      this.setData({ triggerSource: options.trigger });
    }
    
    // 加载可信联系人
    this.loadTrustedContacts();
    
    // 埋点：显示安全卡
    app.trackEvent('safety_card_show', { 
      trigger: options.trigger || 'direct'
    });
  },

  // 加载可信联系人
  loadTrustedContacts: function () {
    try {
      const contacts = wx.getStorageSync('trustedContacts') || [];
      this.setData({ trustedContacts: contacts });
    } catch (e) {
      console.error('加载可信联系人失败:', e);
    }
  },

  // 拨打热线电话
  callHotline: function (e) {
    const number = e.currentTarget.dataset.number;
    
    wx.makePhoneCall({
      phoneNumber: number,
      success: () => {
        // 埋点：拨打热线
        app.trackEvent('safety_card_action', { 
          action: 'call_hotline',
          number: number
        });
      },
      fail: (err) => {
        console.error('拨打电话失败:', err);
        wx.showToast({
          title: '拨打失败',
          icon: 'none'
        });
      }
    });
  },

  // 查找附近服务
  findNearbyServices: function () {
    // 埋点：查找附近服务
    app.trackEvent('safety_card_action', { action: 'find_nearby' });
    
    wx.getLocation({
      type: 'gcj02',
      success: (res) => {
        // 在实际应用中，这里会调用地图API查找附近的心理健康服务
        wx.openLocation({
          latitude: res.latitude,
          longitude: res.longitude,
          name: '附近心理健康服务',
          address: '正在为您查找最近的专业机构...'
        });
      },
      fail: () => {
        wx.showToast({
          title: '请开启位置服务',
          icon: 'none'
        });
      }
    });
  },

  // 联系可信联系人（电话）
  callContact: function (e) {
    e.stopPropagation();
    const phone = e.currentTarget.dataset.phone;
    
    wx.makePhoneCall({
      phoneNumber: phone,
      success: () => {
        // 埋点：联系可信联系人
        app.trackEvent('safety_card_action', { 
          action: 'call_contact'
        });
      }
    });
  },

  // 联系可信联系人（短信）
  messageContact: function (e) {
    e.stopPropagation();
    const contact = e.currentTarget.dataset.contact;
    
    // 预设紧急短信内容
    const message = encodeURIComponent('我现在需要一些支持，如果你有时间的话，能否联系我一下？');
    
    wx.showModal({
      title: '发送求助短信',
      content: `确定要向${contact.name}发送求助短信吗？`,
      success: (res) => {
        if (res.confirm) {
          // 在实际应用中，这里会调用短信API发送预设消息
          wx.showToast({
            title: '短信已发送',
            icon: 'success'
          });
          
          // 埋点：发送短信
          app.trackEvent('safety_card_action', { 
            action: 'send_message'
          });
        }
      }
    });
  },

  // 开始呼吸练习
  startBreathing: function () {
    // 埋点：呼吸练习
    app.trackEvent('safety_card_action', { action: 'breathing' });
    
    wx.navigateTo({
      url: '/pages/breathing/breathing?from=safety'
    });
  },

  // 找安全地方提醒
  findSafeSpace: function () {
    // 埋点：安全空间提醒
    app.trackEvent('safety_card_action', { action: 'safe_space' });
    
    wx.showModal({
      title: '寻找安全空间',
      content: '如果你现在感到不安全，请：\n1. 前往有其他人在的地方\n2. 锁好门窗\n3. 确保手机有电\n4. 如有需要，立即拨打110',
      showCancel: false,
      confirmText: '我知道了'
    });
  },

  // 喝水提醒
  drinkWater: function () {
    // 埋点：自我照顾提醒
    app.trackEvent('safety_card_action', { action: 'self_care' });
    
    wx.showToast({
      title: '记得照顾好自己',
      icon: 'none',
      duration: 2000
    });
  },

  // 返回
  goBack: function () {
    // 如果是从记录页面触发的，回到记录页面但不保存原文
    if (this.data.triggerSource === 'record') {
      wx.navigateBack({
        delta: 1
      });
    } else {
      wx.navigateBack();
    }
  }
})