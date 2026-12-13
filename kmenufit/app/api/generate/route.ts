import Anthropic from "@anthropic-ai/sdk";
import {
  GOALS,
  LANGUAGES,
  OUTPUT_SCHEMA,
  SYSTEM_PROMPT,
  TONES,
  buildUserMessage,
  findUnknownNumbers,
  type MenuInput,
  type MenuOutput,
} from "@/lib/menufit";

export const runtime = "nodejs";
export const maxDuration = 60;

// Reads ANTHROPIC_API_KEY from the environment (set it on Vercel or in .env.local).
const client = new Anthropic();

const MAX_FIELD_LENGTH = 500;

function parseInput(body: unknown): MenuInput | string {
  if (typeof body !== "object" || body === null) return "Dữ liệu gửi lên không hợp lệ.";
  const b = body as Record<string, unknown>;
  const text = (k: string) => (typeof b[k] === "string" ? (b[k] as string) : "");

  const input: MenuInput = {
    menu: text("menu"),
    price: text("price"),
    hours: text("hours"),
    target: text("target"),
    goal: text("goal") as MenuInput["goal"],
    tone: text("tone") as MenuInput["tone"],
    language: text("language") as MenuInput["language"],
  };

  if (!input.menu.trim()) return "Hãy nhập tên món và đặc điểm.";
  for (const k of ["menu", "price", "hours", "target"] as const) {
    if (input[k].length > MAX_FIELD_LENGTH) return `Mỗi ô tối đa ${MAX_FIELD_LENGTH} ký tự.`;
  }
  if (!(input.goal in GOALS) || !(input.tone in TONES) || !(input.language in LANGUAGES)) {
    return "Lựa chọn kênh, giọng văn hoặc ngôn ngữ không hợp lệ.";
  }
  return input;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Dữ liệu gửi lên không hợp lệ." }, { status: 400 });
  }

  const input = parseInput(body);
  if (typeof input === "string") return Response.json({ error: input }, { status: 400 });

  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json(
      { error: "Máy chủ chưa có ANTHROPIC_API_KEY. Xem hướng dẫn trong README." },
      { status: 500 },
    );
  }

  try {
    const response = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      // If the model declines, the API retries on a fallback model in the same call.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SYSTEM_PROMPT,
      messages: [{ role: "user", content: buildUserMessage(input) }],
      output_config: {
        effort: "medium",
        format: { type: "json_schema", schema: OUTPUT_SCHEMA },
      },
    });

    if (response.stop_reason === "refusal") {
      return Response.json(
        { error: "AI từ chối yêu cầu này. Hãy kiểm tra lại nội dung đã nhập." },
        { status: 422 },
      );
    }
    if (response.stop_reason === "max_tokens") {
      return Response.json({ error: "Kết quả bị cắt ngang. Hãy thử lại." }, { status: 502 });
    }

    const text = response.content
      .map((block) => (block.type === "text" ? block.text : ""))
      .join("");
    const output = JSON.parse(text) as MenuOutput;

    return Response.json({
      output,
      unknownNumbers: findUnknownNumbers(input, output),
    });
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) {
      return Response.json(
        { error: "Chưa có hoặc sai ANTHROPIC_API_KEY trên máy chủ." },
        { status: 500 },
      );
    }
    if (error instanceof Anthropic.RateLimitError) {
      return Response.json({ error: "Đang quá tải, hãy thử lại sau ít phút." }, { status: 429 });
    }
    if (error instanceof Anthropic.APIError) {
      console.error("Claude API error", error.status, error.message);
      return Response.json({ error: `Lỗi từ AI (${error.status}).` }, { status: 502 });
    }
    if (error instanceof SyntaxError) {
      return Response.json({ error: "AI trả về sai định dạng. Hãy thử lại." }, { status: 502 });
    }
    console.error(error);
    return Response.json({ error: "Có lỗi không mong muốn." }, { status: 500 });
  }
}
