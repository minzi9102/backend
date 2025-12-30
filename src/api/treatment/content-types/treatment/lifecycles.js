// src/api/treatment/content-types/treatment/lifecycles.js

module.exports = {
  async beforeCreate(event) {
    console.log('-------------------------------------------------------');
    console.log('🔵 [Lifecycle] Treatment beforeCreate 触发开始');
    
    const { data } = event.params;

    // 调试：打印原始数据（排错用，稳定后可注释掉）
    // console.log('🔍 [Lifecycle] 原始 data:', JSON.stringify(data, null, 2));

    // ============================================================
    // 第一步：提取标识符 (兼容 connect 和 set)
    // ============================================================
    let extractedId = null;
    let isDocumentId = false; 

    if (data.patient) {
      // 关键修复：同时获取 connect 或 set 数据
      // Strapi 这里的逻辑是：如果是多选往往用 connect，单选往往用 set，我们都处理
      const relationData = data.patient.connect || data.patient.set;

      // 场景 A: 包含 connect 或 set 数组 (来自后台或特定API格式)
      if (relationData && Array.isArray(relationData) && relationData.length > 0) {
        const connection = relationData[0];
        
        if (connection.documentId) {
          extractedId = connection.documentId;
          isDocumentId = true;
        } else if (connection.id) {
          extractedId = connection.id;
          isDocumentId = false;
        }
        console.log(`🟢 [Lifecycle] 识别来源: 关联对象(set/connect), 提取值: ${extractedId}`);
      } 
      // 场景 B: API (字符串 DocumentId)
      else if (typeof data.patient === 'string') {
        extractedId = data.patient;
        isDocumentId = true;
        console.log(`🟢 [Lifecycle] 识别来源: API (字符串), 提取值: ${extractedId}`);
      }
      // 场景 C: API (数字 ID)
      else if (typeof data.patient === 'number') {
        extractedId = data.patient;
        isDocumentId = false;
        console.log(`🟢 [Lifecycle] 识别来源: API (数字), 提取值: ${extractedId}`);
      }
    }

    if (!extractedId) {
      console.warn('⚠️ [Lifecycle] 未找到关联 Patient，跳过逻辑');
      console.log('-------------------------------------------------------');
      return; 
    }

    // ============================================================
    // 第二步：统一转换为 DocumentId
    // ============================================================
    let targetPatientDocId = extractedId;

    if (!isDocumentId) {
      try {
        console.log(`🟡 [Lifecycle] 检测到 Integer ID (${extractedId})，正在反查 DocumentId...`);
        const patients = await strapi.documents('api::patient.patient').findMany({
          filters: { id: extractedId },
          limit: 1,
          fields: ['documentId']
        });

        if (patients.length > 0) {
          targetPatientDocId = patients[0].documentId;
          console.log(`🟢 [Lifecycle] 成功解析 DocumentId: ${targetPatientDocId}`);
        } else {
          console.error(`🔴 [Lifecycle] 无法找到 ID 为 ${extractedId} 的患者！`);
          return;
        }
      } catch (err) {
        console.error('🔴 [Lifecycle] 反查患者失败:', err);
        return;
      }
    }

    event.state = { targetPatientDocId };

    // ============================================================
    // 第三步：计算序号 (sequence_number)
    // ============================================================
    let nextSequence = 1;

    if (data.sequence_number && Number.isInteger(Number(data.sequence_number))) {
      nextSequence = Number(data.sequence_number);
      console.log(`🔵 [Lifecycle] 检测到手动输入序号: ${nextSequence}`);
    } else {
      try {
        const records = await strapi.documents('api::treatment.treatment').findMany({
          filters: {
            patient: {
              documentId: targetPatientDocId 
            }
          },
          sort: 'sequence_number:desc', 
          limit: 1,
          fields: ['sequence_number'], 
          status: 'draft', 
        });

        if (records && records.length > 0) {
          const lastRecord = records[0];
          console.log(`🟢 [Lifecycle] 找到上一条记录，序号为: ${lastRecord.sequence_number}`);
          if (Number.isInteger(lastRecord.sequence_number)) {
            nextSequence = lastRecord.sequence_number + 1;
          }
        } else {
          console.log('⚪ [Lifecycle] 未找到上一条记录，这是第 1 条');
        }

      } catch (error) {
        console.error('🔴 [Lifecycle] 数据库查询出错:', error);
      }
    }

    // ============================================================
    // 第四步：写入数据
    // ============================================================
    const finalTreatmentNo = `第${nextSequence}次`;
    event.params.data.sequence_number = nextSequence;
    event.params.data.treatmentNo = finalTreatmentNo;

    console.log(`✅ [Lifecycle] 最终赋值: sequence_number=${nextSequence}, treatmentNo="${finalTreatmentNo}"`);
    console.log('-------------------------------------------------------');
  },

  async afterCreate(event) {
    // 🔥 关键修改：直接从 state 获取 clean ID，不再重新解析
    const { targetPatientDocId } = event.state || {};

    if (targetPatientDocId) {
      try {
        // 执行空更新，强制刷新 updatedAt
        await strapi.documents('api::patient.patient').update({
          documentId: targetPatientDocId,
          data: {}, // 空对象足以触发 updatedAt 更新
        });
        
        console.log(`✅ [Lifecycle] 已更新患者活跃时间 (DocId: ${targetPatientDocId})`);
      } catch (err) {
        console.error('[Lifecycle] ❌ 更新患者活跃时间失败:', err);
      }
    }
    else {
      console.warn('[Lifecycle] ❌ 未找到目标患者 DocumentId');
    }
  },
};