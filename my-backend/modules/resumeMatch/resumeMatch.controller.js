
/**
 * 简历匹配趣味模块 - 控制器
 * 使用 store 作为唯一数据源，扁平字段结构
 * 字段：id, company, job, desc, score, advantage, advice, createTime
 */

const store = require('../../store');

/**
 * 模拟AI匹配分析
 * 根据岗位信息生成匹配度评分、建议和优势
 */
function simulateMatch(company, job, desc) {
  // 模拟评分：60~95之间的随机整数
  const score = Math.floor(Math.random() * 36) + 60;

  // 模拟建议
  const advicePool = [
    '建议在简历中突出项目管理经验，强调交付成果',
    '建议补充数据分析相关案例，量化业务价值',
    '建议增加跨部门协作经验的描述',
    '建议强调用户增长或产品迭代的实际数据',
    '建议补充技术理解能力，展示与研发团队的协作案例',
    '建议在简历中体现对行业趋势的洞察力',
    '建议增加从0到1产品搭建的经历描述',
    '建议突出需求分析和用户调研的方法论'
  ];

  // 模拟优势
  const advantagePool = [
    '具备完整的产品生命周期管理经验',
    '擅长数据驱动的产品决策',
    '有丰富的B端产品设计和落地经验',
    '具备良好的跨团队沟通与协调能力',
    '有从0到1的产品搭建成功案例',
    '熟悉敏捷开发流程，交付能力强',
    '具备行业洞察和竞品分析能力',
    '有用户增长和留存优化的实战经验'
  ];

  // 随机选取3条建议和3条优势
  const shuffle = (arr) => arr.sort(() => Math.random() - 0.5);
  const advice = shuffle([...advicePool]).slice(0, 3);
  const advantage = shuffle([...advantagePool]).slice(0, 3);

  return { score, advice, advantage };
}

/**
 * 提交匹配信息
 * POST /api/match/submit
 */
function submit(req, res) {
  try {
    const { company, job, desc } = req.body;

    if (!company || !job) {
      return res.json({ code: 400, msg: '公司名和岗位名不能为空', data: null });
    }

    const matchResult = simulateMatch(company, job, desc);

    const record = store.addMatchRecord({
      company,
      job,
      desc: desc || '',
      score: matchResult.score,
      advantage: matchResult.advantage,
      advice: matchResult.advice
    });

    res.json({ code: 200, msg: '匹配完成', data: record });
  } catch (e) {
    res.json({ code: 500, msg: '匹配失败', data: null });
  }
}

/**
 * 获取匹配历史记录
 * GET /api/match/list
 */
function getList(req, res) {
  try {
    const data = store.getMatchList();
    res.json({ code: 200, msg: '获取成功', data });
  } catch (e) {
    res.json({ code: 500, msg: '获取失败', data: null });
  }
}

module.exports = {
  submit,
  getList
};
