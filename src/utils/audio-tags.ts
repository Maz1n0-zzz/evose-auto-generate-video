/**
 * Thẻ cảm xúc kiểu `[excited]`, `[laughs]` có thể còn sót trong SCRIPT.md cũ.
 *
 * OmniVoice không hiểu thẻ, nó ĐỌC TO chữ "excited". Phụ đề và `script.txt` cũng không
 * được hiện thẻ. Vì vậy mọi chỗ dùng lời đọc đều gọi `stripAudioTags` trước.
 */

/**
 * Chỉ khớp thẻ viết bằng CHỮ CÁI ASCII (`[excited]`, `[long pause]`), tối đa
 * 24 ký tự. Nhờ vậy ngoặc vuông chứa tiếng Việt hoặc số — vốn là nội dung thật
 * người viết muốn đọc lên — sẽ không bị xoá nhầm.
 */
const AUDIO_TAG = /\[[a-zA-Z][a-zA-Z ]{1,23}\]/g;

/** Bỏ thẻ cảm xúc và dọn khoảng trắng thừa do việc bỏ thẻ để lại. */
export function stripAudioTags(text: string): string {
    return text
        .replace(AUDIO_TAG, " ")
        // gộp khoảng trắng liên tiếp thành một
        .replace(/[ \t]{2,}/g, " ")
        // thẻ đứng trước dấu câu để lại khoảng trắng lơ lửng: "xong . " → "xong."
        .replace(/\s+([,.!?;:])/g, "$1")
        .trim();
}

/** Có chứa thẻ cảm xúc nào không — dùng để cảnh báo khi provider không hiểu thẻ. */
export function hasAudioTags(text: string): boolean {
    AUDIO_TAG.lastIndex = 0;
    return AUDIO_TAG.test(text);
}
