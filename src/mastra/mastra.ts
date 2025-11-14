import { Mastra } from '@mastra/core';
import { lyricsAgent } from './agent';

const LYRICS_AGENT_ID = 'nursery-lyrics-agent';

export const mastra = new Mastra({
  agents: {
    [LYRICS_AGENT_ID]: lyricsAgent,
  },
});
