# K-MenuFit (메뉴핏 AI) — bản demo

Bạn nhập thông tin món mới của quán. Ứng dụng viết sẵn:

1. 3 câu mở đầu
2. Chú thích bài đăng và hashtag cho kênh đã chọn (Naver Place, app giao hàng hoặc Reels)
3. 1 dòng cho bảng menu
4. Kịch bản quay video 20 giây bằng điện thoại
5. Danh sách những điều cần chủ quán xác nhận

Chọn **Hàn + Việt** thì mỗi dòng tiếng Hàn có bản dịch tiếng Việt ngay bên dưới, để chủ quán hiểu nghĩa trước khi đăng.

![Ảnh màn hình](docs/screenshot.png)

## Cách app giữ đúng giá

- AI làm theo system prompt trong file kế hoạch (mục 3): chỉ dùng thông tin đã nhập, không bịa giá, giờ hay khuyến mãi. Thông tin thiếu được đưa vào mục "Cần xác nhận".
- Sau khi AI trả kết quả, máy chủ kiểm tra thêm một lần: con số nào (từ 3 chữ số trở lên) không có trong thông tin bạn nhập sẽ hiện thành cảnh báo màu vàng.

## Cấu trúc thư mục

| File | Nội dung |
|---|---|
| `app/page.tsx` | Giao diện: form nhập và phần hiển thị kết quả |
| `app/api/generate/route.ts` | Máy chủ: nhận dữ liệu, gọi Claude, trả kết quả |
| `lib/menufit.ts` | System prompt, cấu trúc kết quả và bước kiểm tra giá |
| `app/globals.css` | Giao diện màu sắc |

Muốn đổi cách AI viết thì sửa `SYSTEM_PROMPT` trong `lib/menufit.ts`.

## Bước 1: Lấy khoá API Claude

1. Vào https://platform.claude.com và đăng ký tài khoản. Tài khoản này khác với tài khoản claude.ai.
2. Nạp tiền ở mục **Billing**. Mỗi lần bấm "Tạo nội dung" tốn một khoản nhỏ.
3. Vào **API Keys** → **Create Key**, rồi sao chép khoá (bắt đầu bằng `sk-ant-`).

> Không bao giờ dán khoá vào code, gửi qua chat hay đăng lên GitHub. Chỉ đặt khoá ở file `.env.local` trên máy bạn hoặc trong phần cài đặt của Vercel.

## Bước 2: Chạy thử trên máy tính

Máy cần cài sẵn [Node.js](https://nodejs.org) bản 20 trở lên.

```bash
cd kmenufit
npm install
cp .env.example .env.local    # mở .env.local và dán khoá vào sau ANTHROPIC_API_KEY=
npm run dev
```

Mở http://localhost:3000, bấm **Điền ví dụ**, rồi bấm **Tạo nội dung**.

## Bước 3: Đưa lên mạng bằng Vercel (miễn phí)

1. Vào https://vercel.com và đăng nhập bằng GitHub.
2. Bấm **Add New → Project**, rồi chọn repo `crush4`.
3. Ở mục **Root Directory**, chọn thư mục `kmenufit`. Bước này quan trọng: thư mục gốc của repo là một trang khác.
4. Ở mục **Environment Variables**, thêm `ANTHROPIC_API_KEY` và dán khoá vào.
5. Bấm **Deploy**. Vài phút sau bạn sẽ có đường link dạng `https://....vercel.app` để gửi cho chủ quán.

## Lưu ý trước khi chia sẻ rộng

- Bản demo **chưa có đăng nhập và chưa giới hạn số lần dùng**. Ai có link cũng dùng được, và mọi lần dùng đều tính vào tiền của bạn. Hãy chỉ đưa link cho những quán bạn đang thử nghiệm, và đặt hạn mức chi tiêu (spend limit) ở platform.claude.com.
- Bước tiếp theo theo kế hoạch: thêm đăng nhập nhanh (Kakao hoặc Google) để giới hạn 2 món/tháng cho gói miễn phí, rồi thêm thanh toán cho gói 9.900 won.

## Kỹ thuật

- Next.js (App Router) và Claude API qua SDK chính thức `@anthropic-ai/sdk`.
- Model `claude-opus-5-5`, với `effort: "medium"`. Kết quả trả về dạng JSON theo schema cố định (structured outputs).
- Có bật fallback phía máy chủ (`fallbacks: "default"`): nếu model chính từ chối, API tự chạy lại bằng model dự phòng trong cùng lần gọi.
