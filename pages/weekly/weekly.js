const app = getApp()

Page({
  data: {
    weekRange: '',
    weeklyData: {
      recordCount: 0,
      breathingCount: 0,
      skillUsage: 0
    },
    topTriggers: [],
    mostEffective: null,
    trends: []
  },

  onLoad: function (options) {
    this.generateWeeklyReport();
    app.trackEvent('weekly_open');
  },

  generateWeeklyReport: function () {
    // 计算本周时间范围
    const now = new Date();
    const monday = new Date(now.setDate(now.getDate() - now.getDay() + 1));
    const sunday = new Date(monday);
    sunday.setDate(monday.getDate() + 6);
    
    const weekRange = `${this.formatDate(monday)} - ${this.formatDate(sunday)}`;

    // 模拟统计数据
    const weeklyData = {
      recordCount: 8,
      breathingCount: 5,
      skillUsage: 3
    };

    const topTriggers = [
      { name: '拖延｜害怕做不好', count: 4 },
      { name: '焦虑｜不知从哪开始', count: 3 },
      { name: '疲惫｜其实不想做', count: 1 }
    ];

    const mostEffective = {
      title: '两分钟启动法',
      successRate: 75,
      description: '帮助你克服开始的阻力'
    };

    const trends = [
      '你的记录频率比上周增加了 25%',
      '呼吸练习帮助你在紧张时刻更好地自我调节',
      '周三和周五是你最容易遇到困难的时候',
      '早上的状态通常比下午更好'
    ];

    this.setData({
      weekRange,
      weeklyData,
      topTriggers,
      mostEffective,
      trends
    });
  },

  formatDate: function (date) {
    const month = date.getMonth() + 1;
    const day = date.getDate();
    return `${month}/${day}`;
  },

  goBack: function () {
    wx.navigateBack();
  }
})