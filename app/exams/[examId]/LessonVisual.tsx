import { useRef } from "react";
import { Maximize2, X } from "lucide-react";
import type { Scene, Visual } from "@/lib/lessonVisuals";
import "./visual.css";

const ink = "#16375a",
  blue = "#2265bd",
  aqua = "#087f88",
  fire = "#d84d23",
  sky = "#c5e5fa",
  sand = "#ffe3c5";
const x = [80, 240, 400];
const line = (d: string, color = ink, width = 4) => (
  <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
);
function arrow(a: number, b: number, c: number, d: number, color = blue) {
  const angle = (Math.atan2(d - b, c - a) * 180) / Math.PI;
  return (
    <g>
      {line("M" + a + " " + b + "L" + c + " " + d, color, 3)}
      <path transform={`translate(${c} ${d}) rotate(${angle})`} d="M1 0L-11 -6V6Z" fill={color} />
    </g>
  );
}
function block(cx: number, cy: number, w: number, h: number, color = sky) {
  return (
    <rect x={cx - w / 2} y={cy - h / 2} width={w} height={h} rx={4} fill={color} stroke={ink} strokeWidth="2" />
  );
}
function dot(cx: number, cy: number, r = 6, color = fire) {
  return <circle cx={cx} cy={cy} r={r} fill={color} />;
}
function wheel(cx: number, reverse = false) {
  return (
    <g transform={`translate(${cx} 60) scale(${reverse ? -1 : 1} 1)`}>
      <circle r="42" fill={sky} stroke={ink} strokeWidth="3" />
      {dot(0, 0, 7, ink)}
      {line("M-26 0A26 26 0 0 1 26 0", blue)}
      {arrow(26, 0, 23, 12)}
    </g>
  );
}
function flame(cx: number, scale: number) {
  return (
    <g transform={`translate(${cx} 100) scale(${scale})`}>
      <path d="M0 0C-48 -4 -26 -44 -7 -60L-6 -39Q11 -60 6 -83C47 -47 42 -2 0 0Z" fill={fire} />
      <path d="M0 0Q-22 -9 7 -43Q30 -6 0 0" fill="#ffbf49" />
    </g>
  );
}
function drawing(kind: Scene, caption: string, labels: string[]) {
  const focus = (
    <g>
      {dot(240, 60, 15, "#ff743644")}
      {dot(240, 60, 7)}
    </g>
  );
  const rail = line("M55 90H425", ink, 5);
  switch (kind) {
    case "rod":
      return (
        <>
          {block(240, 60, 360, 26, sand)}
          {Array.from({ length: 12 }, (_, i) => (
            <circle key={i} cx={75 + 30 * i} cy="60" r="9" fill={i < 4 ? fire : i < 8 ? "#efa443" : blue} />
          ))}
          {arrow(80, 28, 390, 28, fire)}
          {flame(63, 0.36)}
        </>
      );
    case "waves":
      return (
        <>
          {flame(68, 1)}
          {[30, 58, 86].map((y) => (
            <g key={y} transform={`translate(115 ${y})`}>
              {line("M0 0q15 -20 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0", fire, 3)}
              {arrow(240, 0, 264, 0, fire)}
            </g>
          ))}
          {block(400, 58, 18, 88)}
        </>
      );
    case "loop":
      return (
        <>
          {line("M75 60C75 0 405 0 405 60", fire)}
          {line("M405 60C405 120 75 120 75 60", aqua)}
          {arrow(220, 15, 260, 15, fire)}
          {arrow(260, 105, 220, 105, aqua)}
          {arrow(75, 71, 75, 46, fire)}
          {arrow(405, 46, 405, 71, aqua)}
        </>
      );
    case "fire":
    case "spark":
      return (
        <>
          {rail}
          {flame(80, 0.38)}
          {flame(240, 0.76)}
          {kind === "fire" ? flame(400, 1.04) : line("M380 46l40 40m0 -40l-40 40", fire)}
          {arrow(128, 60, 183, 60)}
          {arrow(294, 60, 349, 60)}
        </>
      );
    case "triangle":
      return (
        <>
          <path d="M80 92L240 18L400 92Z" fill={sand} stroke={ink} strokeWidth="3" />
          {dot(80, 92, 11, aqua)}
          {dot(240, 18, 11)}
          {dot(400, 92, 11, blue)}
          {flame(240, 0.67)}
        </>
      );
    case "pyramid": {
      const layers = labels[0].includes("지혜") ? [...labels, "데이터 D"] : labels;
      const step = 136 / layers.length;
      return (
        <>
          {layers.map((v, i) => {
            const y = 7 + step * i,
              w = 58 + 32 * i;
            return (
              <g key={v}>
                <path
                  d={`M${240 - w} ${y}h${2 * w}l29 ${step - 3}H${240 - w - 29}Z`}
                  fill={[fire, blue, aqua, ink][i]}
                />
                {label(v, 240, y + step / 2 + 5, "white")}
              </g>
            );
          })}
        </>
      );
    }
    case "press":
      return (
        <>
          {block(240, 89, 280, 20)}
          {[145, 192, 240, 288, 335].map((i) => (
            <g key={i}>{arrow(i, 16, i, 72, fire)}</g>
          ))}
        </>
      );
    case "float":
    case "depth":
    case "dilute":
      return (
        <>
          {(kind === "dilute" ? [85, 395] : [240]).map((cx, i) => (
            <g key={cx} transform={`translate(${cx} 0)`}>
              <rect x="-62" y={i ? 38 : 67} width="124" height={i ? 66 : 37} fill={sky} />
              {line("M-62 14V104H62V14")}
              {kind === "dilute" &&
                [-38, 0, 38].map((n, j) => (
                  <circle key={n} cx={n} cy={i ? 50 + j * 20 : 74 + j * 11} r="5" fill={aqua} />
                ))}
            </g>
          ))}
          {kind === "float" ? (
            <>
              {block(240, 58, 63, 45, sand)}
              {arrow(240, 99, 240, 50, aqua)}
              {arrow(144, 52, 144, 99, fire)}
            </>
          ) : kind === "depth" ? (
            <>
              {line("M100 67H385M100 100H385", blue, 2)}
              {arrow(336, 67, 336, 101, fire)}
              {dot(240, 98)}
            </>
          ) : (
            arrow(177, 60, 302, 60)
          )}
        </>
      );
    case "pipe":
    case "nozzle":
      return (
        <>
          {kind === "pipe" ? (
            block(240, 60, 350, 62)
          ) : (
            <path d="M60 20H165L290 40H420V80H290L165 100H60Z" fill={sky} stroke={ink} strokeWidth="3" />
          )}
          <ellipse
            cx="60"
            cy="60"
            rx="12"
            ry={kind === "pipe" ? 31 : 40}
            fill="#99cee9"
            stroke={ink}
            strokeWidth="2"
          />
          {arrow(94, 60, 151, 60)}
          {arrow(194, 60, 267, 60)}
          {arrow(299, 60, 397, 60, aqua)}
        </>
      );
    case "piston":
      return (
        <>
          <path d="M67 61H129V88H306V46H410V107H67Z" fill={sky} stroke={ink} strokeWidth="3" />
          {block(98, 57, 62, 10)}
          {block(358, 42, 105, 10)}
          {arrow(98, 10, 98, 50, fire)}
          {arrow(358, 40, 358, 6, fire)}
          {arrow(188, 97, 265, 97)}
        </>
      );
    case "wire":
      return (
        <>
          {block(240, 60, 363, 39)}
          {x.map((cx) => (
            <g key={cx}>
              {dot(cx, 60, 8, blue)}
              {arrow(cx - 18, 24, cx + 18, 24, fire)}
            </g>
          ))}
          {dot(160, 60, 8, aqua)}
          {dot(320, 60, 8, aqua)}
        </>
      );
    case "series":
      if (caption.startsWith("R =") || caption.startsWith("저항이 일정"))
        return (
          <>
            {line("M50 60H430")}
            {arrow(72, 60, 155, 60)}
            {block(240, 60, 119, 33)}
            {dot(50, 60)}
            {dot(430, 60)}
            {label("R", 240, 67, ink)}
          </>
        );
      return (
        <>
          {line("M35 60H450")}
          {arrow(55, 60, 130, 60)}
          {block(240, 60, 85, 32)}
          {block(400, 60, 85, 32, sand)}
          {dot(35, 60)}
          {dot(450, 60)}
        </>
      );
    case "parallel":
      return (
        <>
          {line("M30 60H150V27H375V93H150V60M375 60H450")}
          {arrow(50, 60, 115, 60)}
          {block(240, 27, 83, 30)}
          {block(320, 93, 83, 30, sand)}
          {arrow(175, 93, 237, 93, fire)}
          {dot(150, 60, 5, ink)}
          {dot(375, 60, 5, ink)}
        </>
      );
    case "earth":
      return (
        <>
          {block(85, 52, 80, 70)}
          {line("M125 52H395V80M363 80H427M374 91H416M384 102H406", aqua)}
          {dot(125, 52)}
        </>
      );
    case "and":
    case "or":
      return (
        <>
          {line("M80 92V40H198M400 92V80H277M282 60H338V16")}
          {dot(80, 92)}
          {dot(400, 92)}
          <path
            d={
              kind === "and"
                ? "M196 22H245A38 38 0 0 1 245 98H196Z"
                : "M185 22Q230 60 185 98Q266 98 295 60Q266 22 185 22Z"
            }
            stroke={ink}
            strokeWidth="3"
            fill={sky}
          />
          <text x="236" y="68" fontWeight="bold" fontSize="22" fill={ink}>
            {kind === "and" ? "&" : "≥1"}
          </text>
        </>
      );
    case "match":
      return (
        <>
          {x.map((cx) => (
            <g key={cx}>
              {block(cx, 30, 78, 36)}
              {line(`M${cx} 50v24`, blue, 2)}
              {dot(cx, 90, 15, aqua)}
            </g>
          ))}
        </>
      );
    case "rollers":
      return (
        <>
          {wheel(195)}
          {wheel(285, true)}
          {arrow(240, 8, 240, 45, fire)}
          {focus}
        </>
      );
    case "pinch":
      return (
        <>
          {wheel(195)}
          {block(265, 60, 42, 92)}
          {focus}
        </>
      );
    case "crush":
      return (
        <>
          {block(151, 60, 129, 56)}
          {block(292, 60, 65, 94)}
          {arrow(145, 60, 231, 60, fire)}
          {focus}
        </>
      );
    case "belt":
      return (
        <>
          {wheel(240)}
          {line("M50 18H240A42 42 0 0 1 282 60", ink, 7)}
          {arrow(100, 32, 188, 32)}
          {dot(240, 18, 8)}
        </>
      );
    case "shaft":
      return (
        <>
          {block(326, 60, 158, 41)}
          {wheel(240)}
          {line("M60 30Q148 25 194 74T268 66", fire, 6)}
          {dot(194, 74)}
        </>
      );
    case "blade":
      return (
        <>
          {block(308, 75, 230, 24)}
          <path d="M117 16H246V63L117 26Z" fill={sky} stroke={ink} strokeWidth="3" />
          {arrow(152, 46, 152, 88, fire)}
          {focus}
        </>
      );
    case "shield":
      return (
        <>
          {wheel(175)}
          {line("M175 8A52 52 0 0 1 175 112", aqua, 10)}
          {dot(205, 59, 5)}
          {dot(390, 26, 14, ink)}
          {line("M390 42V78L376 105M390 78L404 105M368 56H410", ink, 7)}
        </>
      );
    case "limits":
      return (
        <>
          {block(240, 60, 420, 36)}
          <path d="M150 43H330V77H150Z" fill={aqua} />
          {[150, 330].map((cx, i) => (
            <g key={cx}>
              {line(`M${cx} 30V90`, ink, 2)}
              {(!caption.includes("EL") || caption.startsWith(i ? "U" : "L")) && arrow(cx, 4, cx, 35, fire)}
            </g>
          ))}
          {arrow(32, 103, 450, 103)}
        </>
      );
    case "frame":
    case "brace":
    case "tie":
    case "toe":
      return (
        <>
          {line("M80 105V10M295 105V10M80 30H295M80 84H295", ink, 6)}
          {line("M80 84L295 30M80 30L295 84", kind === "brace" ? fire : blue)}
          {block(187, 87, 260, 9)}
          {kind === "toe" && block(301, 73, 10, 26, sand)}
          {kind === "tie" ? (
            <>
              {block(415, 59, 38, 105)}
              {line("M295 30H395M295 84H395", fire, 6)}
            </>
          ) : (
            arrow(391, 47, kind === "brace" ? 224 : 308, kind === "brace" ? 49 : 72, fire)
          )}
        </>
      );
    case "cover":
      return (
        <>
          {block(105, 72, 160, 38)}
          {block(375, 72, 160, 38)}
          {block(240, 45, 167, 16, sand)}
          {arrow(240, 5, 240, 32, fire)}
        </>
      );
    case "form":
    case "support":
      return (
        <>
          {block(240, 40, 254, 42)}
          {line("M107 14V66H373V14", ink, 7)}
          {kind === "support" && (
            <>
              {line("M140 66V106M340 66V106M85 107H395", aqua, 7)}
              {arrow(240, 22, 240, 99, fire)}
            </>
          )}
        </>
      );
    case "soil":
    case "heave":
    case "boil":
      return (
        <>
          <path
            d={
              kind === "heave" ? "M40 14H140V86Q240 27 340 86V14H440V115H40Z" : "M40 14H140V86H340V14H440V115H40Z"
            }
            fill={sand}
          />
          {line("M140 12V100M340 12V100", ink, 6)}
          {kind === "soil" ? (
            <>
              {block(240, 48, 194, 12)}
              {arrow(60, 48, 130, 48, fire)}
              {arrow(420, 48, 350, 48, fire)}
            </>
          ) : kind === "heave" ? (
            arrow(240, 90, 240, 24, fire)
          ) : (
            [190, 240, 290].map((cx) => (
              <g key={cx}>
                {arrow(cx, 104, cx, 34)}
                {dot(cx - 13, 59, 4, ink)}
                {dot(cx + 13, 76, 5, ink)}
              </g>
            ))
          )}
        </>
      );
    case "scatter":
    case "sigmoid":
      return (
        <>
          {line("M70 9V108H412", ink, 2)}
          {kind === "scatter" ? (
            <>
              {line("M80 99L396 16", aqua, 3)}
              {Array.from({ length: 21 }, (_, i) => (
                <circle key={i} cx={92 + i * 15} cy={94 - 3.8 * i + Math.sin(i * 8) * 12} r="4" fill={blue} />
              ))}
              {line("M242 56V68", fire, 3)}
              {dot(242, 68, 4)}
            </>
          ) : (
            <>
              {line("M79 102C278 102 202 12 401 12", aqua, 5)}
              {dot(240, 57)}
            </>
          )}
        </>
      );
    case "sets":
      return (
        <>
          <ellipse cx="199" cy="60" rx="86" ry="51" fill={blue} opacity=".66" />
          <ellipse cx="281" cy="60" rx="86" ry="51" fill={aqua} opacity=".6" />
          {dot(240, 60, 7, "white")}
        </>
      );
    case "folds":
      return (
        <>
          {[0, 1, 2].map((i) => (
            <g key={i}>
              {x.map((cx, j) => (
                <g key={j}>
                  {block(cx, 23 + 37 * i, 145, 29, i === j ? sand : sky)}
                  <text x={cx} y={29 + 37 * i} fill={ink} fontSize="15">
                    {i === j ? "검증" : "학습"}
                  </text>
                </g>
              ))}
            </g>
          ))}
        </>
      );
    case "box":
      return (
        <>
          {line("M116 60H364M116 44V76M364 44V76")}
          {block(240, 60, 145, 65)}
          {line("M222 28V92", aqua)}
          {dot(65, 60)}
          {dot(416, 60)}
        </>
      );
    case "molecule":
      return (
        <>
          {line("M80 54H400M80 66H400")}
          {x.map((cx, i) => (
            <g key={cx}>
              {dot(cx, 60, 30, i === 1 ? ink : fire)}
              <text x={cx} y="68" fontSize="24" fill="white">
                {i === 1 ? "C" : "O"}
              </text>
            </g>
          ))}
        </>
      );
    case "split":
    case "merge":
      return (
        <>
          {[80, 400].map((cx, i) => (
            <g key={cx}>
              {kind === "split"
                ? arrow(240, 49, cx + (i ? -26 : 26), 94)
                : arrow(cx, 94, 240 + (i ? 24 : -24), 49)}
              {block(cx, 116, 152, 43)}
              {label(labels[i * 2], cx, 123, ink, 142)}
            </g>
          ))}
          {block(240, 26, 178, 42, sand)}
          {label(labels[1], 240, 33, ink)}
        </>
      );
    case "flow":
    case "compare":
    case "times":
    case "minus":
    case "plus":
    case "ratio": {
      const symbol = { flow: "→", compare: "", times: "×", minus: "−", plus: "+", ratio: "÷" }[kind];
      return (
        <>
          {x.map((cx, i) => (
            <g key={cx}>
              <rect
                x={cx - 66}
                y={24}
                width="132"
                height="72"
                rx="13"
                fill={[blue, aqua, kind === "compare" ? ink : fire][i]}
              />
              {label(labels[i], cx, 67, "white", 120)}
            </g>
          ))}
          <g fill={ink} fontSize="26" fontWeight="bold">
            <text x="160" y="69">
              {symbol}
            </text>
            <text x="320" y="69">
              {kind === "compare" || kind === "flow" ? symbol : "="}
            </text>
          </g>
        </>
      );
    }
  }
}

