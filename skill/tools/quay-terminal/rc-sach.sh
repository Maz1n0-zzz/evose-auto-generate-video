# rc của bash cho phiên quay. Không hiện trên màn hình: người xem chỉ thấy lời nhắc và lệnh `agent`.
# Chép ra thư mục nháp, sửa AGENT_CMD cho đúng CLI của bạn, rồi truyền đường dẫn vào agent.exp.
#
# Luật cấu hình sạch:
#   1. Chạy qua `env -i` (agent.exp lo), nên không còn biến môi trường nào của phiên đang điều khiển.
#   2. CLI chạy ở chế độ không nạp cấu hình cá nhân: không file hướng dẫn toàn cục, không hook,
#      không MCP riêng. Tên cờ tuỳ CLI, ví dụ cho vài CLI phổ biến ở dưới.
#   3. Chặn đọc .env và khoá ngay trong danh sách quyền của CLI, đừng chỉ trông vào agent.exp.

PS1='\[\e[1;32m\]$ \[\e[0m\]'
cd "$QUAY_DIR" || exit 1

# Ví dụ Claude Code (cờ thật đã dùng):
#   AGENT_CMD='claude --restricted --tools "Bash,Read,Write,Edit,Glob,Grep" --strict-mcp-config --disable-slash-commands --model sonnet --permission-mode acceptEdits --disallowedTools "Read(./.env*)"'
# Cảnh "duyệt từng thay đổi" thì đổi --permission-mode acceptEdits thành --permission-mode default.
# CLI khác: dùng cờ tương đương để tắt cấu hình người dùng và giới hạn công cụ.
AGENT_CMD="${AGENT_CMD:-echo 'Sửa AGENT_CMD trong rc-sach.sh trước khi quay'}"
agent() { eval "$AGENT_CMD"; }
