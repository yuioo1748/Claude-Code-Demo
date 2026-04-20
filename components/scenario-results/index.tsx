import { Addwii1Result } from './addwii-1';
import { Addwii2Result } from './addwii-2';
import { Addwii3Result } from './addwii-3';
import { Addwii5Result } from './addwii-5';
import { MicrojetAResult } from './microjet-A';
import { MicrojetBResult } from './microjet-B';
import { MicrojetCResult } from './microjet-C';
import { MicrojetDResult } from './microjet-D';
import { MicrojetEResult } from './microjet-E';

/**
 * 依 scenarioId 派發結果渲染器；沒專屬視圖時 fallback 到 JSON dump。
 */
export function ScenarioResultRenderer({
  scenarioId,
  result,
}: {
  scenarioId: string;
  result: unknown;
}) {
  if (!result) return null;

  switch (scenarioId) {
    case 'addwii-1':
      return <Addwii1Result result={result as never} />;
    case 'addwii-2':
      return <Addwii2Result result={result as never} />;
    case 'addwii-3':
      return <Addwii3Result result={result as never} />;
    case 'addwii-5':
      return <Addwii5Result result={result as never} />;
    case 'microjet-A':
      return <MicrojetAResult result={result as never} />;
    case 'microjet-B':
      return <MicrojetBResult result={result as never} />;
    case 'microjet-C':
      return <MicrojetCResult result={result as never} />;
    case 'microjet-D':
      return <MicrojetDResult result={result as never} />;
    case 'microjet-E':
      return <MicrojetEResult result={result as never} />;
    default:
      return (
        <section className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4">
          <h2 className="text-xs font-semibold text-emerald-300 tracking-wider uppercase mb-2">
            執行結果
          </h2>
          <pre className="text-[11px] font-mono text-zinc-300 whitespace-pre-wrap overflow-x-auto">
            {JSON.stringify(result, null, 2)}
          </pre>
        </section>
      );
  }
}
