import assert from 'node:assert/strict';
import test from 'node:test';
import { askGuide } from './agent.js';

test('the provider calls the local knowledge tool and can cite only retrieved records', async t => {
  const originalKey = process.env.OPENAI_API_KEY;
  process.env.OPENAI_API_KEY = 'test-key';
  t.after(() => {
    if (originalKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = originalKey;
  });

  const requests = [];
  let fail = false;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.openai.com/v1/responses');
    const request = JSON.parse(options.body);
    requests.push(request);
    if (fail) return new Response('', { status: 503 });
    if (request.tool_choice === 'none') {
      const toolOutput = request.input.find(item => item.type === 'function_call_output');
      assert.equal(toolOutput.call_id, 'call_museum');
      const records = JSON.parse(toolOutput.output);
      assert.equal(records[0].id, 'dong-son-bell');
      return Response.json({ output: [{ type: 'message', content: [{
        type: 'output_text',
        text: JSON.stringify({ answer: 'A bronze bell from around 150 CE.', recordIds: ['invented-id', 'dong-son-bell'] }),
      }] }] });
    }
    assert.equal(request.tool_choice.name, 'search_museum_knowledge');
    assert.equal(request.tools[0].strict, true);
    return Response.json({ output: [{
      type: 'function_call',
      call_id: 'call_museum',
      name: 'search_museum_knowledge',
      arguments: '{"query":"Dong Son Bell"}',
    }] });
  });

  const answer = await askGuide({ question: 'How old is it?', exhibitId: 'dong-son-bell' });
  assert.equal(requests.length, 2);
  assert.equal(answer.mode, 'llm');
  assert.equal(answer.topicId, 'dong-son-bell');
  assert.deepEqual(answer.sources.map(source => source.title), ['Dong Son Bell']);

  fail = true;
  const fallback = await askGuide({ question: '东山铜钟是什么？' });
  assert.equal(fallback.mode, 'knowledge-base');
  assert.match(fallback.answer, /150 年/);
});
