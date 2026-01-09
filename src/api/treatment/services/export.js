const archiver = require('archiver');
const dayjs = require('dayjs');
const { pinyin } = require('pinyin-pro');
const { PassThrough } = require('stream'); // [新增] 引入 PassThrough
const { getFileStream } = require('../../../utils/file-stream');

module.exports = ({ strapi }) => ({
  async generateZipStream(queryParams) {
    // 1. 初始化 Zip 对象
    const archive = archiver('zip', {
      zlib: { level: 9 }
    });

    // [新增] 创建一个标准的透传流
    // 作用：将 Archiver 这个"复杂对象"转换为 Koa 能 100% 识别的"标准流"
    const stream = new PassThrough();
    archive.pipe(stream);

    // 2. 查询数据
    const treatments = await strapi.documents('api::treatment.treatment').findMany({
      ...queryParams,
      populate: {
        patient: true,
        Images: true,
        details: {
          populate: {
            photos: true
          }
        }
      }
    });

    console.log(`[Export] Found ${treatments.length} records. Starting stream...`);

    // 3. 异步处理文件流 (核心逻辑保持不变)
    (async () => {
      try {
        for (const treatment of treatments) {
          if (!treatment.patient) continue;

          // ... (原有元数据处理逻辑保持不变) ...
          const patientName = treatment.patient.Name || 'Unknown';
          const pinyinName = pinyin(patientName, { toneType: 'none', type: 'array' })
            .map(word => word.charAt(0).toUpperCase() + word.slice(1))
            .join('');
          
          const patientFolder = `${pinyinName}_${treatment.patient.documentId.slice(-6)}`;
          const dateStr = dayjs(treatment.createdAt).format('YYYYMMDD');
          const seq = treatment.treatmentNo || 'SeqUnkown';

          let exportTargets = [];
          if (treatment.details && treatment.details.length > 0) {
            exportTargets = treatment.details.map((lesion, index) => ({
              part: lesion.part,
              photos: lesion.photos,
              subSeq: index + 1
            }));
          } else if (treatment.target && treatment.Images && treatment.Images.length > 0) {
            exportTargets = [{
              part: treatment.target,
              photos: treatment.Images,
              subSeq: 1
            }];
          }

          for (const targetItem of exportTargets) {
            if (!targetItem.photos || targetItem.photos.length === 0) continue;

            const partName = targetItem.part || 'UnknownPart';
            const folderPath = `${patientFolder}/${dateStr}_${seq}_${partName}`;

            for (const [imgIndex, photo] of targetItem.photos.entries()) {
              const fileStream = await getFileStream(photo.url); // 变量名防冲突，改名为 fileStream
              
              if (fileStream) {
                const ext = photo.ext || '.jpg';
                const fileName = `${dateStr}_${pinyinName}_${partName}_${String(imgIndex + 1).padStart(2, '0')}${ext}`;
                
                archive.append(fileStream, { name: `${folderPath}/${fileName}` });
              }
            }
          }
        }

        // 完成 Zip
        archive.finalize();

      } catch (err) {
        console.error('[Export Error]', err);
        // 发生错误时，不仅要在控制台打印，最好也销毁流以释放资源
        archive.abort(); 
      }
    })();

    // [修改] 关键点：这里返回的是标准流 stream，而不是 archive 对象
    return stream;
  }
});