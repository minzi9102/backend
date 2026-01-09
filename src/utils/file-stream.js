const fs = require('fs');
const path = require('path');
const axios = require('axios');

module.exports = {
  /**
   * 获取文件读取流 (支持本地与远程)
   * @param {string} fileUrl - 文件路径 (e.g. "/uploads/a.jpg" or "http://nas/bucket/a.jpg")
   * @returns {Promise<stream.Readable>}
   */
  async getFileStream(fileUrl) {
    if (!fileUrl) return null;

    // 场景 A: 远程文件 (NAS / MinIO / S3)
    if (fileUrl.startsWith('http://') || fileUrl.startsWith('https://')) {
      const response = await axios({
        method: 'get',
        url: fileUrl,
        responseType: 'stream'
      });
      return response.data;
    }

    // 场景 B: 本地文件 (Local Uploads)
    // Strapi v5 本地文件通常以 /uploads 开头，物理路径在 public 文件夹下
    const publicDir = path.join(process.cwd(), 'public');
    const localPath = path.join(publicDir, fileUrl);

    if (fs.existsSync(localPath)) {
      return fs.createReadStream(localPath);
    }

    console.warn(`[Export] File not found: ${localPath}`);
    return null; // 文件丢失时不中断整个导出，仅跳过
  }
};