'use strict';

/**
 * treatment controller
 */

const { createCoreController } = require('@strapi/strapi').factories;

module.exports = createCoreController('api::treatment.treatment', ({ strapi }) => ({
  
  // 自定义 export 方法
  async export(ctx) {
    try {
      // 1. 获取前端传来的查询参数 (filters, sort 等)
      // 例如: ?filters[patient][Name][$contains]=张三
      const queryParams = ctx.query;

      // 2. 调用自定义 Service
      const zipStream = await strapi.service('api::treatment.export').generateZipStream(queryParams);

      // 3. 设置响应头，告诉浏览器这是一个下载文件
      const fileName = `Export_${new Date().toISOString().slice(0, 10)}.zip`;
      ctx.set('Content-Type', 'application/zip');
      ctx.set('Content-Disposition', `attachment; filename=${fileName}`);

      // 4. 将 Zip 流管道对接给 Response Body
      ctx.body = zipStream;

    } catch (err) {
      ctx.throw(500, err);
    }
  }

}));