function label(value: string, cx: number, cy: number, fill: string, width = 149) {
  const units = Array.from(value).reduce((n, c) => n + (/[ -~]/.test(c) ? 0.58 : 1), 0);
  return (
    <text x={cx} y={cy} fontWeight="700" fontSize={Math.min(20, width / units)} fill={fill}>
      {value}
    </text>
  );
}
function Graphic({ visual }: { visual: Visual }) {
  const [kind, left, middle, right, caption] = visual;
  const labels = [left, middle, right];
  const boxed = ["flow", "compare", "times", "minus", "plus", "ratio"].includes(kind);
  return (
    <span className="lv-diagram">
      <svg
        viewBox={boxed ? "0 10 480 100" : "0 0 480 154"}
        role="img"
        aria-label={[...labels, caption].join(" · ")}
        textAnchor="middle"
      >
        {drawing(kind, caption, labels)}
        {!boxed &&
          kind !== "pyramid" &&
          kind !== "merge" &&
          kind !== "split" &&
          labels.map((value, i) => <g key={i}>{label(value, x[i], 142, ink)}</g>)}
      </svg>
      <span>{caption}</span>
    </span>
  );
}
export function LessonVisual({
  title,
  url,
  alt,
  visual,
}: {
  title: string;
  url?: string;
  alt?: string;
  visual?: Visual;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  if (!url && !visual) return null;
  // Preserve existing local SVG artwork at its natural aspect ratio.
  const image = url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt={alt ?? title} loading="lazy" />
  ) : visual ? (
    <Graphic visual={visual} />
  ) : null;
  return (
    <figure className="lv">
      <button
        type="button"
        className="lv-preview"
        aria-label={title + " 도식 크게 보기"}
        onClick={() => dialog.current?.showModal()}
      >
        {image}
        <span className="lv-expand">
          <Maximize2 size={15} />
        </span>
      </button>
      <dialog
        ref={dialog}
        aria-label={title + " 도식"}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialog.current?.close();
        }}
      >
        <header>
          <strong>{title}</strong>
          <button type="button" aria-label="도식 닫기" onClick={() => dialog.current?.close()}>
            <X size={20} />
          </button>
        </header>
        <div className="lv-zoom" tabIndex={0}>
          {image}
        </div>
      </dialog>
    </figure>
  );
}
