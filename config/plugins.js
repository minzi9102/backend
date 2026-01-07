module.exports = ({ env }) => ({
  // 注释以下内容，可以暂时断开后端与NAS的连接，便于调试其他功能
  // upload: {
  //   config: {
  //     provider: 'aws-s3',
  //     providerOptions: {

  //       baseUrl: `${env('NAS_ENDPOINT')}/${env('NAS_BUCKET')}`,

  //       s3Options: {
  //         // ... 这里的 s3Options 保持原样不动 ...
  //         credentials: {
  //           accessKeyId: env('NAS_ACCESS_KEY'),
  //           secretAccessKey: env('NAS_SECRET_KEY'),
  //         },
  //         region: env('NAS_REGION'),
  //         endpoint: env('NAS_ENDPOINT'),
  //         forcePathStyle: true,
  //         params: {
  //           Bucket: env('NAS_BUCKET'),
  //         },
  //       },
  //     },
  //     actionOptions: {
  //       upload: {},
  //       uploadStream: {},
  //       delete: {},
  //     },
  //   },
  // },
});