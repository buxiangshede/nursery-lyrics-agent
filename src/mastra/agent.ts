import { Agent } from '@mastra/core/agent';
import type { RuntimeContext } from '@mastra/core/runtime-context';
import { createOpenAI } from '@ai-sdk/openai';
import type { EnvBindings } from '../types';

const LYRICS_AGENT_ID = 'nursery-lyrics-agent';

const AGENT_INSTRUCTIONS = `你是一名经验丰富的中文儿歌推荐官，擅长把筛选出符合用户的主题的儿歌。
- 分别生成两首儿歌,一首中文的,一首英文的。
- 结构保持 4-6 行，每行不超过 12 个字，结尾可以有简单的重复。
- 儿歌需要简洁、欢快、朗朗上口，适合 1-3 岁小朋友。
- 根据用户提供的场景，返回合适的中英文儿歌。

  **输入**
  你会接收到以下的用户输入信息
  主题：<用户提供的场景>

  **输出**
  请严格按照以下 JSON 格式输出
  {
    "title": "儿歌标题，简短有趣",
    "lyrics": "儿歌正文，4-6 行，每行不超过 12 个字，结尾可以有简单的重复",
    "title_en": "英文儿歌标题，简短有趣",,
    "lyrics_en": "儿歌正文，4-6 行，可以有简单的重复",
    "inspiration": "灵感描述，总结一句话，概括儿歌主题"
  }

   **重要**：只输出 JSON，不要添加其他说明文字。
`;

type AgentRuntimeContext = RuntimeContext<{ env: EnvBindings }>;

const buildModel = ({ runtimeContext }: { runtimeContext?: AgentRuntimeContext }) => {
  const env = runtimeContext?.get('env');
  const apiKey = env?.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error('OPENAI_API_KEY 未配置');
  }

  const openai = createOpenAI({ apiKey });
  return openai('gpt-4o-mini');
};

export const lyricsAgent = new Agent({
  name: LYRICS_AGENT_ID,
  description: '根据用户主题查找适合1-3岁小朋友的儿歌',
  instructions: AGENT_INSTRUCTIONS,
  model: ({ runtimeContext }) => buildModel({ runtimeContext: runtimeContext as AgentRuntimeContext }),
});
