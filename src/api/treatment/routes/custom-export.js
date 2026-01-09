module.exports = {
  routes: [
    {
      method: 'GET',
      path: '/treatments/export', // 定义 API 路径
      handler: 'treatment.export', // 指向 Controller 中的 export 方法
      config: {
        auth: false, // 开发阶段暂时关闭鉴权，生产环境请设为 true 或配置 Policies
        policies: [],
        middlewares: [],
      },
    },
  ],
};