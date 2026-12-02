<?php
declare(strict_types=1);

final class Media
{
    // Xóa các ảnh tải lên có đường dẫn thuộc thư mục được phép.
    public static function remove_uploads(array $paths): void
    {
        foreach ($paths as $path) {
            if (preg_match('~^data/(?:maintenance|avatars)/[a-f0-9]{32}\.(jpg|png|webp)$~D', $path)) {
                $absolute = dirname(__DIR__, 2) . '/' . $path;
                if (is_file($absolute)) unlink($absolute);
            }
        }
    }

    // Kiểm tra và lưu danh sách ảnh đính kèm, đồng thời ghi lại các tệp vừa tạo.
    public static function save_many(mixed $images, array &$created): array
    {
        if (!is_array($images) || !array_is_list($images) || count($images) > 10) {
            throw new InvalidArgumentException('Mỗi yêu cầu chỉ được đính kèm tối đa 10 ảnh.');
        }
        $saved = [];
        foreach ($images as $image) {
            if (!is_array($image) || empty($image['url'])) throw new InvalidArgumentException('Ảnh đính kèm không hợp lệ.');
            $result = self::save($image, 'maintenance');
            $saved[] = $result;
            if (str_starts_with($image['url'], 'data:image/')) $created[] = $result['url'];
        }
        return $saved;
    }

    // Kiểm tra định dạng, dung lượng và kích thước ảnh trước khi lưu hoặc dùng ảnh có sẵn.
    public static function save(mixed $image, string $folder, int $maximum_bytes = 3 * 1024 * 1024): ?array
    {
        if ($image === null || $image === '') return null;
        if (!is_array($image) || !is_string($image['url'] ?? null)) {
            throw new InvalidArgumentException('Ảnh đính kèm không hợp lệ.');
        }
        $url = $image['url'];
        $caption = mb_substr((string) ($image['caption'] ?? 'Ảnh đính kèm'), 0, 150);
        // Chỉ chấp nhận các ảnh mẫu đã có trong thư mục dữ liệu.
        if (preg_match('~^data/' . preg_quote($folder, '~') . '/[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|svg)$~D', $url)
            && is_file(dirname(__DIR__, 2) . '/' . $url)) {
            return ['url' => $url, 'caption' => $caption];
        }
        if (!preg_match('~^data:image/(jpeg|png|webp);base64,([A-Za-z0-9+/=\r\n]+)$~D', $url, $match)) {
            throw new InvalidArgumentException('Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP.');
        }
        $bytes = base64_decode($match[2], true);
        if ($bytes === false || strlen($bytes) > $maximum_bytes) {
            throw new InvalidArgumentException('Ảnh cần nhỏ hơn hoặc bằng ' . (int) ($maximum_bytes / 1024 / 1024) . ' MB.');
        }
        $info = @getimagesizefromstring($bytes);
        $types = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
        if (!$info || !isset($types[$info['mime']]) || $info[0] > 8000 || $info[1] > 8000) {
            throw new InvalidArgumentException('Nội dung ảnh không hợp lệ hoặc kích thước quá lớn.');
        }
        $directory = dirname(__DIR__, 2) . '/data/' . $folder;
        if (!is_dir($directory) && !mkdir($directory, 0775, true) && !is_dir($directory)) {
            throw new RuntimeException('Không tạo được thư mục lưu ảnh.');
        }
        $relative = 'data/' . $folder . '/' . bin2hex(random_bytes(16)) . '.' . $types[$info['mime']];
        if (file_put_contents(dirname(__DIR__, 2) . '/' . $relative, $bytes, LOCK_EX) === false) {
            throw new RuntimeException('Không lưu được ảnh. Vui lòng thử lại.');
        }
        return ['url' => $relative, 'caption' => $caption];
    }
}
