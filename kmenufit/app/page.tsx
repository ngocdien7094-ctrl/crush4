"use client";

import { useState } from "react";
import {
  GOALS,
  LANGUAGES,
  TONES,
  type Line,
  type MenuInput,
  type MenuOutput,
} from "@/lib/menufit";

const EMPTY: MenuInput = {
  menu: "",
  price: "",
  hours: "",
  target: "",
  goal: "place",
  tone: "plain",
  language: "ko+vi",
};

// The sample input from section 2 of the plan.
const SAMPLE: MenuInput = {
  menu: "모닝 세트: 아메리카노 + 소금빵",
  price: "모닝 세트 5,900원",
  hours: "모닝 세트는 오전 8~10시",
  target: "출근길 직장인, 등굣길 대학생",
  goal: "place",
  tone: "plain",
  language: "ko+vi",
};

type Result = { output: MenuOutput; unknownNumbers: string[] };

export default function Home() {
  const [input, setInput] = useState<MenuInput>(EMPTY);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const set = <K extends keyof MenuInput>(key: K, value: MenuInput[K]) =>
    setInput((prev) => ({ ...prev, [key]: value }));

  async function generate(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Có lỗi xảy ra.");
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page">
      <header className="header">
        <h1>
          K-MenuFit <span className="sub">메뉴핏 AI</span>
        </h1>
        <p>Món mới của quán → câu đăng bài cho từng kênh và kịch bản quay 20 giây. Giá giữ nguyên.</p>
      </header>

      <div className="layout">
        <form className="card form" onSubmit={generate}>
          <div className="form-head">
            <h2>Thông tin món</h2>
            <button type="button" className="link" onClick={() => setInput(SAMPLE)}>
              Điền ví dụ
            </button>
          </div>

          <Field label="Món và đặc điểm" ko="메뉴·특징" required>
            <textarea
              value={input.menu}
              onChange={(e) => set("menu", e.target.value)}
              placeholder="VD: 시그니처 아이스 솔티드 크림 라떼 (오트밀크 무료 변경)"
              rows={2}
              required
            />
          </Field>
          <Field label="Giá và combo" ko="가격·세트 구성">
            <input
              value={input.price}
              onChange={(e) => set("price", e.target.value)}
              placeholder="VD: 모닝 세트: 아메리카노 + 소금빵 5,900원"
            />
          </Field>
          <Field label="Giờ bán và điều kiện" ko="판매 시간·조건">
            <input
              value={input.hours}
              onChange={(e) => set("hours", e.target.value)}
              placeholder="VD: 오전 8~10시"
            />
          </Field>
          <Field label="Khách mục tiêu" ko="타깃 고객">
            <input
              value={input.target}
              onChange={(e) => set("target", e.target.value)}
              placeholder="VD: 출근길 직장인, 등굣길 대학생"
            />
          </Field>

          <Field label="Kênh và mục tiêu" ko="채널·목표">
            <Select value={input.goal} options={GOALS} onChange={(v) => set("goal", v)} />
          </Field>
          <div className="row">
            <Field label="Giọng văn" ko="톤">
              <Select value={input.tone} options={TONES} onChange={(v) => set("tone", v)} />
            </Field>
            <Field label="Ngôn ngữ" ko="출력 언어">
              <Select
                value={input.language}
                options={LANGUAGES}
                onChange={(v) => set("language", v)}
              />
            </Field>
          </div>

          <p className="hint">
            Ô nào để trống, AI sẽ không tự bịa mà đưa vào mục “Cần xác nhận”.
          </p>
          <button className="primary" disabled={loading}>
            {loading ? "Đang viết…" : "Tạo nội dung"}
          </button>
          {error && <p className="error">{error}</p>}
        </form>

        <section className="results">
          {!result && !loading && (
            <div className="card empty">
              Nhập thông tin món rồi bấm <b>Tạo nội dung</b>. Bấm <b>Điền ví dụ</b> để thử nhanh.
            </div>
          )}
          {loading && <div className="card empty">AI đang viết nội dung, khoảng 10–30 giây…</div>}
          {result && <Output result={result} />}
        </section>
      </div>
    </main>
  );
}

function Output({ result }: { result: Result }) {
  const { output, unknownNumbers } = result;
  const caption = `${output.caption.text}\n\n${output.hashtags.join(" ")}`;

  return (
    <>
      {unknownNumbers.length > 0 && (
        <div className="card warn">
          ⚠️ Có con số không nằm trong thông tin bạn nhập: <b>{unknownNumbers.join(", ")}</b>.
          Kiểm tra lại trước khi đăng.
        </div>
      )}

      <Section title="1. Câu mở đầu" ko="첫 문장 3안">
        {output.hooks.map((l, i) => (
          <Copyable key={i} line={l} />
        ))}
      </Section>

      <Section title="2. Chú thích bài đăng" ko="채널 문구">
        <Copyable line={output.caption} copyText={caption} />
        <p className="tags">{output.hashtags.join(" ")}</p>
      </Section>

      <Section title="3. Dòng trên bảng menu" ko="메뉴판 한 줄">
        <Copyable line={output.menu_line} />
      </Section>

      <Section title="4. Kịch bản quay 20 giây" ko="20초 컷 리스트">
        <table>
          <thead>
            <tr>
              <th>Thời gian</th>
              <th>Cảnh quay</th>
              <th>Phụ đề / lời thoại</th>
            </tr>
          </thead>
          <tbody>
            {output.shots.map((s, i) => (
              <tr key={i}>
                <td className="time">{s.time}</td>
                <td>
                  <Bilingual line={s.scene} />
                </td>
                <td>
                  <Bilingual line={s.subtitle} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="5. Cần xác nhận" ko="확인 필요">
        {output.needs_check.length === 0 ? (
          <p className="muted">Không có mục nào.</p>
        ) : (
          <ul className="checks">
            {output.needs_check.map((l, i) => (
              <li key={i}>
                <Bilingual line={l} />
              </li>
            ))}
          </ul>
        )}
      </Section>
    </>
  );
}

function Field(props: { label: string; ko: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="field">
      <span className="label">
        {props.label}
        {props.required && <span className="req"> *</span>} <span className="ko">{props.ko}</span>
      </span>
      {props.children}
    </label>
  );
}

function Select<T extends string>(props: {
  value: T;
  options: Record<T, string>;
  onChange: (v: T) => void;
}) {
  return (
    <select value={props.value} onChange={(e) => props.onChange(e.target.value as T)}>
      {(Object.keys(props.options) as T[]).map((k) => (
        <option key={k} value={k}>
          {props.options[k]}
        </option>
      ))}
    </select>
  );
}

function Section(props: { title: string; ko: string; children: React.ReactNode }) {
  return (
    <div className="card section">
      <h3>
        {props.title} <span className="ko">{props.ko}</span>
      </h3>
      {props.children}
    </div>
  );
}

function Bilingual({ line }: { line: Line }) {
  return (
    <>
      <div>{line.text}</div>
      {line.translation && <div className="translation">🇻🇳 {line.translation}</div>}
    </>
  );
}

function Copyable({ line, copyText }: { line: Line; copyText?: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    await navigator.clipboard.writeText(copyText ?? line.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }
  return (
    <div className="copyable">
      <div className="copy-text">
        <Bilingual line={line} />
      </div>
      <button type="button" className="copy" onClick={copy}>
        {copied ? "Đã chép" : "Sao chép"}
      </button>
    </div>
  );
}
