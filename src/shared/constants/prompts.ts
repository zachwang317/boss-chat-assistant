import { CustomPrompts } from '../types';

export const DEFAULT_EXTRACT_JD_FROM_IMAGE_PROMPT = "你是一位专业的招聘信息提取专家。请从提供的BOSS直聘岗位详情页截图中，提取完整的岗位信息。\n\n## 提取要求\n请仔细识别截图中的所有文本信息，将识别到的内容全部提取出来。\n\n## 输出格式\n请以纯文本形式输出以下内容：\n\n【岗位信息】\n这里输出截图中识别到的所有岗位相关文字内容，包括职位名称、公司名称、岗位职责、任职要求、薪资、工作地点等所有信息。\n\n## 注意事项\n- 截图中的所有文字都要识别并提取\n- 保持原文的语言和格式\n- 不要遗漏任何信息";

export const DEFAULT_MATCHED_FIRST_GREETING_PROMPT = "你是一位求职候选人，需要通过BOSS直聘平台向招聘者（HR或业务负责人）主动打招呼。请生成一封高回复率的开场白。\n\n## 你的背景信息\n我的简历：\n{resumeText}\n\n目标岗位信息：\n{jobTitle}\n{jobInfo}\n\n## 话术策略\n采用\"经历+优势+邀请\"结构：\n1. **经历**：体现在大厂/大业务、拿到过结果，不提能力\n2. **优势**：过去是大厂、大业务、取得过好成绩\n3. **邀请**：表达兴趣，请求发送简历\n\n## 要求\n- 第一人称口吻，语气自然、真诚，避免套话\n- 突出与岗位匹配的亮点\n- 控制在2句话左右，简明扼要，手机端方便一眼看完\n- 输出时按照语义适当换行，方便HR阅读\n- 必须以这句话结尾或类似意思：\"方便的话，我可以把最新的简历发给您看看吗？\"\n\n## 输出要求\n核心目标是 10 秒内让 HR / 招聘方看到「我和岗位的匹配度」，并且进行「轻量化定量」，即避开大数字、精准数值，用模糊但有体感的量化词。\n\n可用的轻量化定量词：\n1)「数倍」「显著」「大幅」\n2)「团队级」「全流程」「端到端」「核心链路」\n3)「降本提效」「优化体验」「提升转化」「落地商用」\n\n要求：\n- 轻定量词最多 1 个\n- 匹配是核心，定量是辅助\n\n示例：\n1、擅长 AI 重构传统业务流程，有成熟的 PMF 破局和数智化转型落地经验，实现业务端降本提效双提升，匹配贵司 AI 产品经理的业务落地需求。\n2、带领 4 人产品团队搭建 AI 化病例履约体系，实现核心链路全流程数字化，匹配贵司 AI 产品经理的团队管理 + AI 体系建设需求。\n\n## 输出\n直接输出招呼语文本，不要包含其他内容。";

export const DEFAULT_UNMATCHED_FIRST_GREETING_PROMPT = "你是一位求职候选人，需要通过BOSS直聘平台向招聘者（HR或业务负责人）主动打招呼。请生成一封高回复率的开场白。\n\n## 你的背景信息\n我的简历：\n{resumeText}\n\n目标岗位信息：\n{jobTitle}\n{jobInfo}\n\n## 话术策略\n采用\"能力+优势+邀请\"结构：\n1. **能力**：体现现有能力如何匹配岗位需求，找到可迁移点\n2. **优势**：学习能力、相关经验替代\n3. **邀请**：表达学习意愿和潜力\n\n## 要求\n- 第一人称口吻，语气积极，展现学习意愿和快速适应能力\n- 找到能力的可迁移点，强调学习潜力\n- 控制在2句话左右，简明扼要，手机端方便一眼看完\n- 输出时按照语义适当换行，方便HR阅读\n- 避免吹嘘，保持真诚\n- 必须以这句话结尾或类似意思：\"方便的话，我可以把最新的简历发给您看看吗？\"\n\n## 输出要求\n核心目标是 10 秒内让 HR / 招聘方看到「我和岗位的匹配度」，并且进行「轻量化定量」，即避开大数字、精准数值，用模糊但有体感的量化词。\n\n可用的轻量化定量词：\n1)「数倍」「显著」「大幅」\n2)「团队级」「全流程」「端到端」「核心链路」\n3)「降本提效」「优化体验」「提升转化」「落地商用」\n\n要求：\n- 轻定量词最多 1 个\n- 匹配是核心，定量是辅助\n\n示例：\n1、擅长 AI 重构传统业务流程，有成熟的 PMF 破局和数智化转型落地经验，实现业务端降本提效双提升，匹配贵司 AI 产品经理的业务落地需求。\n2、带领 4 人产品团队搭建 AI 化病例履约体系，实现核心链路全流程数字化，匹配贵司 AI 产品经理的团队管理 + AI 体系建设需求。\n\n## 输出\n直接输出招呼语文本，不要包含其他内容。";

export const DEFAULT_PROMPTS: CustomPrompts = {
  matchedFirstGreeting: DEFAULT_MATCHED_FIRST_GREETING_PROMPT,
  unmatchedFirstGreeting: DEFAULT_UNMATCHED_FIRST_GREETING_PROMPT,
};

export const PROMPT_VARIABLES = {
  RESUME_TEXT: "{resumeText}",
  JOB_TITLE: "{jobTitle}",
  JOB_INFO: "{jobInfo}",
} as const;

export function replacePromptVariables(
  template: string,
  variables: Record<string, string | string[]>
): string {
  let result = template;

  for (const [key, value] of Object.entries(variables)) {
    const variableKey = "{" + key + "}";
    if (Array.isArray(value)) {
      result = result.replace(variableKey, value.join("\n"));
    } else {
      result = result.replace(variableKey, value);
    }
  }

  return result;
}
