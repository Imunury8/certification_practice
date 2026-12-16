import { lessonVisuals } from "@/lib/lessonVisuals";
import { LessonVisual } from "./LessonVisual";
import Link from "next/link";
import { Lightbulb } from "lucide-react";
import type { ConceptItem } from "@/lib/concepts";

function DetailItem({ detail }: { detail: string }) {
  const isSubBullet = detail.startsWith("- ");
  const rawText = isSubBullet ? detail.substring(2) : detail;
  const colonIndex = rawText.indexOf(":");

  if (colonIndex > 0 && colonIndex < 35) {
    const label = rawText.substring(0, colonIndex).trim();
    const value = rawText.substring(colonIndex + 1).trim();

    let tagType = "tag-default";
    if (/^[ABCDK]급|^[가-힣]*화재|화재\s*분류/.test(label)) {
      tagType = "tag-fireclass";
      if (label.startsWith("A급")) tagType += " fire-a";
      else if (label.startsWith("B급")) tagType += " fire-b";
      else if (label.startsWith("C급")) tagType += " fire-c";
      else if (label.startsWith("D급")) tagType += " fire-d";
      else if (label.startsWith("K급")) tagType += " fire-k";
    } else if (/암기|줄임말|연상|스토리|비법/.test(label)) {
      tagType = "tag-mnemonic";
    } else if (/소화|소화약제|방화/.test(label)) {
      tagType = "tag-fire";
    } else if (/주의|엄금|금지|위험/.test(label)) {
      tagType = "tag-alert";
    } else if (/인화점|발화점|연소점|공식|계산|증기비중|상태방정식/.test(label)) {
      tagType = "tag-calc";
    } else if (/품명|지정수량|수용성|비수용성/.test(label)) {
      tagType = "tag-qty";
    }

    return (
      <li className={`concept-detail-item with-tag ${isSubBullet ? "sub-bullet" : ""}`}>
        <span className={`concept-tag ${tagType}`}>{label}</span>
        <span className="concept-val">{value}</span>
      </li>
    );
  }

  return (
    <li className={`concept-detail-item ${isSubBullet ? "sub-bullet" : ""}`}>
      {rawText}
    </li>
  );
}

export function ConceptCard({ item, anchor, showDiagramFirst, studyHref, visualLesson = false }: {
  visualLesson?: boolean;
  studyHref?: string;
  item: ConceptItem;
  anchor: string;
  showDiagramFirst: boolean;
}) {
  const title = item.title ?? item.term;
  const renderIllustration = (url: string, alt: string, label: string) => (
    <figure className="concept-illustration">
      <div className="concept-image-container" role="region" aria-label={label} tabIndex={showDiagramFirst ? 0 : undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt={alt} className="concept-image" loading="lazy" />
      </div>
      {showDiagramFirst && (
        <figcaption>
          <span className="concept-illustration-scroll-hint">좌우로 밀어 보기</span>
          <a href={url} target="_blank" rel="noreferrer" aria-label={`${label} 크게 보기`}>도식 크게 보기</a>
        </figcaption>
      )}
    </figure>
  );
  const illustration = !visualLesson && item.imageUrl && renderIllustration(item.imageUrl, item.imageAlt ?? title, `${title} 도식`);

  return (
    <div className="concept-card" id={anchor}>
      <div className="card-head"><h4>{title}</h4></div>
      <p className="concept-summary">{item.summary}</p>
      {visualLesson && <LessonVisual title={title} url={item.imageUrl} alt={item.imageAlt} visual={lessonVisuals[item.term]} />}
      {showDiagramFirst && illustration}
      {item.details.length > 0 && (
        <ul className="concept-detail-list">
          {item.details.map((detail, index) => <DetailItem key={index} detail={detail} />)}
        </ul>
      )}
      {item.exampleTables && (
        <div className="concept-example-tables">
          {item.exampleTables.map((example, tableIndex) => (
            <div className="concept-table-block" key={example.caption}>
              {example.comparison && (
                <p className="concept-comparison-hint" id={`${anchor}-table-hint-${tableIndex}`}>
                  좌우로 밀어 비교하세요. 류 이름은 고정되어 있고, 제4류의 /는 비수용성 / 수용성 순서입니다.
                </p>
              )}
              <div className="concept-table-scroll" tabIndex={0} role="region" aria-label={example.caption} aria-describedby={example.comparison ? `${anchor}-table-hint-${tableIndex}` : undefined}>
                <table className={`concept-example-table${example.wide ? " concept-example-table-wide" : ""}${example.comparison ? " concept-example-table-comparison" : ""}`}>
                  <caption>{example.caption}</caption>
                  <thead>
                    <tr>{example.headers.map((header) => <th scope="col" key={header}>{header}</th>)}</tr>
                  </thead>
                  <tbody>
                    {example.rows.map((row, rowIndex) => (
                      <tr key={rowIndex}>
                        {row.map((cell, cellIndex) => {
                          const content = typeof cell === "string" ? cell : (
                            <span className="concept-table-color">
                              <span className="concept-table-swatches" aria-hidden="true">
                                {cell.swatches.map((color) => <span key={color} style={{ backgroundColor: color }} />)}
                              </span>
                              {cell.label}
                            </span>
                          );
                          return example.comparison && cellIndex === 0
                            ? <th scope="row" key={cellIndex}>{content}</th>
                            : <td key={cellIndex}>{content}</td>;
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}
      {!showDiagramFirst && illustration}
      {item.referenceImage && (
        <details className="concept-image-reference">
          <summary>{item.referenceImage.label}</summary>
          {renderIllustration(item.referenceImage.url, item.referenceImage.alt, `${title} 첨부 원본`)}
        </details>
      )}
      {studyHref && <Link className="study-link" href={studyHref}>학습 상태 · 즐겨찾기 · 메모 →</Link>}
      {item.examTip && (
        <div className="tip">
          <Lightbulb size={16} aria-hidden="true" />
          <span>{item.examTip}</span>
        </div>
      )}
    </div>
  );
}
