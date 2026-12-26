import { LedDot, Ruler } from './DotMatrix';

const STEPS = [
  {
    code: '01',
    tag: 'POOL',
    title: '先圈池子',
    text: '全部在线、蓝标、头部或新人，再随手补一个口味词。池子越对味，摇出来越省心。',
  },
  {
    code: '02',
    tag: 'ROLL',
    title: '手气开摇',
    text: '点「今天冲哪个？」或按 R，卡带开始翻人。手机打开时，直接晃一下也能换人。',
  },
  {
    code: '03',
    tag: 'OPEN',
    title: '就冲她了',
    text: '停在谁就是谁，点「就冲她了」直达 X 主页。不合眼缘？换一个，或者回看刚才的。',
  },
];

export function HowItWorks() {
  return (
    <section className="how" id="how" aria-labelledby="how-title">
      <div className="how__inner">
        <div className="how__head">
          <div>
            <div className="how__kicker-row">
              <span className="mono-label">04 // PROTOCOL</span>
              <LedDot tone="on" />
            </div>
            <h2 id="how-title">三步，不许再纠结。</h2>
          </div>
          <p className="how__desc">不是命运，是帮你把「随便」变得像样一点。</p>
        </div>

        <Ruler />

        <ol className="how__steps">
          {STEPS.map((step) => (
            <li key={step.code} className="how__card">
              <div className="how__card-top">
                <span className="how__code">{step.code}</span>
                <span className="how__tag">{step.tag}</span>
              </div>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
